#!/usr/bin/env python3
"""키라키라 주 1회 가격 확인 스크립트.

하는 일
  1) 한국 상품 주소 찾기 (--map): 슬로우스테디클럽·아이엠샵 검색 결과에서
     품번이 상품명에 들어간 상품을 찾았을 때만 krUrl로 저장합니다.
     애매한 것은 data/kr_url_candidates.json에 후보로만 남깁니다.
  2) 가격 확인 (--check): 일본은 쇼피파이 매장의 공개 상품 정보(.js),
     한국은 krUrl 상품 페이지의 가격 메타 태그를 읽습니다.
     - 20% 이하로 바뀌었으면 값과 확인일을 바꿉니다 (--apply일 때만).
     - 20% 넘게 바뀌었거나, 페이지가 없거나, 읽지 못했으면 값은 그대로 두고
       data/price_review.json "확인 필요" 목록에 올립니다.
     - 일본 품절 여부는 jpSoldOut 으로 기록합니다.

자동 대상에서 빼는 곳 (사람이 확인)
  - HINOYA: 이용약관 제12조가 크롤링·스크레이핑 금지
  - 스컬프스토어: 사람 확인(클라우드플레어) 화면
  - KREAM: 자동 접속 거부
표준 라이브러리만 사용합니다. 매장마다 요청 사이에 쉬고, 429 응답이면 기다립니다.
"""

from __future__ import annotations

import argparse
import datetime as dt
import html as htmlmod
import json
import re
import shutil
import ssl
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "products.json"
REVIEW = ROOT / "data" / "price_review.json"
CANDIDATES = ROOT / "data" / "kr_url_candidates.json"

UA = "KIRAKIRA-PriceCheck/1.0 (+https://kirakira-jp.shop; daily public price and stock check)"
DELAY = 0.8          # 같은 매장 요청 사이 쉬는 시간(초, 0.5초 이상 유지)
THRESHOLD = 0.20     # 이보다 크게 바뀌면 확인 필요
KST = dt.timezone(dt.timedelta(hours=9))

# 일본: 쇼피파이 매장 (공개 상품 정보 .js)
JP_HOSTS = {"www.diverse-web.com", "coverchord.com", "crouka.store", "fullcount-online.com", "warehouse-shop.jp",
            "southstore-online.com", "onlinestore.nepenthes.co.jp",
            "graphpaper-tokyo.com", "freshservice.jp", "taion-wear.jp",
            "shinzone.com", "shop.diffusion.jp",
            "www.mcfly-store.com", "earthmarket-online.com", "klaxon-store.com", "www.head69lock.com",
            "store.rodeobros.tokyo", "championstore.jp", "maroonwebstore.com", "www.rooster-mc.com", "reggieshop.com", "navyblue.co.jp", "time-after-time.jp", "speedwaysendai.com", "dartisan-onlineshop.com"}
# 다른 나라에서 접속하면 원화·달러 값을 보여 주는 매장. 주소 끝에 country=JP 를 붙여 일본 엔 가격으로 읽는다(12/30 확인)
JP_COUNTRY_HOSTS = {"shinzone.com", "shop.diffusion.jp",
                    "www.mcfly-store.com", "earthmarket-online.com", "klaxon-store.com", "www.head69lock.com",
            "store.rodeobros.tokyo", "championstore.jp", "maroonwebstore.com", "www.rooster-mc.com", "reggieshop.com", "navyblue.co.jp", "time-after-time.jp", "speedwaysendai.com", "dartisan-onlineshop.com"}
# 같은 상품도 색마다 정가·세일가가 다른 매장(챔피온 공식몰, 마룬). jpColor 에 매장이 적은 일본어 색 이름을 그대로 적고, 그 색의 가격만 읽는다(1/2)
JP_COLOR_PRICE_HOSTS = {"championstore.jp", "maroonwebstore.com"}
# 화면 가격에 소비세가 빠져 있고, 일본 안에서 사면 결제할 때 10%를 더하는 매장(12/31 매장 안내문으로 확인)
JP_TAX_ADD = {"klaxon-store.com", "speedwaysendai.com"}  # 스피드웨이(1/2)는 화면에는 세금 포함 값이 나오지만 상품 정보에는 세금이 빠져 있다
# 옵션이 「L / 119ブラック」, 「119) BLACK / L(40)」처럼 적힌 매장. 「블랙 / L」 모양으로 맞춘다(12/31)
JP_TIDY = {"earthmarket-online.com", "klaxon-store.com"}
# 사이즈마다 값이 다른 상품이 있는 매장(플랫 헤드 38만 쌈). 우리 색에서 지금 살 수 있는 옵션에 가장 많이 붙은 값을 쓴다(1/2)
JP_SIZE_PRICE_HOSTS = {"earthmarket-online.com"}
# 팔지 않는 색 하나에만 예전 가격이 남아 최저가가 틀리게 나오는 매장. 가장 많은 옵션에 붙은 가격을 쓴다(12/30 확인)
JP_COMMON_PRICE_HOSTS: set[str] = set()  # 페로우즈 공식몰에 썼다(1/1 부터 읽지 않음)
# 나라에 따라 해외용 매장(원화 등)으로 넘길 수 있는 공식몰. 넘어가면 값을 읽지 않는다(12/27 확인)
JP_GEO_HOSTS = {"graphpaper-tokyo.com", "freshservice.jp", "taion-wear.jp"}
# 일본: 상품 페이지의 가격 메타 태그를 읽는 매장(도요 공식몰). 재고는 상품 페이지의 색×사이즈 표에서 읽는다(parse_toyo_stock)
JP_META_HOSTS = {"store.toyo-enterprise.co.jp", "www.wolfpack-webshop.com", "store.w-river.com"}  # 뒤의 두 곳(12/31)도 같은 메이크숍 화면
# 일본: 나나미카 공식몰. robots.txt 가 상품 페이지를 막지 않는다(12/27 확인). 품번이 같을 때만 믿는다
JP_NANAMICA = "www.nanamica.com"
# 일본: 더 리얼 맥코이 공식몰, 세븐(캐피탈 취급점). robots.txt 가 상품 페이지를 막지 않는다(12/30 확인). 상품 페이지에 적힌 가격과 사이즈별 재고를 읽는다
JP_MCCOYS = "therealmccoys.jp"
JP_SE7EN = "se7en.jp"
JP_BLACKSIGN = "blacksign-lodge.jp"   # 블랙 사인 직영점. 세븐과 같은 EC-CUBE (12/30)
JP_COLORME = {"store-phigvelers.com", "fresno-store.jp", "www.burnside-shop.com", "www.realdeal-rd.jp", "www.harlem-store.jp", "clever-id.com", "travis.ne.jp", "ragtime.shop-pro.jp", "manufactures-company.com", "ote-shibata.shop-pro.jp",
              "clothes-tile.com", "store.silver-and-gold.com", "conur.jp", "allkeyedup.shop-pro.jp", "www.karbe.biz", "hartley.jp", "www.t-w-wolf.jp", "www.loopandweft.com", "www.avelia.jp", "genba-web.com", "healthknit.shop-pro.jp", "old-stand-up.shop", "eminent-store.shop-pro.jp", "bab-web.shop-pro.jp"}  # 컬러미 매장: 상품 정보가 페이지 안에 JSON 으로 들어 있다
JP_AMEBON = "www.amebon.com"           # 아메리카본: 품절 옵션은 「…は売り切れました」, 살 수 있는 옵션은 선택 목록에 나온다(12/31)
JP_MILWAUKEE = "www.mil-mil.net"       # 밀워키(요코하마): 색×사이즈 표에 ○×로 적는다(12/31)
JP_JETRUG = "permred66.ocnk.net"       # 제트러그: 사이즈마다 남은 수나 ×를 적는다(12/31)
JP_OCNK = {"delbombers.ocnk.net", "www.the-track-onlineshop.jp", "village.ocnk.net", "jackrabbit.ocnk.net", "www.the-klamp.jp"}  # 델보마즈·트랙(12/31), 빌리지(1/1), 잭래빗(1/2)
JP_OCNK_IN = "and-ordinary.ocnk.net"  # 앤드 오디너리(1/2): 이용 안내에 「税金は販売価格に含まれています」. 품번 앞뒤에 매장 기호가 붙는다
JP_OCNK_SELECT = {"www.spurs-gunma.com", "fuku.ocnk.net", "bonnie-clyde.ocnk.net", JP_OCNK_IN}  # 스퍼스·더 티(1/2): 같은 오차노코넷이지만 재고 표 대신 선택 칸과 재고 숫자(zaikoArray)가 있다
JP_EASYSHOP = {"second.easy-myshop.jp"}  # 세컨드 2ND(1/2): 옵션마다 이름·가격·재고가 적힌 상품 정보(schema.org)가 페이지 안에 있다
JP_UNIQUE = {"unique-jean.co.jp", "tight.jp", "geronimo-trd.com"}  # 유니크 진 스토어·타이트: 세븐과 같은 EC-CUBE. 품번까지 같을 때만 믿는다(1/1)
JP_CONEY = "coneyisland-sapporo.com"  # 코니 아일랜드(삿포로): 「OD GREEN / M」마다 상자가 하나씩 있고, 살 수 있으면 장바구니 칸이 있다(1/2)
JP_REALMOON = "www.realmoon.co.jp"    # 리얼문: 색·사이즈를 고르면 나오는 재고 주소를 우리 색만 읽는다(1/2)
JP_JEANSST = "jeans-station.com"       # 진즈스테이션: JSON-LD(ProductGroup)에 색·사이즈별 재고, 화면에 정가와 세일가(12/31)
JP_BASE = {"store.gypsy-sons.jp", "www.navalwatches.com", "soenchitose.base.shop", "www.monkeywrench8170.com"}      # BASE 매장: 옵션 목록에 품절 표시가 붙는다
# 아래 다섯 곳(1/2)은 매장마다 화면이 달라 따로 읽는다: 럭, 도밍고(옴니갓 공식), 문로이드, 서클 아오모리, 쿨캣
JP_ONE = {"luck-store.jp": "parse_luck", "store-domingo.jp": "parse_domingo", "shop.moonloid.jp": "parse_moonloid", "bruges.shop": "parse_bruges", "www.ace-company.net": "parse_coolcat",
          "avenuewebstore.com": "parse_avenue", "www.takeoff-clothing.com": "parse_takeoff"}  # 아베뉴(프리휠러스 전용 목록)·테이크오프(1/2)
JP_VECK = "www.veckveck.com"  # 벡(1/2): 메이크숍이지만 화면이 다르다. 사이즈마다 한 줄이고 살 수 있는 줄에만 장바구니 단추가 있다
JP_MAKESHOP2 = {"www.barnstormer.jp", "www.swat.bz", "www.betterdays-shop.com"}  # 메이크숍 새 화면: 사이즈·색마다 한 줄, 품절이면 장바구니 주소가 없다(12/31)
JP_XAAS = {"www.realmoon.co.jp", "pants-shop-avenue.com", "www.e-cream.jp"}  # 같은 매장 프로그램. 크림만 재고 표가 있고, 나머지는 가격만 읽는다(12/31)
JP_MAKESHOP = {"www.montara-wh.com", "woodyhouse.shop", "www.bluebeat.shop"}   # 메이크숍 매장: 색·사이즈별 줄에 장바구니나 재입고 버튼이 있다
JP_LD = {"www.deluxeware.net", "www.topjimmy.jp", "www.bigamericanshop.com", "www.timelessclothing.jp"}  # 디럭스웨어·톱지미(같은 매장 프로그램): 페이지 안의 JSON-LD(ProductGroup)에 색·사이즈별 재고가 있다
JP_JACKMAN = "www.jackman.jp"          # 잭맨: 상품 페이지에 색 목록과 색마다의 사이즈 표(○△×)가 있다
# 맥코이 서버는 보안 인증서의 중간 단계 파일을 빠뜨리고 보낸다(12/30). 확인을 끄지 않고, 발급 기관(Let's Encrypt)이 공개한 중간 인증서를 더해 끝까지 검증한다.
# 2028-09-02 에 끝나므로 그전에 https://letsencrypt.org/certificates/ 에서 새로 받는다.
EXTRA_CERTS = {JP_MCCOYS: Path(__file__).resolve().parent / "certs" / "letsencrypt-yr.pem"}
# 한국: 카페24 매장 (ksrc 코드 → 주소)
KR_SHOPS = {"SS": "https://slowsteadyclub.com", "IA": "https://iamshop-online.com"}
EXCLUDED = {"hinoya.shop": "약관상 수집 금지", "sculpstore.com": "사람 확인 화면", "kream.co.kr": "자동 접속 거부",
            "www.thehwdogandco.com": "약관상 수집 금지", "taigatakahashi.com": "약관상 허락 없는 링크 금지", "wonderlooper.com": "약관상 수집 금지", "store.spiraljeans.jp": "약관상 수집 금지", "www.waiper.co.jp": "약관상 자동 프로그램 금지", "www.rogues.co.jp": "약관상 수집 금지", "pine-avenue.com": "약관상 수집 금지",
            "trophy-general-store.myshopify.com": "약관상 수집 금지", "remiinc.net": "약관상 상업적 이용 금지", "barns.jp": "약관상 상업적 이용 금지",
            "haku-clothing.com": "약관상 상업적 이용 금지",
            # 12/31 운영자 요청으로 멈춤. 매장이 허락하기 전에는 다시 넣지 않는다
            "store.anatomica.jp": "약관상 상업적 이용 금지", "postoveralls.com": "약관상 상업적 이용 금지", "www.rototo.jp": "약관상 상업적 이용 금지",
            "pherrows.tokyo": "약관상 상업적 이용 금지",  # 페로우즈는 1/1
            # 1/2 운영자 요청으로 멈춤. 어딕트 클로즈는 링크도 하지 않는다
            "addict-clothes-store.com": "약관상 허락 없는 링크 금지", "shop.glad-hand.com": "약관상 개인적 이용만 허용", "www.jackman.jp": "약관상 개인적 이용만 허용"}

_last_hit: dict[str, float] = {}


def today() -> str:
    return dt.datetime.now(KST).date().isoformat()


_CURL = shutil.which("curl")
_MAC_CURL_HOSTS = {"www.diverse-web.com", "crouka.store"}


def _tls(host: str) -> ssl.SSLContext | None:
    """중간 인증서를 빠뜨리는 매장만 따로 준비한 인증서를 더한다. 나머지 매장은 기본 설정 그대로."""
    if host not in EXTRA_CERTS:
        return None
    ctx = ssl.create_default_context()
    ctx.load_verify_locations(cafile=str(EXTRA_CERTS[host]))
    return ctx


def fetch(url: str, extra: dict | None = None) -> tuple[int, str, str]:
    """(상태코드, 최종주소, 본문). 같은 호스트는 DELAY 간격, 실패 시 재요청하지 않음."""
    # 주소에 ®나 일본어가 있으면 그대로는 요청할 수 없다
    url = urllib.parse.quote(url, safe="%/:=&?~#+!$,;'@()*[]")
    host = urllib.parse.urlparse(url).netloc
    wait = DELAY - (time.time() - _last_hit.get(host, 0))
    if wait > 0:
        time.sleep(wait)
    if _CURL and sys.platform == "darwin" and host in _MAC_CURL_HOSTS:
        marker = "\n__KK_META__"
        try:
            cp = subprocess.run(
                [
                    _CURL, "-sS", "-L", "--max-time", "25",
                    "-A", UA,
                    "-H", "Accept-Language: ko,ja;q=0.8,en;q=0.5",
                    "-w", f"{marker}%{{http_code}}\t%{{url_effective}}",
                    url,
                ],
                capture_output=True,
                timeout=30,
            )
            _last_hit[host] = time.time()
            raw = cp.stdout.decode("utf-8", "replace")
            if marker in raw:
                body, meta = raw.rsplit(marker, 1)
                parts = meta.split("\t", 1)
                code = int(parts[0]) if parts[0].isdigit() else 0
                final_url = parts[1].strip() if len(parts) > 1 and parts[1].strip() else url
                return code, final_url, body
            return 0, url, f"ERROR curl rc={cp.returncode}"
        except Exception as e:
            _last_hit[host] = time.time()
            return 0, url, f"ERROR {type(e).__name__}: {e}"
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ko,ja;q=0.8,en;q=0.5", **(extra or {})})
    try:
        with urllib.request.urlopen(req, timeout=25, context=_tls(host)) as r:
            _last_hit[host] = time.time()
            enc = r.headers.get_content_charset() or "utf-8"  # 도요 공식몰은 EUC-JP
            try:
                "".encode(enc)
            except LookupError:
                enc = "utf-8"
            return r.status, r.geturl(), r.read().decode(enc, "replace")
    except urllib.error.HTTPError as e:
        _last_hit[host] = time.time()
        return e.code, url, ""
    except Exception as e:  # 네트워크 오류
        _last_hit[host] = time.time()
        return 0, url, f"ERROR {type(e).__name__}: {e}"


def blocked(final_url: str, body: str) -> bool:
    return "veritas-hub" in final_url or "/challenge" in final_url or "cf-challenge" in body[:5000]


def norm(s: str) -> str:
    return re.sub(r"[^0-9a-z가-힣]", "", (s or "").lower())


# 이름이 같아도 가격이 다른 상품을 가르는 낱말 (물 빠짐, 무늬, 소매 길이 등)
VARIANT_WORDS = ("light fade", "dark fade", "fade", "rigid", "washed", "wash", "damaged", "dmgd", "used", "vintage", "bleach",
                 "stripe", "border", "check", "plaid", "printed", "s/s", "l/s", "short sleeve", "long sleeve", "half sleeve",
                 "leather", "suede", "corduroy", "denim", "fleece", "down", "wool", "cashmere", "linen", "silk", "nylon")


def _variants(s: str) -> set[str]:
    s = " " + re.sub(r"[^0-9a-z/]+", " ", (s or "").lower()) + " "
    out = set()
    for w in VARIANT_WORDS:
        if f" {w} " in s:
            out.add(w)
            s = s.replace(f" {w} ", "  ")
    return out


# 한국 매장이 다른 브랜드 이름으로 파는 경우. 모드맨은 스타 오브 할리우드 셔츠를 슈가케인으로 적는다(1/2)
KR_BRAND_AS = {"STAR OF HOLLYWOOD": "SUGAR CANE & CO."}


def same_brand(item: dict, brand: str) -> bool:
    """이름이 같은 다른 브랜드 상품을 거른다. 'GRAPHPAPER COLLECTION'처럼 줄 이름이 붙은 것은 같은 브랜드로 본다."""
    a, b = norm(item["brand"]), norm(brand)
    if norm(KR_BRAND_AS.get(item["brand"], "")) == b and b:
        return True
    return not a or not b or a in b or b in a or b in norm(item["name"])  # 협업 상품은 상품명에 상대 브랜드가 있다


def same_product(item: dict, title: str) -> bool:
    """매장 상품명이 우리 상품과 같은지. 확인해 둔 이름(krTitle)이 있으면 그것과만 비교한다."""
    if item.get("krTitle"):
        return norm(item["krTitle"]) == norm(title)
    code = norm(item.get("code") or "")
    if len(code) >= 5 and code in norm(title):
        return True
    return norm(_clean_name(title)) == norm(_clean_name(item["name"])) and _variants(title) == _variants(item["name"])


# ---------- 일본 ----------

# 매장이 일본어로 적은 색상 이름 (긴 것부터 바꾼다)
JA_LABELS = {
    "ミッドナイトアイビー": "미드나이트 아이비", "ダークサーモン": "다크 살몬", "ボルドーライン": "보르도 라인", "グリーンライン": "그린 라인",
    "ネイビーライン": "네이비 라인", "オートミール": "오트밀", "ブルーグレー": "블루 그레이", "杢グレー": "멜란지 그레이", "スミクロ": "먹색",
    "ネイビー": "네이비", "ブラック": "블랙", "ストロー": "스트로", "ベージュ": "베이지", "グリーン": "그린", "ブラウン": "브라운",
    "ホワイト": "화이트", "グレー": "그레이", "ワンサイズ": "FREE", "オフ": "오프화이트",
    # 타이온 공식몰(12/27)
    "ダークネイビー": "다크 네이비", "ダークチャコール": "다크 차콜", "ダークグレー": "다크 그레이", "ダークチョコ": "다크 초코",
    "ダークオリーブ": "다크 올리브", "ダークセージグリーン": "다크 세이지 그린", "D.セージグリーン": "다크 세이지 그린",
    "ダークカーキオリーブ": "다크 카키 올리브", "ダークカーキ": "다크 카키", "ダークブラウン": "다크 브라운", "ダークパープル": "다크 퍼플",
    "ダークブルーグリーン": "다크 블루 그린", "カーキレオパード": "카키 레오파드", "D.レオパード": "다크 레오파드", "カーキベージュ": "카키 베이지",
    "グレーベージュ": "그레이 베이지", "オフホワイト": "오프화이트", "アイスグレー": "아이스 그레이", "ファイヤリーオレンジ": "파이어리 오렌지",
    "ブラッシュドミードー": "브러시드 메도", "ストームタイダイ": "스톰 타이다이", "タイガーストライプ": "타이거 스트라이프", "レギュラーカモ": "레귤러 카모",
    "ブラックゴールドタイガーカモ": "블랙 골드 타이거 카모", "デジタルカモ": "디지털 카모", "クラウドカモ": "클라우드 카모", "ペイントカモ": "페인트 카모",
    "リアルツリー": "리얼트리", "クレイジー": "크레이지", "ノルディック": "노르딕", "コヨーテ": "코요테", "チャコール": "차콜", "オリーブ": "올리브",
    "カーキ": "카키", "コバルト": "코발트", "アズキ": "팥색", "アンバー": "앰버", "レモン": "레몬", "バイオレット": "바이올렛", "イエロー": "옐로",
    "ピンク": "핑크", "クリーム": "크림", "ライトモカ": "라이트 모카", "モカ": "모카", "ブルーデニム": "블루 데님", "インディゴ デニム": "인디고 데님",
    # 세븐(12/30)
    "ターコイズ": "터키색", "オレンジ": "오렌지", "レッド": "레드",
    # 웨어하우스 공식몰(12/30)
    "ヘザーグレー": "헤더 그레이", "ライトグレー": "라이트 그레이", "ナチュラル": "내추럴", "モーニングスカイ": "모닝 스카이", "ベビーイエロー": "베이비 옐로", "ナスコン": "진네이비", "キナリ": "에크루", "ボルドー": "보르도", "インディゴ": "인디고",
}


FULLWIDTH = {c: c - 0xFEE0 for r in ((0xFF10, 0xFF1A), (0xFF21, 0xFF3B), (0xFF41, 0xFF5B)) for c in range(*r)}


def _ko_label(s: str) -> str:
    for ja, ko in sorted(JA_LABELS.items(), key=lambda x: -len(x[0])):  # 긴 이름부터 바꿔야 「ダークネイビー」가 반만 바뀌지 않는다
        s = s.replace(ja, ko)
    return s.translate(FULLWIDTH)  # 「Ｌ」처럼 넓은 글자로 적은 사이즈


def _extract_stock(p: dict) -> list[dict]:
    """Shopify 상품 .js의 variants에서 사이즈별 재고 [{'s': 이름, 'ok': bool}] 추출."""
    variants = p.get("variants") or []
    if not variants:
        return []
    opt1s = {str(v.get("option1") or "").strip() for v in variants if v.get("option1")}
    opt2s = {str(v.get("option2") or "").strip() for v in variants if v.get("option2")}
    has_opt2 = bool(opt2s)
    out: list[dict] = []
    idx_by_s: dict[str, int] = {}
    for v in variants:
        o1 = " ".join(str(v.get("option1") or "").split())
        o2 = " ".join(str(v.get("option2") or "").split())
        o1c = o1.replace(" / ", "/")   # 색 이름 안의 빗금(「YELLOW / PURPLE」)은 색과 사이즈를 나누는 빗금과 구별한다 (로토토)
        # 세 번째 칸은 매장 안에서 쓰는 색 묶음이라 빼고 '색 / 사이즈'만 쓴다 (그라프페이퍼 공식몰)
        raw_title = f"{o1c} / {o2}" if (v.get("option3") or o1c != o1) and o2 else " ".join(str(v.get("title") or "").split())
        if not raw_title and not o1:
            continue
        if (raw_title or o1).lower() == "default title":
            continue
        if has_opt2:
            if len(opt1s) > 1 and len(opt2s) > 1:
                label = raw_title or f"{o1} / {o2}".strip(" /")
            elif len(opt1s) == 1 and o2:
                label = o2
            elif len(opt2s) == 1 and o1:
                label = o1
            else:
                label = raw_title or o1 or o2
        else:
            label = o1 or raw_title
        if not label or label.lower() == "default title":
            continue
        label = _ko_label(label).replace("_", " ")
        ok = bool(v.get("available"))
        if label in idx_by_s:
            out[idx_by_s[label]]["ok"] = out[idx_by_s[label]]["ok"] or ok
        else:
            idx_by_s[label] = len(out)
            out.append({"s": label, "ok": ok})
    return out


def parse_toyo_stock(body: str) -> list[dict]:
    """도요 공식몰의 재고 표(색 × 사이즈)를 읽는다. 색이 하나면 사이즈만, 여럿이면 「NAVY / L」처럼 적는다."""
    m = re.search(r'<table[^>]*class="stockList"[^>]*>(.*?)</table>', body, re.S)
    if not m:
        return []
    clean = lambda t: " ".join(htmlmod.unescape(re.sub(r"<[^>]+>", " ", t)).split())
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", m.group(1), re.S)
    heads = [re.sub(r"^[小中大特々]+\((\w+)\)$", r"\1", clean(h)) for h in re.findall(r"<th[^>]*>(.*?)</th>", rows[0], re.S)][1:] if rows else []
    heads = [re.sub(r"^縦[\d.]+cm×横[\d.]+cm$", "One Size", h.replace("フリーサイズ", "FREE")) for h in heads]  # 울프팩 양말: 「フリーサイズ(24-28cm)」
    pick = heads == ["選択"]  # 웨스턴 리버: 가로 칸 이름이 「選択」 하나뿐이고 세로가 사이즈
    table = []
    for row in rows[1:]:
        th = re.search(r"<th[^>]*>(.*?)</th>", row, re.S)
        cells = ["soldout" not in td and "instock-disabled" not in td for td in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
        if not th or len(cells) != len(heads):
            return []
        table.append((clean(th.group(1)), cells))
    name = lambda t: re.sub(r"^[0-9A-Z]+\)\s*", "", t)  # 앞의 색 번호 「128) 」는 뺀다
    if pick:
        return [{"s": c, "ok": oks[0]} for c, oks in table]
    if heads and all(re.match(r"W\d", c) for c, _ in table) and len(heads) == 1:  # 청바지는 세로가 사이즈
        return [{"s": c, "ok": oks[0]} for c, oks in table]
    out = []
    for color, oks in table:
        for size, ok in zip(heads, oks):
            out.append({"s": size if len(table) == 1 else f"{name(color)} / {size}", "ok": ok})
    return out


def check_jp_meta(item: dict) -> dict:
    """가격 메타 태그로 일본가를 읽는다. 페이지 제목에 우리 품번이 있을 때만 믿는다."""
    st, final, body = fetch(item["url"])
    if st != 200:
        return {"error": f"일본 페이지 읽기 실패 (HTTP {st})"}
    t = re.search(r'property="og:title"\s+content="([^"]*)"', body)
    code = norm(item.get("code") or "")
    title = " ".join(htmlmod.unescape(t.group(1)).lower().split()) if t else ""
    raw = " ".join((item.get("code") or "").lower().split())  # 「401 HQ & HQ CO」처럼 프린트 이름까지 적은 품번(웨어하우스)
    if not code or not any(re.search(rf"(?<![0-9a-z]){re.escape(c)}(?![0-9a-z])", title) for c in (code, raw)):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    m = re.search(r'property="product:price:amount"\s+content="([\d.,]+)"', body)
    if not m or not _num(m.group(1)):
        return {"error": "일본 가격을 찾지 못함"}
    out: dict = {"price": _num(m.group(1)), "soldOut": None}
    stock = parse_toyo_stock(body)
    # 색별로 나뉜 곁가지 페이지는 재고가 있어도 표가 전부 품절로 나온다. 재고를 읽은 적이 있는 페이지일 때만 품절로 본다.
    if stock and (any(x["ok"] for x in stock) or item.get("jpStock")):
        out["stock"], out["soldOut"] = stock, not any(x["ok"] for x in stock)
    return out


def parse_nanamica(body: str, code: str) -> dict:
    """나나미카 공식몰 상품 페이지에서 세금 포함 가격과 색상·사이즈별 재고를 읽는다."""
    m = re.search(r">\s*NUMBER\s*</dt>\s*<dd[^>]*>\s*([A-Z0-9-]+)\s*</dd>", body)
    if not m or norm(m.group(1)) != norm(code):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    m = re.search(r'id="price02_default">\s*([\d,]+)\s*</span>.{0,120}?tax included', body, re.S)
    if not m:
        return {"error": "일본 가격을 찾지 못함"}
    out: dict = {"price": _num(m.group(1))}
    stock: list[dict] = []
    # 색상 이름 다음에 그 색상의 사이즈 목록이 이어진다
    for part in re.split(r'variation_cart_pulldown-image_body_text">', body)[1:]:
        color = re.match(r"\s*(?:[A-Z0-9]+\()?([^<()]+)\)?\s*<", part)
        sel = re.search(r"<select[^>]*>(.*?)</select>", part, re.S)
        if not color or not sel:
            continue
        for attrs, label in re.findall(r"<option([^>]*)>([^<]*)", sel.group(1)):
            size = (label.split() or [""])[0]
            if 'value=""' in attrs or not size or size == "SIZE":
                continue
            stock.append({"s": f"{htmlmod.unescape(color.group(1)).strip().upper()} / {size}", "ok": 'data-stock="on"' in attrs})
    if not stock:
        return {"error": "일본 재고 형식 이상"}
    out["soldOut"] = not any(x["ok"] for x in stock)
    out["stock"] = stock
    return out


def parse_mccoys(body: str, code: str) -> dict:
    """더 리얼 맥코이 공식몰 상품 페이지에서 품번·가격과 사이즈별 재고 수를 읽는다."""
    m = re.search(r"STOCK NO\.\s*</span>\s*</dt>\s*<dd[^>]*>\s*([A-Z0-9-]+)\s*</dd>", body)
    if not m or norm(m.group(1)) != norm((code or "").split("-")[0]):  # 우리 품번에는 색 표시가 붙기도 한다 (MA23001-NV)
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    m = re.search(r"PRICE\s*</span>\s*</dt>\s*<dd[^>]*>\s*[¥￥]\s*([\d,]+)\s*</dd>", body)
    if not m or not _num(m.group(1)):
        return {"error": "일본 가격을 찾지 못함"}
    price = _num(m.group(1))
    stock = []
    for num, label in re.findall(r'<option[^>]*\bdata-stock_num="(-?\d+)"[^>]*>([^<]*)', body):
        label = " ".join(htmlmod.unescape(label).split())
        if label:
            stock.append({"s": "One Size" if label == "F" else label, "ok": int(num) > 0})
    if not stock:
        return {"error": "일본 재고 형식 이상"}
    return {"price": price, "soldOut": not any(x["ok"] for x in stock), "stock": stock}


def parse_se7en(body: str, item: dict) -> dict:
    """세븐 상품 페이지에서 세금 포함 가격과 사이즈(색상)별 재고를 읽는다. 모두 팔리면 선택 칸이 사라지고 「完売です」만 남는다."""
    m = re.search(r"<title>([^<]*)", body)
    if not m or norm(item["brand"]) not in norm(htmlmod.unescape(m.group(1))):
        return {"error": "일본 페이지의 브랜드가 우리 상품과 다름"}
    m = re.search(r'property="product:price:amount"\s+content="([\d.,]+)"', body) or re.search(r'class="(?:[^"]* )?ec-price__price[^"]*">\s*￥([\d,]+)', body)
    if not m or not _num(m.group(1)):
        return {"error": "일본 가격을 찾지 못함"}
    out: dict = {"price": _num(m.group(1))}
    old = [x["s"] for x in item.get("jpStock") or []]
    sel = re.search(r'<select[^>]*id="classcategory_id1"[^>]*>(.*?)</select>', body, re.S)
    can_buy = re.search(r'<button[^>]*class="[^"]*\badd-cart\b', body)
    if sel:
        stock = []
        for value, label in re.findall(r'<option[^>]*value="([^"]*)"[^>]*>([^<]*)', sel.group(1)):
            label = " ".join(htmlmod.unescape(label).split())
            if value in ("", "__unselected") or not label:
                continue
            gone = "完売" in label or "品切" in label
            name = re.sub(r"[(（](?:完売|品切[^)）]*)[)）]", "", label).strip()
            stock.append({"s": _ko_label(re.sub(r"(?<=[0-9A-Z])(?:サイズ|インチ)$", "", name)), "ok": not gone})
        if not stock:
            return {"error": "일본 재고 형식 이상"}
    elif can_buy or "完売です" in body or "品切れ" in body:
        stock = [{"s": s, "ok": bool(can_buy)} for s in (old if not can_buy or len(old) == 1 else ["One Size"])] or [{"s": "One Size", "ok": bool(can_buy)}]
    else:
        return {"error": "일본 재고 형식 이상"}
    out["soldOut"] = not any(x["ok"] for x in stock)
    out["stock"] = stock
    return out


def parse_unique(body: str, item: dict) -> dict:
    """유니크 진 스토어·타이트: 세븐과 같은 화면. 제목의 [1150HW]나 品番 칸의 품번이 우리 상품과 똑같을 때만 읽는다."""
    m = re.search(r"<title>([^<]*)", body)
    codes = re.findall(r"\[([^\]]+)\]", htmlmod.unescape(m.group(1))) if m else []
    codes += re.findall(r'class="product-code-default">\s*([^<\s]+)', body)  # 타이트
    codes += htmlmod.unescape(m.group(1)).split() if m else []  # 제로니모는 「[COLIMBO] ZZ-0139 …」
    if norm(item.get("code") or "") not in {norm(c) for c in codes}:
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    return parse_se7en(body, item)


def _with_stock(price: int, stock: list[dict]) -> dict:
    if not price:
        return {"error": "일본 가격을 찾지 못함"}
    if not stock:
        return {"error": "일본 재고 형식 이상"}
    if len({q["s"].rsplit(" / ", 1)[0] for q in stock if " / " in q["s"]}) == 1 and all(" / " in q["s"] for q in stock):
        stock = [{"s": q["s"].rsplit(" / ", 1)[1], "ok": q["ok"]} for q in stock]  # 색이 하나면 사이즈만 적는다
    return {"price": price, "soldOut": not any(q["ok"] for q in stock), "stock": stock}


def only_color(item: dict, r: dict) -> dict:
    """상품에 jpColor 가 적혀 있으면 그 색의 재고만 남긴다. 다른 색이 남았다고 재고 있음으로 보이지 않게 한다."""
    want = item.get("jpColor")
    if not want or "price" not in r or (r.get("soldOut") and not r.get("stock")):
        return r
    mine = []
    for q in r.get("stock") or []:
        if q["s"].endswith(" / " + want):  # 「32 / NAVY」처럼 사이즈를 먼저 적는 매장
            mine.append({"s": f"{want} / {q['s'][:-len(want) - 3]}", "ok": q["ok"]})
        elif q["s"] == want or q["s"].startswith(want + " / "):
            mine.append(q)
    if not mine:
        return {"error": f"일본 매장 옵션에 우리 색({want})이 없음"}
    stock = [{"s": q["s"][len(want) + 3:] or "One Size", "ok": q["ok"]} for q in mine]
    return {**r, "soldOut": not any(q["ok"] for q in stock), "stock": stock}


def parse_colorme(body: str) -> dict:
    """컬러미 매장: 페이지 안의 「var Colorme = {...}」에서 가격과 옵션별 재고 수를 읽는다."""
    m = re.search(r"var Colorme\s*=\s*(\{.*?\});", body, re.S)
    try:
        p = json.loads(m.group(1))["product"]
    except (AttributeError, ValueError, KeyError, TypeError):
        return {"error": "일본 가격 형식 이상"}
    stock = []
    for v in p.get("variants") or []:
        label = " / ".join(str(v.get(k) or "").strip() for k in ("option1_value", "option2_value") if v.get(k))
        label = re.sub(r"^(売り切れました。)?((?:X{0,3}[SL]|M)(?:サイズ)?)\s+[^/]*\d(?:cm)? / (.+)$", r"\3 / \2\1", label)  # 트래비스: 「売り切れました。Sサイズ 身幅約57cm… / 色」
        n = v.get("stock_num")
        # 프레즈노는 품절 사이즈 이름 끝에 ×를 붙이고 「Mサイズ」처럼 적는다
        label = re.sub(r"\s*／\s*|(?<=[A-Z]) - (?=\d\()", " / ", label)  # 클로즈 타일 「KHAKI／0」, 실버 앤 골드 「A.GRN - 3(L)」
        gone = bool(re.search(r"\s*[×✕]$|完売|売り切れ|欠品中", label))
        label = re.sub(r"\s*-\s*(?:完売|欠品中|ラスト\d*)$", "", label)  # 겐바: 「XL - 欠品中」
        label = re.sub(r"【完売】|売り切れました。?", "", label)
        label = re.sub(r"\s*[×✕]$", "", label).replace("サイズ", "").strip()
        label = re.sub(r"(?<=\b\d\d)in$", "", label)  # 라그타임: 「32in」
        label = re.sub(r"(?<=\d)\.$", "", label)  # 에미넌트: 「3.」
        stock.append({"s": _ko_label(label) or "One Size", "ok": not gone and (n is None or n > 0)})
    order = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"]
    if any("売り切れました" in str(v.get("option1_value")) for v in p.get("variants") or []) and all(q["s"].rsplit(" / ", 1)[-1] in order for q in stock):  # 트래비스는 품절 사이즈를 뒤로 보낸다
        stock.sort(key=lambda q: order.index(q["s"].rsplit(" / ", 1)[-1]))
    if not stock:
        n = p.get("stock_num")
        stock = [{"s": "One Size", "ok": n is None or n > 0}]
    return _with_stock(int(p.get("sales_price_including_tax") or 0), stock)


def parse_base(body: str) -> dict:
    """BASE 매장: 가격 메타 태그와 옵션 목록. 옵션은 「19:BLACK SIZE:01(M)」처럼 적히고, 품절이면 앞에 표시가 붙는다."""
    m = re.search(r'property="product:price:amount"\s+content="([\d.,]+)"', body)
    seen: dict[str, bool] = {}
    opts = re.findall(r"<option([^>]*)>([^<]*)", body)
    full = [t for a, t in opts if "data-stock" in a]  # 전체 목록(원래 순서). 없으면 있는 것을 모두 본다
    for t in full or [t for _, t in opts]:
        t = " ".join(htmlmod.unescape(t).split())
        q = re.search(r"(?:\d+:)?([^:]+?) SIZE:(.+)$", t)
        if not q:
            continue
        gone = bool(re.match(r"(?:Out of stock|SOLD ?OUT|在庫なし|売り切れ|품절|재고 없음)", t, re.I))
        size = re.sub(r"^\d+\((\w+)\)$", r"\1", q.group(2).strip())
        color = re.sub(r"^.*\d+:", "", q.group(1)).strip()
        label = f"{color} / {'One Size' if size == 'FREE' else size}"
        seen[label] = seen.get(label, False) or not gone
    if not seen:  # 소엔·몽키 렌치(1/2): 옵션마다 이름 칸이 있고 품절이면 data-type="soldOut"
        rows = [(a, _page_text(t)) for a, t in re.findall(r'class="cot-itemOrder-variationName"([^>]*)>([^<]+)', body)]
        if any(" L-" not in t for _, t in rows):
            rows = [q for q in rows if " L-" not in q[1]]  # 소엔 「サイズ38 L-32」는 길이가 달라 품번도 다른 상품이다
        for a, t in rows:
            t = re.sub(r"^サイズ\s*", "", t)
            seen[t] = seen.get(t, False) or "soldOut" not in a
    if not seen:  # 나발 워치(1/2): 시곗줄 색만 고르거나 고를 것이 없다. 색마다 남은 수가 data-stock 에 있다
        for n, t in re.findall(r'<option[^>]*data-stock="(\d+)"[^>]*>([^<]*)', body):
            seen[re.sub(r"\s*(?:strap)?\s*[(（].*$", "", _page_text(t))] = int(n) > 0
    if not seen and ("data-purchase-form" in body or re.search(r"SOLD ?OUT", body)):
        seen["One Size"] = bool(re.search(r'id="amountSelect"[^>]*>\s*<option', body))
    return _with_stock(_num(m.group(1)) if m else 0, [{"s": k, "ok": v} for k, v in seen.items()])


def parse_makeshop(body: str, code: str) -> dict:
    """메이크숍 매장: 색·사이즈마다 한 줄씩 있고 재고가 없으면 재입고 알림 버튼이 있다."""
    t = re.search(r'property="og:title"\s+content="([^"]*)"', body)
    if not t or norm(code) not in norm(htmlmod.unescape(t.group(1))):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    stock = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", body, re.S):
        names = [" ".join(htmlmod.unescape(re.sub(r"<[^>]+>", " ", x)).split()) for x in re.findall(r'<td[^>]*class="sku-option-name"[^>]*>(.*?)</td>', row, re.S)]
        if names:
            stock.append({"s": _ko_label(" / ".join(n for n in names if n)), "ok": "add-cart-btn" in row and "restock-btn" not in row})
        cell = re.search(r'<td[^>]*class="sku-name"[^>]*>(.*?)(?:<div|</td>)', row, re.S)  # 블루비트: 「SKYBLUE(スカイブルー) x 00」
        if cell:
            stock.append({"s": _ko_label(" / ".join(htmlmod.unescape(cell.group(1)).replace("\u3000", " ").split()).replace(" / x / ", "\0").replace(" / ", " ").replace("\0", " / ")),
                          "ok": "item-sku-cart-entry-url" in row})
    old = re.search(r'class="sale-text">\s*<span class="original">\s*￥([\d,]+)', body)
    now = re.search(r'class="sale-price">\s*￥\s*(?:<[^>]+>\s*)*([\d,]+)', body) if old else re.search(r"￥\s*(?:<[^>]+>\s*)*([\d,]+)\s*(?:<[^>]+>\s*)*（?税込", body)
    price = _num(now.group(1)) if now else 0
    out = _with_stock(price, stock)
    if old and price and _num(old.group(1)) > price:
        out.update(price=_num(old.group(1)), sale=price)
    return out


def parse_makeshop2(body: str, code: str) -> dict:
    """메이크숍 새 화면(반스토머·스와트·베터 데이즈): 옵션마다 한 줄이고, 살 수 있는 줄에만 장바구니 주소가 있다."""
    clean = lambda t: " ".join(htmlmod.unescape(re.sub(r"<[^>]+>", " ", t)).split())
    body = re.sub(r"<!--.*?-->", "", body, flags=re.S)
    t = re.search(r'<h[12][^>]*class="item-name[^"]*"[^>]*>(.*?)</h[12]>', body, re.S)
    if not t or norm(code) not in norm(clean(t.group(1))):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    price = re.search(r"[￥¥]\s*(?:<[^>]+>\s*)*([\d,]+)\s*(?:<[^>]+>\s*)*（税込）", body)
    size_first, two, color, stock = False, False, "", []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", body, re.S):
        heads = [clean(h) for h in re.findall(r"<th[^>]*>(.*?)</th>", row, re.S)]
        if "サイズ" in heads and "カラー" in heads:
            size_first, two = heads.index("サイズ") < heads.index("カラー"), True
        if 'class="sku-cart"' not in row:
            continue
        names = [n for n in (clean(x) for x in re.findall(r"<td[^>]*>(.*?)</td>", row.split('class="sku-cart"')[0] + "></td>", re.S)) if n and n != ">"]
        if two and not size_first:  # 베터 데이즈는 색 이름을 첫 줄에만 적는다
            if len(names) == 1 and color:
                names.insert(0, color)
            elif len(names) == 2:
                color = names[0]
        if size_first:
            names.reverse()
        stock.append({"s": _ko_label(" / ".join(names)), "ok": "item-sku-cart-entry-url" in row})
    out = _with_stock(_num(price.group(1)) if price else 0, stock)
    old = re.search(r"セール前の値段\s*[￥¥]\s*([\d,]+)", clean(body))  # 반스토머 세일
    if old and "price" in out and _num(old.group(1)) > out["price"]:
        out.update(price=_num(old.group(1)), sale=out["price"])
    return out


def parse_veck(body: str, code: str) -> dict:
    """벡: 「34 [U.W／淡] ￥50,600 カート」처럼 사이즈마다 한 줄. 꺾쇠 안은 워싱 이름이라 뺀다."""
    t = re.search(r'<h2[^>]*class="pd-name"[^>]*>(.*?)</h2>', body, re.S)
    if not t or not re.search(rf"(?<![0-9A-Z]){re.escape(code)}(?![0-9A-Z])", _page_text(t.group(1))):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    price = re.search(r'data-id="makeshop-item-price:1">\s*([\d,]+)', body)
    box = re.search(r'class="pd-sku-list">(.*?)</table>', body, re.S)
    stock = []
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", box.group(1) if box else "", re.S):
        cells = [_page_text(c) for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)]
        if len(cells) == 4:
            stock.append({"s": _ko_label(re.sub(r"\s*\[[^\]]*\]$", "", cells[1])) or "One Size", "ok": "pd-sku-cart" in row})
    return _with_stock(_num(price.group(1)) if price else 0, stock)


NOT_OURS = {"error": "일본 페이지의 품번이 우리 상품과 다름"}


def parse_luck(body: str, code: str) -> dict:
    """럭: 품절 사이즈에만 soldout 표시가 붙는다."""
    num = re.search(r"商品番号</th>\s*<td>(.*?)</td>", body, re.S)
    if not num or norm(_page_text(num.group(1))) != norm(code):
        return NOT_OURS
    price = re.search(r'class="goods_price">\s*[¥￥]([\d,]+)-?\s*<span class="zeikomi">', body)
    stock = [{"s": _page_text(t), "ok": "soldout" not in c} for c, t in re.findall(r'<span class="goods_size([^"]*)">([^<]*)', body)]
    return _with_stock(_num(price.group(1)) if price else 0, stock)


def parse_domingo(body: str, code: str) -> dict:
    """도밍고(옴니갓 공식): 색마다 묶음이 있고 사이즈마다 남은 수(quantity)가 있다. 품번은 「53-0190T」처럼 0 이 하나 더 붙는다."""
    num = re.search(r'class="brand_code">[^<]*?([0-9A-Z]+)-0*([0-9A-Z]+)', body)
    if not num or norm(num.group(1) + num.group(2)) != norm(code):
        return NOT_OURS
    price = re.search(r'class="price-entity ja">\s*([\d,]+)', body)
    stock = []
    for part in body.split('class="variation-row"')[1:]:
        color = re.search(r'class="color">([^<]*)', part)
        for item in part.split('class="variation-col-item"')[1:]:
            size, left = re.search(r'class="size">([^<]*)', item), re.search(r'class="quantity">\s*(\d+)', item)
            if color and size:
                stock.append({"s": _ko_label(f"{_page_text(color.group(1))} / {_page_text(size.group(1))}"), "ok": bool(left and int(left.group(1)) > 0 and "add_cart" in item)})
    return _with_stock(_num(price.group(1)) if price else 0, stock)


def parse_moonloid(body: str, code: str) -> dict:
    """문로이드: 「商品コード：… ￥40,700 20％OFF ￥ 32,560」. 사이즈마다 상자가 있고 살 수 있으면 장바구니 주소가 있다."""
    m = re.search(r"商品コード\s*[：:]\s*(\S+)\s*[￥¥]\s*([\d,]+)(?:\s*\d+\s*[％%]\s*OFF\s*[￥¥]\s*([\d,]+))?", _page_text(body))
    if not m or norm(m.group(1)) != norm(code):
        return NOT_OURS
    stock, color = [], ""
    for part in re.split(r'(?=class="m-color-header__name"|class="indexItem")', body)[1:]:
        if part.startswith('class="m-color'):
            color = _page_text(part[part.index(">") + 1:].split("</div>")[0])
            continue
        size = re.search(r'class="size">([^<]*)', part)
        if size:
            stock.append({"s": _ko_label(f"{color} / {_page_text(size.group(1))}".strip(" /")), "ok": "item-sku-cart-entry-url" in part.split("addFav")[0]})
    out = _with_stock(_num(m.group(2)), stock)
    if "price" in out and m.group(3) and _num(m.group(3)) < out["price"]:
        out["sale"] = _num(m.group(3))
    return out


def parse_bruges(body: str, code: str) -> dict:
    """서클 아오모리: 사이즈 선택 칸의 이름 뒤에 SOLD OUT 이 붙는다."""
    num = re.search(r"商品番号\s*([0-9A-Z-]+)", _page_text(body))
    if not num or not norm(num.group(1)).endswith(norm(code)):
        return NOT_OURS
    price = re.search(r'class="field_price">\s*[¥￥]([\d,]+)\s*<em class="tax">\(税込\)', body)
    buy = "class=\"skubutton\"" in body
    sizes = [_page_text(t) for t in re.findall(r"<option value='(?!#NONE#)[^']*'[^>]*>([^<]*)", body)]
    stock = [{"s": re.sub(r"\s*SOLD ?OUT$", "", t), "ok": buy and not t.endswith(("SOLD OUT", "SOLDOUT"))} for t in sizes]
    return _with_stock(_num(price.group(1)) if price else 0, stock)


def parse_avenue(body: str, code: str) -> dict:
    """아베뉴: 색마다 「COLOR:BEIGE … 46,200円 No:#2632008」과 사이즈 선택 칸이 있다. 선택 칸에는 살 수 있는 사이즈만 나온다."""
    price, stock, gone = 0, [], []
    for box in re.split(r"COLOR:", body)[1:]:
        color = re.sub(r"[(（].*$", "", _page_text(box.split("<br")[0])).strip()
        m = re.search(r"([\d,]+)円\s*No:#\s*([\w-]+)", _page_text(box[:1500]))
        if not m or norm(m.group(2)) != norm(code):
            continue
        price = price or _num(m.group(1))
        sel = re.search(r'<select name="size">(.*?)</select>', box, re.S)
        sizes = re.findall(r'<option value="([^"]+)"', sel.group(1)) if sel and "税込" in box else []
        stock += [{"s": f"{color} / {z}", "ok": True} for z in sizes]
        if not sizes and "/" not in color:  # 위쪽 설명 글에도 같은 「COLOR:」가 있어, 선택 칸이 있는 색은 아래에서 뺀다
            gone.append(color)
    sized = {q["s"].rsplit(" / ", 1)[0] for q in stock}
    stock += [{"s": f"{c} / One Size", "ok": False} for c in dict.fromkeys(gone) if c not in sized]
    return _with_stock(price, stock) if price else {"error": "일본 페이지의 품번이 우리 상품과 다름"}


def parse_takeoff(body: str, code: str) -> dict:
    """테이크오프: 색×사이즈 표. 살 수 있는 칸에는 고르는 단추가, 품절 칸에는 x가 있다."""
    num = re.search(r"商品番号\s*<span>([^<]+)", body)
    if not num or norm(num.group(1)) != norm(code):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    price = re.search(r"税込([\d,]+)円", body)
    box = re.search(r'<table class="size-color">(.*?)</table>', body, re.S)
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", box.group(1) if box else "", re.S)
    sizes = [_page_text(t) for t in re.findall(r"<td[^>]*>(.*?)</td>", rows[0], re.S)][1:] if rows else []
    stock = []
    for row in rows[1:]:
        color = re.search(r"<th[^>]*>(.*?)</th>", row, re.S)
        cells = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if color and len(cells) == len(sizes):
            stock += [{"s": f"{_ko_label(_page_text(color.group(1)))} / {z}", "ok": 'type="radio"' in c} for z, c in zip(sizes, cells)]
    return _with_stock(_num(price.group(1)) if price else 0, stock)


def parse_coolcat(body: str, code: str) -> dict:
    """쿨캣(예전 메이크숍 화면): 고를 것이 없는 상품만 읽는다. 살 수 있으면 장바구니 그림이 있다."""
    t = re.search(r'property="og:title"\s+content="([^"]*)"', body)
    price = re.search(r'property="product:price:amount"\s+content="([\d.,]+)"', body)
    if not t or not re.search(rf"(?<![0-9A-Z]){re.escape(code)}(?![0-9A-Z])", htmlmod.unescape(t.group(1))):
        return NOT_OURS
    return _with_stock(_num(price.group(1)) if price else 0, [{"s": "One Size", "ok": "/cart-gobt.gif" in body}])


def _tidy_stock(stock: list[dict]) -> list[dict]:
    """「사이즈 / 색」 순서, 색 앞의 번호, 사이즈 뒤의 (40)을 정리해 「색 / 사이즈」로 맞춘다."""
    size = re.compile(r"^(X{0,3}[SL]|M|\d{2})(?:\(\d+\))?$")
    out = []
    for q in stock:
        parts = [p.strip() for p in q["s"].split(" / ")]
        if len(parts) == 2 and size.match(parts[0]) and not size.match(parts[1]):
            parts.reverse()
        parts = [size.sub(r"\1", p) if size.match(p) else re.sub(r"^\(?\d{3}\)?\s*", "", p) for p in parts]
        out.append({**q, "s": " / ".join(parts)})
    return out


def _page_text(t: str) -> str:
    return " ".join(htmlmod.unescape(re.sub(r"<[^>]+>", " ", t)).split())


def parse_amebon(body: str, code: str) -> dict:
    """아메리카본: 「색： 사이즈 は売り切れました」는 품절, ItemStock 선택 목록은 재고 있음."""
    text = _page_text(body)
    if norm(code) not in norm(text):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    price = re.search(r"販売価格\s*[：:]\s*([\d,]+)\s*円\s*[(（]税込", text)
    gone = re.findall(r"<p>\s*([^<]+?)\s*は売り切れました", body)
    box = re.search(r'<select[^>]*id="ItemStock"[^>]*>(.*?)</select>', body, re.S)
    have = [_page_text(o) for o in re.findall(r"<option[^>]*>(.*?)</option>", box.group(1), re.S)] if box else []
    label = lambda s: _ko_label(re.sub(r"\s*[：:]\s*", " / ", s))
    stock = [{"s": label(s), "ok": False} for s in gone] + [{"s": label(s), "ok": True} for s in have]
    stock.sort(key=lambda q: q["s"])
    return _with_stock(_num(price.group(1)) if price else 0, stock)


def parse_milwaukee(body: str, code: str) -> dict:
    """밀워키: 「Color/Size」로 시작하는 표. 첫 줄은 사이즈, 다음 줄부터 색마다 ○×."""
    text = _page_text(body)
    if norm(code) not in norm(text):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    price = re.search(r"税込\s*[\\\\￥¥]?\s*([\d,]+)", text)
    box = re.search(r"Color/Size(.*?)</table>", body, re.S | re.I)
    rows = [[_page_text(c) for c in re.findall(r"<td[^>]*>(.*?)</td>", r, re.S | re.I)]
            for r in re.findall(r"<tr[^>]*>(.*?)</tr>", "<tr><td>Color/Size" + (box.group(1) if box else ""), re.S | re.I)]
    if len(rows) < 2 or any(len(r) != len(rows[0]) for r in rows):
        return {"error": "일본 재고 형식 이상"}
    stock = [{"s": f"{r[0]} / {s}", "ok": m in ("○", "◯", "△")} for r in rows[1:] for s, m in zip(rows[0][1:], r[1:])]
    return _with_stock(_num(price.group(1)) if price else 0, stock)


def parse_jeansstation(body: str, code: str) -> dict:
    """진즈스테이션: 색마다 한 칸이고 사이즈마다 장바구니나 「在庫切れ」가 있다. 「メーカー希望小売価格」가 정가, 「価格」가 지금 파는 값.
    JSON-LD 에는 색이나 사이즈가 비는 상품이 있어(12/31) 이름과 가격만 쓴다."""
    r = parse_ld_group(body, code)
    if "price" not in r:
        return r
    ko = lambda t: _ko_label(re.sub(r"^.*\((?:[^/)]*/)?([^)]*)\)$", r"\1", _page_text(t)))  # 「128(NVY/ネイビー)」「NAVY(ネイビー)」
    stock = []
    for box in re.split(r'fs-c-variationList__item__title">', body)[1:]:
        for row in re.split(r'variationName__name">', box)[1:]:
            size = _page_text(row.split("<", 1)[0]).replace("サイズ", "").strip()
            stock.append({"s": f"{ko(box.split('<', 1)[0])} / {size}", "ok": "addToCart--variation" in row and "stock--outOfStock" not in row})
    r = _with_stock(r["price"], stock)
    full = re.search(r'productPrice--listed">.*?__value">([\d,]+)<', body, re.S)
    full = _num(full.group(1)) if full else 0
    if "price" in r and full > r["price"]:
        r["price"], r["sale"] = full, r["price"]
    return r


def parse_ocnk(body: str, code: str) -> dict:
    """델보마즈·트랙(같은 매장 프로그램): 재고 표에 색 칸(rowgroup)과 사이즈 칸이 있다. 델보마즈는 「在庫なし」가 품절,
    트랙은 살 수 있는 옵션만 「ネイビー/42」로, 빌리지는 「BLACK : 38」로 보여 준다. 세금 별도 값이 함께 나오면 세금 포함 값을 쓴다."""
    if norm(code) not in norm(_page_text(body)):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    price = re.search(r'id="tax_included_price"[^>]*>\s*([\d,]+)', body)
    if not price and re.search(r'class="(?:[^"]* )?tax_label"[^>]*>\s*[(（]税込', body):
        price = re.search(r'id="pricech"[^>]*>\s*([\d,]+)', body)
    box = re.search(r'id="variation_list_item"(.*?)</table>', body, re.S)
    stock, color = [], ""
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", box.group(1) if box else "", re.S):
        heads = re.findall(r'<t[hd][^>]*class="[^"]*stocklist_option[^"]*"([^>]*)>(.*?)</t[hd]>', row, re.S)
        cell = re.search(r'<td[^>]*class="((?![^"]*stocklist_option)[^"]*)"[^>]*>(.*)</td>', row, re.S)
        if not heads or not cell:
            continue
        names = []
        for attr, h in heads:
            if 'scope="rowgroup"' in attr:
                color = _page_text(h)
            else:
                names.append(_page_text(h))
        label = " / ".join(x for x in [color, *names] if x)
        if not color:
            label = re.sub(r"\s*/\s*|\s*:\s*", " / ", label)  # 빌리지는 「BLACK : 38」
        gone = "完売" in label  # 잭래빗은 「グレイ 30インチ 完売」
        label = re.sub(r"^(\S+)\s+(\S+?)(?:インチ|サイズ)(?:\s*完売)?$", r"\1 / \2", label)
        stock.append({"s": _ko_label(label), "ok": not gone and "soldout" not in cell.group(1) and "在庫なし" not in cell.group(2)})
    # 빌리지의 색×사이즈 표(1/3): 첫 줄이 사이즈, 첫 칸이 색이고 칸마다 vari_stock_<색>_<사이즈>
    names = {k: _page_text(t) for k, t in re.findall(r'<td[^>]*stocklist_option[^>]*id="vari_(\d+)"[^>]*>(.*?)</td>', box.group(1) if box else "", re.S)}
    cells = re.findall(r'<td[^>]*class="([^"]*)"[^>]*id="vari_stock_(\d+)_(\d+)"', box.group(1) if box else "")
    if cells and all(c in names and z in names for _, c, z in cells):
        size = {"Small": "S", "Medium": "M", "Large": "L", "X-Large": "XL", "XX-Large": "XXL"}
        stock = [{"s": f"{_ko_label(names[c])} / {size.get(names[z], names[z])}", "ok": "soldout" not in k} for k, c, z in cells]
    one = re.search(r'class="stock">\s*<span class="([^"]*)">\s*\[在庫', body)
    if not stock and one and not box:  # 고를 것이 없는 상품: 「[在庫QTY:1]」
        stock = [{"s": "One Size", "ok": "soldout" not in one.group(1) and "なし" not in body[one.end():one.end() + 8]}]
    if not stock and re.search(r"SOLD ?OUT|売り切れ|在庫なし|品切れ", _page_text(body), re.I) and price:
        return {"price": _num(price.group(1)), "soldOut": True}
    return _with_stock(_num(price.group(1)) if price else 0, stock)


def parse_ocnk_select(body: str, code: str, taxed: bool = False) -> dict:
    """스퍼스·더 티: 사이즈 선택 칸의 번호마다 「zaikoArray[1][번호] = 재고 수」가 적혀 있다."""
    num = re.search(r'class="model_number_value">\s*([^<]+)', body)
    if not num or (norm(code) not in norm(num.group(1)) if taxed else norm(num.group(1)) != norm(code)):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    price = re.search(r'id="tax_included_price"[^>]*>\s*([\d,]+)', body)
    if not price and taxed:
        price = re.search(r'id="pricech"[^>]*>\s*([\d,]+)', body)
    if not price and re.search(r'class="(?:[^"]* )?tax_label"[^>]*>\s*[(（]税込', body):
        price = re.search(r'id="pricech"[^>]*>\s*([\d,]+)', body)
    box = re.search(r'<select[^>]*name="cart_addvariant_[^"]*"[^>]*>(.*?)</select>', body, re.S)
    left = {k: int(v or 0) for k, v in re.findall(r"zaikoArray\[\d+\]\[(\d+)\]\s*=\s*'?(-?\d*)'?\s*;", body)}
    stock = []
    for value, label in re.findall(r'<option[^>]*value="(\d+)"[^>]*>([^<]*)', box.group(1) if box else ""):
        if value not in left:
            return {"error": "일본 재고 형식 이상"}
        stock.append({"s": _ko_label(re.sub(r"[(（][^)）]*[ァ-ヶ][^)）]*[)）]$", "", _page_text(label))), "ok": left[value] > 0})
    return _with_stock(_num(price.group(1)) if price else 0, stock)


def parse_easyshop(body: str, item: dict) -> dict:
    """세컨드(2ND): 옵션마다 「상품명(カラーBK, サイズ40)」, 가격, InStock/SoldOut 이 적혀 있다. 큰 사이즈만 비싼 상품이 있어
    우리 색에서 가장 많은 옵션에 붙은 가격을 쓴다."""
    rows = re.findall(r'itemprop="name" content="([^"]*)".*?itemprop="price" content="(\d+)".*?itemprop="availability" content="(\w+)"', body, re.S)
    if not rows or any(norm(item.get("code") or "") not in norm(n) for n, _, _ in rows):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    want, stock, prices = item.get("jpColor") or "", [], []
    for name, price, state in rows:
        m = re.search(r"\(((?:[^()]|\([^()]*\))*)\)$", htmlmod.unescape(name).strip())
        label = re.sub(r"カラー|サイズ", "", m.group(1)).replace("U.S", "US").replace("\u3000", " ") if m and len(rows) > 1 else "One Size"
        if "予約" in label:  # 「御予約」는 나중에 만드는 주문이라 재고가 아니다
            continue
        label = re.sub(r"[(（]\+?[\d,]+円[)）].*$", "", label.replace("在庫あり", "").strip(" ,"))  # 「40(+3300円)：…」
        label = _ko_label(" / ".join(x.strip() for x in label.split(",")) or "One Size")
        stock.append({"s": label, "ok": state == "InStock"})
        if not want or label == want or label.startswith(want + " / "):
            prices.append(int(price))
    if not prices:
        return {"error": f"일본 매장 옵션에 우리 색({want})이 없음"}
    return _with_stock(max(sorted(set(prices)), key=prices.count), stock)


def parse_jetrug(body: str, code: str) -> dict:
    """제트러그: 상품 페이지 하나가 한 색이다. 「サイズ 在庫 M 1 L 1 XL ×」 표에서 숫자나 ×를 읽는다."""
    num = re.search(r'class="model_number_value"[^>]*>(.*?)</span>', body, re.S)
    if not num or not norm(_page_text(num.group(1))).startswith(norm(code)):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    price = re.search(r'id="pricech"[^>]*>\s*([\d,]+)\s*円\s*</span>\s*<span[^>]*>\s*[(（]税込', body)
    box = re.search(r'id="variation_list_item"(.*?)cart_addquantity', body, re.S)
    text = _page_text("<x" + box.group(1)) if box else ""
    pairs = re.findall(r"(\S+)\s+(\d+|[○◯△×])(?=\s|$)", text.split("在庫", 1)[-1].split("販売価格")[0])
    if not pairs:
        return {"error": "일본 재고 형식 이상"}
    return _with_stock(_num(price.group(1)) if price else 0, [{"s": s, "ok": m not in ("×", "0")} for s, m in pairs])


def parse_xaas(body: str, code: str) -> dict:
    """리얼문·아베뉴·크림: 사이즈 표(크림)가 있으면 △◯×로 재고를 읽는다. 선택 목록만 있는 매장(리얼문·아베뉴)은
    품절 사이즈도 목록에 섞여 나와(12/31 확인) 재고를 믿을 수 없으므로 가격만 읽는다."""
    clean = lambda t: " ".join(htmlmod.unescape(re.sub(r"<[^>]+>", " ", t)).split())
    g = next((j for j in _json_ld(body) if j.get("@type") == "Product"), None)
    if not g or norm(code) not in norm(htmlmod.unescape(str(g.get("name") or ""))):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    offer = g.get("offers") or {}
    price = _num(str(offer.get("price") or ""))
    heads = [clean(x) for x in re.findall(r'<td[^>]*class="variation1_item_names"[^>]*>(.*?)</td>', body, re.S)]
    marks = [clean(x) for x in re.findall(r'<span class="stock_rest">(.*?)</span>', body, re.S)]
    if heads and len(heads) == len(marks):
        return _with_stock(price, [{"s": h, "ok": m != "×"} for h, m in zip(heads, marks)])
    rows = [r for r in (clean(x) for x in re.findall(r'<td[^>]*class="variation2_item_names"[^>]*>(.*?)</td>', body, re.S)) if r]
    if heads and rows and len(marks) == len(heads) * len(rows):  # 크림의 색×사이즈 표: 한 줄이 한 사이즈
        return _with_stock(price, [{"s": f"{_ko_label(h)} / {r}", "ok": marks[i * len(heads) + j] != "×"} for j, h in enumerate(heads) for i, r in enumerate(rows)])
    if not price:
        return {"error": "일본 가격을 찾지 못함"}
    return {"price": price, "soldOut": None}


def realmoon_stock(r: dict, body: str, item: dict) -> dict:
    """리얼문: 손님이 색·사이즈를 고를 때 화면이 부르는 재고 주소를 우리 색에 대해서만 읽는다(상품마다 대여섯 번, fetch 간격 지킴).
    색이 여럿인데 jpColor 가 없거나 하나라도 읽지 못하면 재고는 모르는 것으로 둔다."""
    gid = re.search(r'id="hidGoodsId"[^>]*value="(\d+)"', body)
    if "price" not in r or not gid:
        return r
    def options(n: int) -> list[tuple[str, str]]:
        box = re.search(rf'<select id="selVariation{n}".*?</select>', body, re.S)
        return [(v, " ".join(htmlmod.unescape(t).split())) for v, t in re.findall(r'<option value="(\d+)">(.*?)</option>', box.group(0), re.S)] if box else []
    first, second, want = options(1), options(2), item.get("jpColor")
    if options(3) or not first:
        return r
    if second:
        mine = [o for o in first if o[1] == want] if want else first
        if want and not mine:
            return {"error": f"일본 매장 옵션에 우리 색({want})이 없음"}
        if len(mine) != 1:
            return r
        pairs = [(mine[0][0], v, f"{mine[0][1]} / {t}") for v, t in second]
    else:
        pairs = [(v, "", t) for v, t in first]
    if len(pairs) > 12:
        return r
    stock = []
    for a, b, label in pairs:
        q = {"goodsId": gid.group(1), "firstOptionId": a, **({"secondOptionId": b} if b else {}), "variationCount": 2 if b else 1}
        st, _final, text = fetch(f"https://{JP_REALMOON}/ajax/stockList/detail?" + urllib.parse.urlencode(q), {"X-Requested-With": "XMLHttpRequest"})
        try:
            row = json.loads(text)["data"][0] if st == 200 else None
            stock.append({"s": label, "ok": row["ALWAYS_STOCK_FG"] == "1" or int(float(row["STOCK_NUM"])) > 0})
        except (ValueError, KeyError, IndexError, TypeError):
            return r
    if want and second:  # 색은 이미 골랐다. only_color 가 색 이름을 떼어 낸다
        return {**r, "soldOut": not any(x["ok"] for x in stock), "stock": stock}
    return _with_stock(r["price"], stock)


def parse_coney(body: str, code: str) -> dict:
    """코니 아일랜드: 제목 끝의 [ZA-0210] 품번을 확인하고, 상자마다 세금 포함 값과 품절 표시를 읽는다."""
    t = re.search(r'<h1[^>]*class="item_page_title"[^>]*>(.*?)</h1>', body, re.S)
    if not t or norm(code) not in {norm(c) for c in re.findall(r"\[([^\]]+)\]", htmlmod.unescape(t.group(1)))}:
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    price, stock = 0, []
    for box in re.sub(r"<!--.*?-->", "", body, flags=re.S).split('class="skumultibox')[1:]:
        name = re.search(r"<h3>(.*?)</h3>", box, re.S)
        yen = re.search(r'class="tax_in">\s*[¥￥]([\d,]+)', box)
        if not name or not yen:
            continue
        price = price or _num(yen.group(1))
        stock.append({"s": _ko_label(" / ".join(x.strip() for x in htmlmod.unescape(name.group(1)).split(" / "))), "ok": 'class="addtocart"' in box and "SOLD OUT" not in box.split('class="addtocart"')[0]})
    return _with_stock(price, stock)


def _json_ld(body: str) -> list[dict]:
    out = []
    for t in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', body, re.S):
        try:
            j = json.loads(t, strict=False)
        except ValueError:
            continue
        out += j if isinstance(j, list) else [j]
    return [j for j in out if isinstance(j, dict)]


def parse_color_price(p: dict, item: dict) -> dict:
    """챔피온 공식몰·마룬: 우리 색의 옵션만 본다. 살 수 있는 옵션에 가장 많이 붙은 값을 쓴다(품절 사이즈만 싸게 적힌 일이 있다)."""
    want, mine = item.get("jpColor") or "", []
    for v in p.get("variants") or []:
        color, size = str(v.get("option1") or "").strip(), str(v.get("option2") or "").strip()
        if not size:
            color, _, size = color.rpartition("/")  # 마룬: 「ダークネイビー/M」
        if color.strip() == want:
            mine.append((size.strip() or "One Size", int(v["price"]) // 100, int(v.get("compare_at_price") or 0) // 100, bool(v.get("available"))))
    if not want or not mine:
        return {"error": f"일본 매장 옵션에 우리 색({want})이 없음"}
    pairs = [(y, c) for _, y, c, ok in mine if ok] or [(y, c) for _, y, c, _ in mine]
    price, compare = max(sorted(set(pairs)), key=pairs.count)
    out: dict = {"price": price, "soldOut": not any(m[3] for m in mine), "stock": [{"s": f"{want} / {size}", "ok": ok} for size, _, _, ok in mine]}
    if compare > price:  # 세일 중: 사이트 기준은 정가, 세일가는 따로 기록
        out["price"], out["sale"] = compare, price
    return out


def parse_ld_group(body: str, code: str) -> dict:
    """디럭스웨어·톱지미: 옵션마다 색·사이즈·재고가 적힌 JSON-LD. 사이즈 칸이 비면 옵션 이름에서 상품명과 색을 뺀 나머지가 사이즈다."""
    g = next((j for j in _json_ld(body) if j.get("@type") == "ProductGroup"), None)
    if not g or norm(code) not in norm(g.get("name") or ""):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    stock, prices = [], []
    for v in g.get("hasVariant") or []:
        o = v.get("offers") or {}
        color, size = str(v.get("color") or "").strip(), str(v.get("size") or "").strip()
        if not size:
            size = str(v.get("name") or "").replace(str(g["name"]), "", 1).strip()
            size = size.removesuffix(color).strip() if color else size
        size = re.sub(r"^.*?(\S+)\([A-Z]+\)-size$", r"\1", size)  # 빅 아메리칸 숍: 「GREEN 0(XS)-size」
        if not color:  # 코코치야: 「インディゴ M」
            color, size = (re.match(r"^(\S+) (X{0,3}[SL]|M)$", size) or re.match(r"^()(.*)$", size)).groups()
        prices.append(_num(str(o.get("price") or "")))
        stock.append({"s": " / ".join(x for x in (color, "One Size" if size in ("", "-") else size) if x), "ok": "InStock" in str(o.get("availability") or "")})
    return _with_stock(max(prices, default=0), stock)


def parse_jackman(body: str, code: str) -> dict:
    """잭맨: 색 이름 목록과 size-check-color1, 2 … 칸의 순서가 같다. 「M：○」에서 ×만 품절(△는 적게 남음)."""
    g = next((j for j in _json_ld(body) if j.get("@type") == "Product"), None)
    if not g or norm(code) not in norm(str(g.get("mpn") or "")):
        return {"error": "일본 페이지의 품번이 우리 상품과 다름"}
    text = lambda t: " ".join(htmlmod.unescape(re.sub(r"<[^>]+>", " ", t)).split())
    colors = [re.sub(r"^\d+\s*[:：]\s*", "", text(x)) for x in re.findall(r'<dd[^>]*block-color--item-description[^>]*>(.*?)</dd>', body, re.S)]
    parts = re.split(r'<span[^>]*id="size-check-color(\d+)"[^>]*>', body)
    boxes = {int(parts[i]): parts[i + 1] for i in range(1, len(parts) - 1, 2)}
    if not colors or len(colors) != len(boxes):
        return {"error": "일본 재고 형식 이상"}
    stock = []
    for n, color in enumerate(colors, 1):
        for size, mark in re.findall(r"<span>\s*([^<：:]+?)\s*[：:]\s*([○△×])\s*</span>", htmlmod.unescape(boxes.get(n, ""))):
            stock.append({"s": f"{color} / {'One Size' if size == 'F' else size}", "ok": mark != "×"})
    return _with_stock(_num(str((g.get("offers") or {}).get("price") or "")), stock)


def check_jp(item: dict) -> dict:
    return only_color(item, _check_jp(item))


def _check_jp(item: dict) -> dict:
    url = item.get("url") or ""
    host = urllib.parse.urlparse(url).netloc
    if host in EXCLUDED:
        return {"skip": EXCLUDED[host]}
    if host == JP_NANAMICA:
        st, _final, body = fetch(url)
        if st != 200:
            return {"error": f"일본 페이지 읽기 실패 (HTTP {st})"}
        return parse_nanamica(body, item.get("code") or "")
    if host in (JP_MCCOYS, JP_SE7EN, JP_BLACKSIGN, JP_JACKMAN, JP_AMEBON, JP_MILWAUKEE, JP_JETRUG, JP_JEANSST, JP_CONEY, JP_VECK) or host in JP_ONE or host in JP_UNIQUE | JP_LD | JP_OCNK | JP_OCNK_SELECT | JP_EASYSHOP | JP_COLORME | JP_BASE | JP_MAKESHOP | JP_MAKESHOP2 | JP_XAAS:
        st, final, body = fetch(url)
        if st == 200 and urllib.parse.urlparse(final or url).path.rstrip("/").endswith("/notfound"):
            st = 404  # 맥코이는 없는 상품을 안내 화면으로 넘기면서 200 을 준다
        if st != 200:
            return {"error": f"일본 페이지 읽기 실패 (HTTP {st})"}
        code = re.sub(r" [A-Z]{2}$", "", item.get("code") or "")  # 「ZB-0148 GR」처럼 색을 가르려고 우리가 붙인 두 글자는 뺀다
        if host == JP_MCCOYS:
            return parse_mccoys(body, code)
        if host in (JP_AMEBON, JP_MILWAUKEE, JP_JETRUG, JP_JEANSST):
            return {JP_AMEBON: parse_amebon, JP_MILWAUKEE: parse_milwaukee, JP_JETRUG: parse_jetrug, JP_JEANSST: parse_jeansstation}[host](body, code)
        if host in JP_UNIQUE:
            return parse_unique(body, item)
        if host in JP_OCNK:
            return parse_ocnk(body, code)
        if host in JP_OCNK_SELECT:
            return parse_ocnk_select(body, code, host == JP_OCNK_IN)
        if host in JP_EASYSHOP:
            return parse_easyshop(body, item)
        if host in JP_COLORME:
            return parse_colorme(body)
        if host in JP_BASE:
            return parse_base(body)
        if host in JP_LD:
            return parse_ld_group(body, code)
        if host == JP_JACKMAN:
            return parse_jackman(body, code)
        if host in JP_MAKESHOP2:
            return parse_makeshop2(body, code)
        if host in JP_ONE:
            return globals()[JP_ONE[host]](body, code)
        if host == JP_VECK:
            return parse_veck(body, code)
        if host == JP_CONEY:
            return parse_coney(body, code)
        if host == JP_REALMOON:
            return realmoon_stock(parse_xaas(body, code), body, item)
        if host in JP_XAAS:
            return parse_xaas(body, code)
        return parse_makeshop(body, code) if host in JP_MAKESHOP else parse_se7en(body, item)
    if host in JP_META_HOSTS and "/shopdetail/" in url:
        return check_jp_meta(item)
    if host not in JP_HOSTS:
        return {"skip": EXCLUDED.get(host, "자동 대상 아님")}
    base = url.split("?")[0].rstrip("/")
    st, final, body = fetch(base + ".js" + ("?country=JP" if host in JP_COUNTRY_HOSTS else ""))
    if st != 200 or not body.lstrip().startswith("{"):
        return {"error": f"일본 페이지 읽기 실패 (HTTP {st})"}
    if host in JP_GEO_HOSTS and urllib.parse.urlparse(final or url).netloc != host:
        return {"error": "일본 매장이 아닌 해외용 매장으로 넘어감"}
    try:
        p = json.loads(body)
        if host in JP_COLOR_PRICE_HOSTS:
            return parse_color_price(p, item)
        price = round(int(p["price"]) / 100)
        if host in JP_COMMON_PRICE_HOSTS:
            ps = [int(v["price"]) for v in p["variants"]]
            price = round(max(sorted(set(ps)), key=ps.count) / 100)
        compare = round(int(p.get("compare_at_price") or 0) / 100)
        avail = any(v.get("available") for v in p.get("variants", []))
        stock = _extract_stock(p)
        if host in JP_TIDY:
            stock = _tidy_stock(stock)
        vs = p.get("variants", [])
        if host in JP_SIZE_PRICE_HOSTS and compare <= price and len(vs) == len(stock):
            want = item.get("jpColor") or ""
            ps = [int(v["price"]) for v, q in zip(vs, stock) if v.get("available") and (not want or q["s"] == want or q["s"].startswith(want + " / "))]
            price = round(max(sorted(set(ps)), key=ps.count) / 100) if ps else price
        if host in JP_TAX_ADD:
            price, compare = price * 110 // 100, compare * 110 // 100
    except Exception as e:
        return {"error": f"일본 가격 형식 이상 ({type(e).__name__})"}
    out: dict = {"price": price, "soldOut": not avail}
    if stock:
        out["stock"] = stock
    if compare > price:  # 세일 중: 정가와 세일가를 따로 기록한다. 화면은 세일가로 계산한다(build.py use_jp_sale)
        out["price"] = compare
        sale = live_sale(p, item.get("jpColor") or "")
        if sale and host in JP_TAX_ADD:
            sale = sale * 110 // 100
        if sale and sale < compare:
            out["sale"] = sale
    return out


def live_sale(p: dict, color: str) -> int:
    """지금 살 수 있는 (우리 색의) 옵션이 모두 세일 중일 때만 그 세일가. 값이 여럿이면 가장 비싼 것.
    품절된 색이나 사이즈 하나만 싸게 적힌 값을 세일가로 보여 주지 않는다."""
    live = [v for v in p.get("variants") or [] if v.get("available") and (not color or color in _ko_label(str(v.get("title") or "")).replace("_", " "))]
    if not live or any(int(v.get("compare_at_price") or 0) <= int(v["price"]) for v in live):
        return 0
    return round(max(int(v["price"]) for v in live) / 100)


# ---------- 일본 공식몰의 한국 배송가 ----------

OD_HOSTS = {"asia.graphpaper-tokyo.com", "asia.freshservice.jp"}


def parse_od(page: str, js: str) -> dict:
    """한국용 화면에서 관세·세금 포함 원화 가격과 재고를 읽는다. 통화가 원화가 아니면 믿지 않는다."""
    cur = re.search(r'property="og:price:currency"\s+content="([^"]+)"', page)
    amt = re.search(r'property="og:price:amount"\s+content="([\d.,]+)"', page)
    if not cur or cur.group(1) != "KRW" or not amt:
        return {"error": "한국 배송가를 원화로 읽지 못함"}
    price = round(float(amt.group(1).replace(",", "")))
    try:
        ok = any(v.get("available") for v in json.loads(js).get("variants", []))
    except Exception:
        return {"error": "한국 배송 재고를 읽지 못함"}
    return {"price": price, "soldOut": not ok}


def check_od(item: dict) -> dict:
    url = str((item.get("od") or {}).get("u") or "")
    if urllib.parse.urlparse(url).netloc not in OD_HOSTS:
        return {"skip": "자동 대상 아님"}
    st, final, page = fetch(url)
    if st == 404:
        return {"soldOut": True}
    if st != 200 or urllib.parse.urlparse(final or url).netloc not in OD_HOSTS:
        return {"error": f"한국 배송 페이지 읽기 실패 (HTTP {st})"}
    st, _final, js = fetch(url.split("?")[0] + ".js?country=KR")
    return parse_od(page, js) if st == 200 else {"error": f"한국 배송 재고 읽기 실패 (HTTP {st})"}


# ---------- 한국 ----------

PRICE_PATTERNS = [
    r'property="product:price:amount"\s+content="([\d.,]+)"',
    r'content="([\d.,]+)"\s+property="product:price:amount"',
    r"product_price\s*=\s*'([\d.,]+)'",
    r'"product_price"\s*:\s*"?([\d.,]+)',
]
SALE_PATTERNS = [
    r'property="product:sale_price:amount"\s+content="([\d.,]+)"',
    r'content="([\d.,]+)"\s+property="product:sale_price:amount"',
]


def _num(s: str) -> int:
    return round(float(s.replace(",", "")))


def check_kr(item: dict) -> dict:
    url = item.get("krUrl")
    if not url:
        return {"skip": "한국 주소 없음"}
    st, final, body = fetch(url)
    if blocked(final, body):
        return {"error": "한국 매장 접속 확인 화면"}
    if st != 200:
        return {"error": f"한국 페이지 읽기 실패 (HTTP {st})"}
    price = sale = None
    for pat in PRICE_PATTERNS:
        m = re.search(pat, body)
        if m:
            price = _num(m.group(1))
            break
    for pat in SALE_PATTERNS:
        m = re.search(pat, body)
        if m:
            sale = _num(m.group(1))
            break
    if not price:
        return {"error": "한국 가격을 찾지 못함"}
    sold = None
    m = re.search(r"is_soldout_icon\s*=\s*'([TF])'", body)  # 카페24: 모든 사이즈가 품절이면 T
    if m:
        sold = m.group(1) == "T"
    out = {"price": price, "soldOut": sold}
    m = re.search(r'property="og:title"\s+content="([^"]*)"', body) or re.search(r'content="([^"]*)"\s+property="og:title"', body)
    if m:
        out["title"] = re.sub(r"\s+", " ", htmlmod.unescape(m.group(1))).strip()
    m = re.search(r'"brand"\s*:\s*\{\s*"@type"\s*:\s*"Brand"\s*,\s*"name"\s*:\s*"([^"]*)"', body)
    if m:
        brand = m.group(1)
        try:
            brand = json.loads(f'"{brand}"')  # 「BUZZ RICKSON\\u0027S」처럼 적힌 특수문자를 되돌린다
        except ValueError:
            pass
        out["brand"] = htmlmod.unescape(brand).strip()
    if sale and sale < price:
        out["sale"] = sale
    return out


# ---------- 한국 주소 찾기 ----------

LINK_RE = re.compile(r'<a[^>]+href="([^"]*(?:product_no=\d+|/product/[^"]+/\d+/)[^"]*)"[^>]*>(.*?)</a>', re.S | re.I)


def _search_links(base: str, keyword: str) -> tuple[int, str, str]:
    q = urllib.parse.urlencode({"keyword": keyword})
    return fetch(f"{base}/product/search.html?{q}")


def _clean_name(s: str) -> str:
    s = re.sub(r"^\s*상품명\s*:\s*", "", s or "")
    return re.sub(r"\([^)]*\)\s*$", "", s).strip()


def search_kr(item: dict) -> list[dict]:
    base = KR_SHOPS[item["ksrc"]]
    code = item.get("code") or ""
    real_code = bool(code) and not code.startswith("CC-")
    ascii_name = bool(re.fullmatch(r"[\x20-\x7e]+", item["name"] or ""))
    keywords = ([code] if real_code else []) + ([_clean_name(item["name"])] if ascii_name else [])
    body, st, final = "", 0, ""
    for kw in keywords:
        st, final, body = _search_links(base, kw)
        if blocked(final, body) or st != 200:
            return [{"error": f"검색 실패 (HTTP {st})"}]
        if LINK_RE.search(body):
            break
    seen: dict[str, dict] = {}
    for href, inner in LINK_RE.findall(body):
        text = htmlmod.unescape(re.sub(r"<[^>]+>", " ", inner))
        text = re.sub(r"\s+", " ", text).strip()
        m = re.search(r"product_no=(\d+)", href) or re.search(r"/product/[^/]+/(\d+)/", href)
        if not m:
            continue
        no = m.group(1)
        full = f"{base}/product/detail.html?product_no={no}"
        c = seen.setdefault(no, {"url": full, "title": ""})
        if len(text) > len(c["title"]):
            c["title"] = text[:160]
    cands = list(seen.values())
    nc, nn = norm(code), norm(item["name"])
    nname = norm(_clean_name(item["name"]))
    for c in cands:
        t = norm(c["title"])
        c["codeMatch"] = bool(real_code and nc and nc in t)
        # 영문 상품명이 그대로 들어 있고(10자 이상) 매장 상품명과 같으면 이름으로 일치
        c["nameMatch"] = bool(ascii_name and len(nname) >= 10 and norm(_clean_name(c["title"])) == nname)
        words = [w for w in re.split(r"[^0-9a-z가-힣]+", item["name"].lower()) if len(w) > 2]
        c["score"] = sum(1 for w in words if w in c["title"].lower()) / max(len(words), 1)
    cands.sort(key=lambda c: (c["codeMatch"], c["nameMatch"], c["score"]), reverse=True)
    return cands[:6]


# ---------- 가격 변화 기록 ----------

HIST_MAX = 60


def kr_now(it: dict) -> int:
    """한국 매장에서 지금 살 수 있는 값(할인 중이면 할인가)."""
    kr, sale = it.get("kr") or 0, it.get("krSale") or 0
    return sale if sale and sale < kr else kr


def log_price(it: dict, side: str, day: str, old: int, new: int) -> None:
    """매일 자동으로 확인한 값만 남긴다. <side>From: 매일 확인을 시작한 날, <side>Hist: [[날짜, 값], ...] (바뀐 적이 있을 때만).
    사람이 데이터를 고쳐서 값이 달라진 것은 가격 변화가 아니므로 마지막 기록만 바로잡는다."""
    f, h = f"{side}From", f"{side}Hist"
    if not old or not new:
        return
    if f not in it:
        it[f] = day
    hist = it.get(h)
    if hist and hist[-1][1] != old:
        hist[-1][1] = old
    if new == old:
        return
    if not hist:
        hist = [[it[f], old]]
    if hist[-1][0] == day:
        hist[-1][1] = new
    else:
        hist.append([day, new])
    it[h] = hist[-HIST_MAX:]


# ---------- 실행 ----------

def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--map", action="store_true", help="한국 상품 주소 찾기")
    ap.add_argument("--check", action="store_true", help="가격 확인")
    ap.add_argument("--jp-only", action="store_true", help="일본 Shopify 매장만 확인")
    ap.add_argument("--apply", action="store_true", help="데이터 파일에 반영")
    ap.add_argument("--limit", type=int, default=0, help="시험용: 앞에서 N개만")
    ap.add_argument("--summary", default="", help="마크다운 요약을 쓸 파일")
    a = ap.parse_args()

    raw = DATA.read_text(encoding="utf-8")
    pj = json.loads(raw)
    items = pj["items"]
    day = today()
    lines: list[str] = [f"## 키라키라 가격 확인 ({day})", ""]

    if a.map:
        cand_out, mapped, ambiguous, failed = [], 0, 0, 0
        todo = [(i, it) for i, it in enumerate(items)
                if it.get("ksrc") in KR_SHOPS and it.get("kr") and not it.get("krUrl")]
        if a.limit:
            todo = todo[: a.limit]
        for i, it in todo:
            cands = search_kr(it)
            if cands and "error" in cands[0]:
                failed += 1
                cand_out.append({"i": i, "brand": it["brand"], "code": it.get("code"), "name": it["name"], "error": cands[0]["error"]})
                continue
            hits = [c for c in cands if c.get("codeMatch")] or [c for c in cands if c.get("nameMatch")]
            # 같은 품번의 색상별 상품이 여럿이면 첫 번째를 씁니다(가격이 같음). 짧은 품번은 하나일 때만.
            kinds = {tuple(sorted(_variants(c["title"]))) for c in hits}
            if len(kinds) <= 1 and (len(hits) == 1 or (hits and (hits[0].get("nameMatch") or len(norm(it.get("code") or "")) >= 5))):
                mapped += 1
                if a.apply:
                    it["krUrl"] = hits[0]["url"]
            else:
                ambiguous += 1
                cand_out.append({"i": i, "brand": it["brand"], "code": it.get("code"), "name": it["name"],
                                 "kr": it["kr"], "candidates": cands})
        CANDIDATES.write_text(json.dumps({"date": day, "items": cand_out}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        lines += [f"### 한국 주소 찾기: {len(todo)}개 검색",
                  f"- 품번으로 하나만 찾음(자동 저장): {mapped}개",
                  f"- 후보가 애매함(확인 필요): {ambiguous}개",
                  f"- 검색 실패: {failed}개", ""]

    if a.check:
        review, stats = [], {"jp_ok": 0, "jp_upd": 0, "kr_ok": 0, "kr_upd": 0, "soldout": 0, "stock_ok": 0, "stock_upd": 0, "err": 0, "skip": 0, "name": 0}
        rng = list(enumerate(items))
        if a.limit:
            rng = rng[: a.limit]
        sides = (("jp", check_jp, "yen", "jpCheckedAt"),) if a.jp_only else (("jp", check_jp, "yen", "jpCheckedAt"), ("kr", check_kr, "kr", "checkedAt"))
        jobs = [(i, it, s) for i, it in rng for s in sides]
        for turn in (1, 2):
            later = []
            for i, it, (side, fn, key, datekey) in jobs:
                label = f'{it["brand"]} {it["name"]}'
                if side == "jp" and not it.get("url"):
                    continue
                if side == "kr" and not it.get("krUrl"):
                    stats["skip"] += 1
                    continue
                r = fn(it)
                if "skip" in r:
                    stats["skip"] += 1
                    continue
                # 접속이 몰려 거절됐거나 잠깐 끊긴 것은 마지막에 한 번만 다시 본다
                if "error" in r and turn == 1 and re.search(r"HTTP (0|404|429|5\d\d)\)", r["error"]):
                    later.append((i, it, (side, fn, key, datekey)))
                    continue
                if "error" in r:
                    stats["err"] += 1
                    reason = r["error"]
                    # 판매 페이지가 없어진 상품: 순위에서 빼고 화면에 알린다. 다시 열리면 아래에서 지운다.
                    # 매장 서버가 멀쩡한 페이지에 잠깐 404를 줄 때가 있어(12/23 DIVERSE 확인) 다른 날에도 404일 때만 없어진 것으로 본다.
                    if side == "jp" and "HTTP 404" in reason and not it.get("jpGone"):
                        since = str(it.get("jp404At") or day)
                        if since < day:
                            if a.apply:
                                it["jpGone"] = True
                                it["jpGoneAt"] = day
                                it.pop("jp404At", None)
                        else:
                            reason = "일본 페이지 읽기 실패 (내일 다시 확인)"
                            if a.apply:
                                it["jp404At"] = day
                    review.append({"i": i, "item": label, "side": side, "reason": reason})
                    continue
                # 비슷한 이름의 다른 상품을 읽은 경우: 가격을 반영하지 않고 확인 목록에 올린다
                if side == "kr" and r.get("title"):
                    if not (same_brand(it, r.get("brand", "")) and same_product(it, r["title"])):
                        stats["name"] += 1
                        review.append({"i": i, "item": label, "side": side, "reason": "한국 상품 이름이 다름", "title": f'{r.get("brand", "")} {r["title"]}'.strip()})
                        continue
                    if a.apply and not it.get("krTitle"):
                        it["krTitle"] = r["title"]
                kr_was = kr_now(it)
                if side == "kr" and r.get("soldOut") is not None and a.apply:
                    if r["soldOut"]:
                        it["krSoldOut"] = True
                    else:
                        it.pop("krSoldOut", None)
                if side == "jp" and a.apply:
                    it.pop("jpGone", None)
                    it.pop("jpGoneAt", None)
                    it.pop("jp404At", None)
                if side == "jp" and r.get("soldOut") is not None:
                    if a.apply:
                        it["jpSoldOut"] = r["soldOut"]
                    if r["soldOut"]:
                        stats["soldout"] += 1
                if side == "jp" and r.get("stock"):
                    stats["stock_ok"] += 1
                    if it.get("jpStock") != r["stock"]:
                        stats["stock_upd"] += 1
                    if a.apply:
                        it["jpStock"] = r["stock"]
                        it["jpStockAt"] = day
                if side == "jp" and a.apply:
                    if r.get("sale"):
                        it["jpSale"] = r["sale"]
                    else:
                        it.pop("jpSale", None)
                if side == "kr" and a.apply:
                    if r.get("sale"):
                        it["krSale"] = r["sale"]
                        it["krSaleAt"] = day
                    else:
                        it.pop("krSale", None)
                        it.pop("krSaleAt", None)
                        it.pop("krSaleNote", None)
                old, new = it.get(key) or 0, r["price"]
                if side == "jp" and old and abs(new * 1.1 - old) / old < 0.005:
                    # 해외 IP(한국 등) 접속 시 Shopify가 소비세 10%를 뺀 금액을 내려주는 경우 기존 세금 포함 정가 유지
                    stats["jp_ok"] += 1
                    continue
                change = abs(new - old) / old if old else 1.0
                if change > THRESHOLD:
                    review.append({"i": i, "item": label, "side": side, "reason": f"가격이 {change:.0%} 바뀜",
                                   "old": old, "new": new})
                    continue
                stats[f"{side}_ok"] += 1
                if new != old:
                    stats[f"{side}_upd"] += 1
                if a.apply:
                    it[key] = new
                    it[datekey] = day
                    log_price(it, side, day, old if side == "jp" else kr_was, new if side == "jp" else kr_now(it))
            if not later:
                break
            time.sleep(60)
            jobs = later
        # 다시 확인하지 못한 한국 할인가는 지우지 않는다. 지우면 정가로 돌아가 절약 금액이 실제보다 커진다.
        # 일본 공식몰의 한국 배송가(od). 못 읽으면 예전 값과 날짜를 그대로 둔다(30일이 지나면 화면이 순위에서 뺀다)
        od_ok = od_upd = od_err = 0
        for i, it in ([] if a.jp_only else rng):
            if not it.get("od"):
                continue
            r = check_od(it)
            if "skip" in r or "error" in r:
                od_err += 1
                continue
            od, new = it["od"], r.get("price")
            if new and abs(new - od["p"]) / od["p"] > THRESHOLD:
                review.append({"i": i, "item": f'{it["brand"]} {it["name"]}', "side": "kr", "reason": f"공식몰 한국 배송가가 {abs(new - od['p']) / od['p']:.0%} 바뀜", "old": od["p"], "new": new})
                continue
            od_ok += 1
            od_upd += bool(new and new != od["p"])
            if a.apply:
                od["p"], od["d"] = new or od["p"], day
                if r["soldOut"]:
                    od["so"] = True
                else:
                    od.pop("so", None)
        # 확인한 지 7일이 지나면 화면(priceCheckMeta 의 saleStale)이 순위와 첫 화면 추천에서 빼고, krSaleAt 이 바뀌면 다시 넣는다.
        if not a.jp_only:
            REVIEW.write_text(json.dumps({"date": day, "items": review}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        lines += ["### 가격 확인",
                  f"- 일본 확인 {stats['jp_ok']}개 (가격 바뀜 {stats['jp_upd']}개, 일본 품절 {stats['soldout']}개, 사이즈별 재고 {stats['stock_ok']}개)",
                  f"- 한국 확인 {stats['kr_ok']}개 (가격 바뀜 {stats['kr_upd']}개)",
                  f"- 공식몰 한국 배송가 확인 {od_ok}개 (가격 바뀜 {od_upd}개, 읽기 실패 {od_err}개)",
                  f"- 확인 필요 {len(review)}개 (20% 넘는 변동, 이름이 다름 {stats['name']}개, 읽기 실패)",
                  f"- 자동 대상 아님 {stats['skip']}개", ""]
        if review:
            lines += ["| 상품 | 쪽 | 이유 |", "|---|---|---|"]
            for r in review[:40]:
                extra = f" ({r['old']:,} → {r['new']:,})" if "new" in r else ""
                lines.append(f"| {r['item'][:40]} | {r['side']} | {r['reason']}{extra} |")
            lines.append("")

    if a.apply:
        indent = 2 if '\n  "' in raw[:300] else 1
        DATA.write_text(json.dumps(pj, ensure_ascii=False, indent=indent) + "\n", encoding="utf-8")

    text = "\n".join(lines)
    print(text)
    if a.summary:
        Path(a.summary).write_text(text + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
