#!/usr/bin/env python3
"""키라키라 (KIRAKIRA) 정적 사이트 빌더.

저장소 루트 기준으로 src/template.html + data/*.json + src/vendor/supabase.umd.js
+ site/img/* 에셋을 합쳐 site/index.html, site/*.json, SEO 정적 페이지(site/p/, site/b/),
robots.txt, sitemap.xml을 생성합니다.
외부 파이썬 패키지 없이 표준 라이브러리만으로 동작합니다.
"""

from __future__ import annotations

import hashlib
import html
import json
import math
import re
import shutil
import struct
import sys
import urllib.parse
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "src"
DATA_DIR = ROOT / "data"
SITE_DIR = ROOT / "site"

SITE_URL = "https://kirakira-jp.shop"
# 옛 주소(web.app)로 오면 대표 주소로 이동. 새 주소가 열리지 않으면 그대로 둔다 (template.html 과 같은 코드)
MOVE_SCRIPT = (
    "<script>(function(){var h=location.hostname;if(h!=='kirakira-3f0c2.web.app'&&h!=='kirakira-3f0c2.firebaseapp.com')return;var n='https://kirakira-jp.shop';fetch(n+'/robots.txt',{mode:'no-cors',cache:'no-store'}).then(function(){location.replace(n+location.pathname+location.search+location.hash)}).catch(function(){})})();</script>"
)
CARD_DESIGN = "1"  # 공유 그림의 모양(scripts/share_cards.py)을 바꾸면 이 숫자를 올린다
GOOGLE_VERIFY = "cgpoKXwqfOOKtnE8_uvTlobZSAbQtEwjWDwJRdudhXc"
IMG_EXTS = {"svg", "png", "webp", "jpg", "jpeg"}

SEO_CSS = """
:root{--red:#E50914;--red2:#B20710;--red-txt:#C40812;--ink:#1C1C1E;--sub:#3A3A3C;--muted:#636366;--bg:#F4F4F4;--card:#FFFFFF;--line:#EAEAEA}
*{box-sizing:border-box}
html,body{overflow-x:clip}
body{margin:0;font-family:var(--font-system);color:var(--ink);background:var(--bg);line-height:1.55;word-break:keep-all;overflow-wrap:break-word}
a{color:var(--red)}
h1,h2,h3{text-wrap:balance;word-break:keep-all}
.w{max-width:1180px;margin:0 auto;padding:0 20px}
header.top{position:sticky;top:0;z-index:40;background:rgba(255,255,255,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid #ECECEC}
header.top .w{display:flex;align-items:center;gap:16px;padding-top:12px;padding-bottom:12px}
.logo{display:inline-flex;align-items:center;gap:7px;text-decoration:none;color:var(--ink);flex:none}
.logo .lge{display:block;flex:none;width:44px;height:44px;margin:-2px 0}
.logo span{font-family:var(--font-system);font-size:var(--t-title2);line-height:var(--t-title2-lh);font-weight:900;letter-spacing:-.04em;color:#111}
.logo span i{font-style:normal;color:var(--red)}
.logo .lko{font-size:var(--t-caption);line-height:var(--t-caption-lh);font-weight:800;color:var(--muted);letter-spacing:-.02em}
nav.menu{display:flex;align-items:center;gap:18px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none;white-space:nowrap}
nav.menu::-webkit-scrollbar{display:none}
nav.menu a{color:var(--ink);text-decoration:none;font-size:var(--t-subhead);line-height:var(--t-subhead-lh);font-weight:700;padding:4px 0;white-space:nowrap}
nav.menu a:hover{color:var(--red)}
.fx{display:inline-flex;align-items:center;gap:7px;padding:7px 14px;border-radius:999px;background:#111;color:#fff;font-size:var(--t-caption);line-height:var(--t-caption-lh);font-weight:700;flex:none;white-space:nowrap}
.fx i{width:7px;height:7px;border-radius:50%;background:var(--red);display:inline-block}
.fx strong{color:#fff;font-weight:800}
.bc{font-size:var(--t-footnote);line-height:var(--t-footnote-lh);color:var(--muted);margin:18px 0 12px}
.bc a{color:var(--sub);text-decoration:none}
.bc a:hover{text-decoration:underline}
.card{background:var(--card);border-radius:22px;padding:24px;border:1px solid #ECECEC;box-shadow:0 8px 28px -20px rgba(0,0,0,.18);margin-bottom:18px}
.dtop{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:22px;align-items:start}
.pframe{position:relative;height:360px;border-radius:16px;border:1px solid #E6E6E6;background:#F4F4F4;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;text-align:center}
.pframe img.pimg{width:100%;height:100%;object-fit:contain;display:block;padding:12px;background:transparent;mix-blend-mode:multiply}
.pframe.bg-gray{background:#EAEAEA}
.pframe.bg-gray img.pimg{padding:0;mix-blend-mode:normal}
.pframe.bg-soft{background:#F2F2F2}
.pframe.bg-soft img.pimg{padding:4px;mix-blend-mode:normal}
.pframe .pfb{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:20px;width:100%;height:100%;background:#FFFFFF;color:#111}
.pframe.hasph .pfb{display:none}
.pframe.hasph.fb-on img.pimg,.pframe.hasph.fb-on .rkcap{display:none}
.pframe.hasph.fb-on .pfb{display:flex}
.pframe .pfb img{max-width:160px;max-height:54px;object-fit:contain}
.pframe .pfb b{font-family:var(--font-system);font-size:var(--t-title1);line-height:var(--t-title1-lh);letter-spacing:.03em;color:#111}
.pframe .pfb span{font-size:var(--t-footnote);line-height:var(--t-footnote-lh);font-weight:700;color:var(--muted)}
.rkcap{position:absolute;right:10px;bottom:10px;z-index:3;display:inline-flex;align-items:center;gap:4px;padding:5px 10px;border-radius:999px;background:rgba(17,17,17,.86);color:#fff;font-size:var(--t-caption);line-height:var(--t-caption-lh);font-weight:700;text-decoration:none;border:1px solid rgba(255,255,255,.18)}
.rkcap:hover{background:var(--red);border-color:var(--red)}
.brand-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:14px 0 6px}
.brand-row img{height:24px;max-width:110px;object-fit:contain}
.pill{display:inline-flex;align-items:center;font-size:var(--t-caption);line-height:var(--t-caption-lh);font-weight:800;padding:3px 10px;border-radius:999px;background:#F4F4F4;color:#111}
h1{margin:6px 0 6px;font-size:clamp(var(--t-large),3.2vw,32px);line-height:max(var(--t-large-lh),1.1em);font-weight:900;letter-spacing:-.02em}
.meta{font-size:var(--t-subhead);line-height:var(--t-subhead-lh);color:var(--muted)}
.ban{margin:0 0 14px;padding:16px 18px;border-radius:16px;color:#fff;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.ban.win{background:#D10812}.ban.lose{background:#111}.ban.jp{background:#1F1F1F}
.ban b{font-family:var(--font-system);font-weight:700;font-size:clamp(var(--t-title1),2.6vw,26px);line-height:max(var(--t-title1-lh),1.1em);letter-spacing:-.01em}
.ban span{background:#fff;color:#111;font-weight:900;padding:5px 14px;border-radius:999px;font-size:var(--t-subhead);line-height:var(--t-subhead-lh)}
.cmp{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.box{background:#F6F6F6;border:1px solid #EAEAEA;border-radius:14px;padding:16px}
.box.jp-box{border-color:#F3B6BF}
.box .lb{font-size:var(--t-footnote);line-height:var(--t-footnote-lh);color:var(--muted);font-weight:700}
.box .vl{font-family:var(--font-system);font-weight:700;font-size:var(--t-title1);line-height:var(--t-title1-lh);margin:4px 0;letter-spacing:.01em;color:var(--ink)}
.box.jp-box .vl{color:var(--red-txt)}
.box .src{font-size:var(--t-caption);line-height:var(--t-caption-lh);color:var(--muted)}
.pchk{margin-top:12px;padding:10px 14px;border-radius:12px;background:#F6F6F6;font-size:var(--t-caption);line-height:var(--t-caption-lh);color:#595959;word-break:keep-all}
.cta-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:12px 18px;border-radius:999px;font-size:var(--t-subhead);line-height:var(--t-subhead-lh);font-weight:800;text-decoration:none}
.btn.pri{background:#D10812;color:#fff}.btn.pri:hover{background:var(--red2)}
.btn.sec{background:#1C1C1E;color:#fff}.btn.sec:hover{background:#333}
.btn.out{background:#fff;color:#111;border:1.5px solid #D8D8D8}.btn.out:hover{border-color:#111}
.list{display:grid;gap:10px;margin-top:12px}
.it{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:14px;background:#F8F8F8;text-decoration:none;color:var(--ink)}
.it:hover{background:#EFEFEF}
.it strong{display:block;font-size:var(--t-subhead);line-height:var(--t-subhead-lh)}.it small{display:block;font-size:var(--t-caption);line-height:var(--t-caption-lh);color:var(--muted);margin-top:2px}
.it em{font-style:normal;font-weight:900;color:var(--red-txt);white-space:nowrap}
.st{padding:12px 14px;border-radius:12px;background:#F8F8F8}
.st b{display:block;font-size:var(--t-subhead);line-height:var(--t-subhead-lh)}.st span{display:block;font-size:var(--t-footnote);line-height:var(--t-footnote-lh);color:var(--sub)}
.note{font-size:var(--t-footnote);line-height:var(--t-footnote-lh);color:var(--sub);margin-top:14px}
footer{margin-top:48px;background:#111;color:#D0D9E4;padding:40px 0 44px;font-size:var(--t-footnote);line-height:var(--t-footnote-lh)}
footer .big{font-family:var(--font-system);font-size:clamp(var(--t-large),6vw,54px);line-height:max(var(--t-large-lh),1.1em);letter-spacing:.04em;color:#fff;line-height:1;margin-bottom:10px}
footer .f-line{display:block;margin-top:4px}
footer .f-op{display:block;font-size:var(--t-caption);line-height:var(--t-caption-lh);color:#B8C4D4;margin-top:4px}
footer .f-op a{color:#E5E5E5;text-decoration:underline;text-underline-offset:3px}
footer .flinks{display:flex;flex-wrap:wrap;gap:12px 16px;margin-top:14px}
footer .flinks a{color:#D6E0EC;text-decoration:none;font-weight:700}
footer .flinks a:hover{color:#fff;text-decoration:underline}
@media (max-width:760px){
  header.top .w{gap:10px;padding-top:10px;padding-bottom:10px}
  .logo span{font-size:var(--t-body);line-height:var(--t-body-lh)}
  .logo .lko{display:none}
  nav.menu{display:none}
  .fx{margin-left:auto;padding:6px 10px;font-size:var(--t-caption);line-height:var(--t-caption-lh)}
  .fx .fxd{display:none}
  .dtop{grid-template-columns:1fr;gap:16px}
  .pframe{height:300px}
  .cmp{grid-template-columns:1fr}
  .cta-row .btn{width:100%}
  .card{padding:18px;border-radius:18px}
}

/* ===== 애플 iOS 디자인 기준 (2026-12-19) — 글꼴·글자 크기·강조색은 여기 한곳에서 관리 ===== */
:root{
  --font-system:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard",sans-serif;
  /* 글자 크기 / 줄 간격 */
  --t-large:34px;--t-large-lh:41px;       /* 큰 제목 */
  --t-title1:28px;--t-title1-lh:34px;     /* 제목1 */
  --t-title2:22px;--t-title2-lh:28px;     /* 제목2 */
  --t-title3:20px;--t-title3-lh:25px;     /* 제목3 */
  --t-body:17px;--t-body-lh:22px;         /* 본문 */
  --t-subhead:16px;--t-subhead-lh:22px;   /* 소제목 */
  --t-footnote:14px;--t-footnote-lh:20px; /* 작은 글씨 */
  --t-caption:14px;--t-caption-lh:20px;   /* 캡션 */
  /* 강조색 (라이트 모드) */
  --ios-blue:#0088FF;--ios-green:#34C759;
  /* 빨강은 키라키라 원래 색 유지 */
  --red:#E50914;--red2:#B20710;--red-txt:#C40812;
  /* 예전 초록 이름도 같은 색을 가리키게 연결 */
  --green:var(--ios-green);
}
@media (prefers-color-scheme:dark){
  :root{--ios-blue:#0091FF;--ios-green:#30D158}
}
html,body{font-family:var(--font-system)}
body{font-size:var(--t-body);line-height:var(--t-body-lh);word-break:keep-all;overflow-wrap:break-word}
a{color:var(--ios-blue)}
:focus-visible{outline:2px solid var(--ios-blue);outline-offset:2px}

/* ===== 애플 iOS 27 키트 — 버튼·카드 모양 (2026-12-20) ===== */
:root{--fill-gray:rgba(118,118,128,.12);--fill-gray-hover:rgba(118,118,128,.2);--card-shadow:0 1px 2px rgba(0,0,0,.04),0 10px 28px -14px rgba(0,0,0,.16)}
.btn{min-height:50px;padding:0 22px;border:0;font-weight:600;font-size:var(--t-body);line-height:var(--t-body-lh);transition:transform .15s,background-color .2s,opacity .15s;-webkit-tap-highlight-color:transparent}
.btn:active{transform:scale(.96);opacity:.82}
.btn.out{background:var(--fill-gray);color:#111;border:0}.btn.out:hover{background:var(--fill-gray-hover)}
.card{border:0;border-radius:22px;box-shadow:var(--card-shadow)}
.pframe{border:0;border-radius:14px}
.box{border:0;border-radius:16px}
.box.jp-box{box-shadow:inset 0 0 0 1px #F3B6BF}
.it,.st{border-radius:16px}
.pill{background:var(--fill-gray)}
@media (max-width:760px){.card{border-radius:18px}}
@media (prefers-reduced-motion:reduce){.btn:active{transform:none}}
/* 디자인 1222: 본 화면(template.html)과 같은 머리말·바닥글·무채색 버튼 */
body{background:#fff}
nav.menu a:hover{color:#111;text-decoration:underline;text-underline-offset:6px}
.fx{padding:0 4px;background:none;color:#636366;font-size:14px;font-weight:500}
.fx strong{color:#3A3A3C;font-weight:600}
.btn.pri,.btn.pri:hover{background:#1C1C1E}
.btn.out,.btn.out:hover{background:#F2F2F7;border-color:transparent;color:#1C1C1E}
footer{margin-top:72px;padding:32px 0 40px;background:#fff;border-top:1px solid #E5E5EA;color:#636366;font-size:14px;line-height:1.7}
footer .f-line,footer .f-op{margin-top:0;color:#636366;font-size:14px;line-height:1.7}
footer .f-line strong{margin-right:6px;color:#1C1C1E}
footer .f-op a{color:#3A3A3C}
footer .flinks{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:10px}
footer .flinks a{margin:0;color:#3A3A3C;font-size:14px;text-decoration:none}
footer .flinks a:hover{text-decoration:underline}
.nf{max-width:560px;margin:56px auto 72px;padding:20px 0;text-align:center}
.nf-code{color:#8E8E93;font-size:var(--t-large);line-height:1;font-weight:700;letter-spacing:.04em}
.nf h1{margin:12px 0 10px;font-size:var(--t-title1);line-height:var(--t-title1-lh);font-weight:700}
.nf p{margin:0 0 22px;color:#3A3A3C;font-size:var(--t-subhead);line-height:1.5;text-wrap:balance}
.nf .cta-row{justify-content:center}
""".strip()


def online_name(it: dict) -> str:
    """품절 안내에 쓰는 온라인몰 이름 ('공식몰 온라인몰'처럼 겹치지 않게)"""
    n = str(it.get("urlShop") or "일본 판매처")
    return n if n.endswith("공식몰") else f"{n} 온라인몰"


def safe_inline(raw_json: str) -> str:
    """<script> 태그 안에 안전하게 넣기 위해 </ 시퀀스를 이스케이프합니다."""
    return raw_json.replace("</", "<\\/")


def slugify(text: str) -> str:
    return re.sub(r"[^0-9a-z]+", "-", text.lower()).strip("-")


def js_round(n: float | int) -> int:
    """JavaScript Math.round()와 정확히 동일하게 반올림합니다."""
    return int(math.floor(float(n) + 0.5))


def fmt_won(n: float | int) -> str:
    return f"{js_round(n):,}"


def fmt_date_kr(d: str) -> str:
    """화면(template.html dt)과 같은 표기: 「12월 24일」, 300일이 넘은 날짜만 앞에 연도."""
    parts = str(d or "").split("-")
    if len(parts) == 3 and parts[1].isdigit() and parts[2].isdigit():
        old = (date.today() - date.fromisoformat(str(d))).days > 300
        return (f"{parts[0]}년 " if old else "") + f"{int(parts[1])}월\u00a0{int(parts[2])}일"
    return str(d or "")


def shopify_sized(url: str, width: int = 900) -> str:
    s = str(url or "")
    if width and re.search(r"cdn\.shopify\.com|/cdn/shop/", s, re.I) and "width=" not in s:
        return s + ("&" if "?" in s else "?") + f"width={width}"
    return s


def clean_fx_source(src: str) -> str:
    cleaned = re.sub(r"\s*\([^)]*기준\)\s*", "", str(src or "")).strip()
    return cleaned or "고시 매매기준율"


def data_date_span(pj: dict | None, fallback: str = "") -> str:
    pj_obj = pj or {}
    min_d = str(pj_obj.get("checkedFrom") or pj_obj.get("updatedAt") or fallback)
    max_d = str(pj_obj.get("updatedAt") or fallback)
    for it in pj_obj.get("items") or []:
        for k in ("priceCheckedAt", "checkedAt", "jpCheckedAt"):
            v = it.get(k)
            if v and (not max_d or str(v) > max_d):
                max_d = str(v)
    if min_d and max_d and min_d != max_d:
        return f"{fmt_date_kr(min_d)} ~ {fmt_date_kr(max_d)}"
    return fmt_date_kr(max_d or min_d)


def esc(s: object) -> str:
    return html.escape("" if s is None else str(s), quote=True)


def load_legal() -> dict[str, str]:
    legal_json = DATA_DIR / "legal.json"
    if legal_json.is_file():
        return json.loads(legal_json.read_text(encoding="utf-8"))
    raise FileNotFoundError(f"법적 고지 파일이 없습니다: {legal_json}")


def load_posts(n_items: int) -> list[dict]:
    """읽을거리(/read/<slug>/). 주소와 상품 번호가 맞는지 확인한다."""
    posts = json.loads((DATA_DIR / "posts.json").read_text(encoding="utf-8"))["posts"]
    for p in posts:
        if not re.fullmatch(r"[a-z0-9-]+", p["slug"]) or any(i >= n_items for i in p["items"]):
            raise SystemExit(f"[build.py] data/posts.json 을 확인해 주세요: {p['slug']}")
    return posts


def write_posts(posts: list[dict], pj: dict, spa_ctx: dict[str, str]) -> list[tuple[str, str, str]]:
    """글마다 검색봇이 읽을 수 있는 정적 본문을 넣은 페이지를 만든다."""
    target = SITE_DIR / "read"
    if target.exists():
        shutil.rmtree(target)
    ko = {b["key"]: b.get("ko") or b["key"] for b in pj["brands"]}
    urls = []
    for p in posts:
        url = f"{SITE_URL}/read/{p['slug']}/"
        links = "".join(
            f'<li><a href="/p/{i}/">{esc(ko[pj["items"][i]["brand"]])} {esc(title_of(pj["items"][i]))}</a></li>' for i in p["items"]
        )
        body = (
            f'<div class="wrap rdpg"><article><header class="rd-h"><h1>{esc(p["title"])}</h1></header>'
            f'<div class="rd-b">{p["body"].replace("{{items}}", f"<ul>{links}</ul>")}</div></article></div>'
        )
        ld = [{
            "@context": "https://schema.org", "@type": "Article", "headline": p["title"], "description": p["desc"],
            "datePublished": p["date"], "mainEntityOfPage": url, "image": f"{SITE_URL}/og.png",
            "author": {"@type": "Organization", "name": "키라키라"}, "publisher": {"@type": "Organization", "name": "키라키라"},
        }]
        out = target / p["slug"]
        out.mkdir(parents=True, exist_ok=True)
        (out / "index.html").write_text(item_spa_shell(f"{p['title']} — 키라키라", p["desc"], url, ld, body, spa_ctx), encoding="utf-8")
        urls.append((url, p["date"], "0.8"))
    return urls


def collect_logos() -> dict[str, str]:
    logo_dir = SITE_DIR / "img" / "logo"
    logos: dict[str, str] = {}
    if logo_dir.is_dir():
        for f in sorted(logo_dir.iterdir()):
            if not f.is_file():
                continue
            ext = f.suffix.lstrip(".").lower()
            stem = f.stem
            if ext in IMG_EXTS and stem:
                key = slugify(stem)
                logos[key] = f"img/logo/{f.name}"
    return logos


def collect_catimg() -> dict[str, str]:
    cat_dir = SITE_DIR / "img" / "cat"
    catimg: dict[str, str] = {}
    if cat_dir.is_dir():
        for f in sorted(cat_dir.iterdir()):
            if not f.is_file():
                continue
            ext = f.suffix.lstrip(".").lower()
            stem = f.stem
            if ext in {"jpg", "jpeg", "webp", "png"} and stem:
                # 그림은 브라우저가 1년 기억하므로, 고치면 주소가 바뀌게 한다
                catimg[stem] = f"img/cat/{f.name}?v={hashlib.sha256(f.read_bytes()).hexdigest()[:8]}"
    return catimg


def extract_ga_id(tpl: str) -> str:
    m = re.search(r"var\s+GA_ID\s*=\s*'([^']*)'", tpl)
    return m.group(1).strip() if m else ""


def ga_snippet(ga_id: str) -> str:
    if not ga_id:
        return ""
    gid = esc(ga_id)
    return (
        f'<script async src="https://www.googletagmanager.com/gtag/js?id={gid}"></script>'
        f"<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}"
        f"gtag('js',new Date());gtag('config','{gid}');</script>"
    )


def seo_shell(
    title: str,
    desc: str,
    canonical: str,
    ld_json: list[dict],
    body_html: str,
    ga_id: str,
    fx: dict | None = None,
    pj: dict | None = None,
) -> str:
    ld_str = safe_inline(json.dumps(ld_json, ensure_ascii=False))
    fx_obj = fx or {}
    pj_obj = pj or {}
    rate = float(fx_obj.get("rate") or 833.07)
    fx_date = str(fx_obj.get("date") or "2026-12-16")
    fx_src = clean_fx_source(fx_obj.get("source") or "고시 매매기준율")
    rate_str = f"{rate:,.2f}".rstrip("0").rstrip(".")
    chk_span = data_date_span(pj_obj, "")
    foot_meta = (
        f"가격 확인 {esc(chk_span)} · 환율 기준 {esc(fmt_date_kr(fx_date))} · {esc(fx_src)}"
        if chk_span
        else f"환율 기준 {esc(fmt_date_kr(fx_date))} · {esc(fx_src)}"
    )
    return (
        "<!DOCTYPE html>\n"
        '<html lang="ko">\n'
        "<head>\n"
        '<meta charset="utf-8">\n'
        f"{MOVE_SCRIPT}\n"
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        f'<meta name="description" content="{esc(desc)}">\n'
        f'<meta name="google-site-verification" content="{GOOGLE_VERIFY}" />\n'
        '<meta name="theme-color" content="#111111">\n'
        '<link rel="manifest" href="/manifest.json">\n'
        '<link rel="apple-touch-icon" href="/icon-192.png?v=3">\n'
        '<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png?v=1">\n'
        '<meta property="og:type" content="website">\n'
        '<meta property="og:site_name" content="키라키라">\n'
        f'<meta property="og:title" content="{esc(title)}">\n'
        f'<meta property="og:description" content="{esc(desc)}">\n'
        f'<meta property="og:url" content="{esc(canonical)}">\n'
        f'<meta property="og:image" content="{SITE_URL}/og.png?v=4">\n'
        '<meta property="og:image:width" content="1200">\n'
        '<meta property="og:image:height" content="630">\n'
        '<meta name="twitter:card" content="summary_large_image">\n'
        f'<meta name="twitter:title" content="{esc(title)}">\n'
        f'<meta name="twitter:description" content="{esc(desc)}">\n'
        f'<meta name="twitter:image" content="{SITE_URL}/og.png?v=4">\n'
        f'<link rel="canonical" href="{esc(canonical)}">\n'
        f"<title>{esc(title)}</title>\n"
        f'<script type="application/ld+json">{ld_str}</script>\n'
        f"{ga_snippet(ga_id)}\n"
        f"<style>{SEO_CSS}</style>\n"
        "</head>\n"
        "<body>\n"
        '<header class="top"><div class="w">'
        '<a class="logo" href="/" aria-label="키라키라 KIRAKIRA 홈"><img class="lge" src="/img/brand/emblem.svg?v=1" width="52" height="52" alt=""></a>'
        '<nav class="menu" aria-label="주요 메뉴"><a href="/#/ranking">순위</a><a href="/#/jponly">일본에서만</a><a href="/#/stores">매장 지도</a><a href="/#/brands">브랜드</a><a href="/#/trip">내 여행</a></nav>'
        f'<div class="fx"><span>100엔 = <strong>{rate_str}원</strong><span class="fxd"> · {esc(fmt_date_kr(fx_date))} 기준</span></span></div>'
        "</div></header>\n"
        f'<main class="w">{body_html}</main>\n'
        '<footer><div class="w">'
        '<span class="f-line"><strong>키라키라 KIRAKIRA</strong> 일본 여행 쇼핑 가격 비교</span>'
        f'<span class="f-line">{foot_meta}</span>'
        '<span class="f-op">가격은 확인일 기준이며 매장 사정에 따라 달라질 수 있어요.</span>'
        '<span class="f-op">운영자·개인정보 보호책임자 이찬민 · 문의와 이미지 삭제 요청 <a href="mailto:icamin343@gmail.com">icamin343@gmail.com</a></span>'
        '<div class="flinks"><a href="/#/report">상품·가격 제보</a><a href="/#/privacy">개인정보처리방침</a><a href="/#/terms">이용약관</a></div>'
        "</div></footer>\n"
        "</body>\n"
        "</html>\n"
    )


def check_dates(it: dict, cv: dict, updated: str) -> tuple[str, str]:
    """화면(template.html priceCheckMeta)과 같은 기준의 (한국가 확인일, 일본가 확인일)."""
    kr_chk = str(it.get("priceCheckedAt") or it.get("checkedAt") or updated)
    jp_chk = str(it.get("jpCheckedAt") or it.get("priceCheckedAt") or kr_chk)
    km_d = str((it.get("km") or {}).get("d") or "")
    if it.get("kr") and km_d and (cv["km_low"] or it.get("ksrc") == "KR"):
        kr_chk = km_d  # 보여 주는 한국가가 KREAM이면 KREAM을 확인한 날
    if cv["od_low"] and it["od"].get("d"):
        kr_chk = str(it["od"]["d"])  # 보여 주는 한국가가 공식몰 직배송이면 그 값을 확인한 날
    if cv["sale_low"] and it.get("krSaleAt"):
        kr_chk = str(it["krSaleAt"])  # 보여 주는 한국가가 할인가면 할인가를 확인한 날
    if not it.get("kr"):
        kr_chk = jp_chk  # 한국가가 없으면 한국가 확인일을 따로 보여 주지 않는다
    return kr_chk, jp_chk


def is_fair(it: dict, cv: dict, today: str, updated: str) -> bool:
    """화면(template.html fairCmp)과 같은 기준: 브랜드 평균에는 일본 판매 페이지가 있고
    한국 가격을 최근(30일, 할인가는 7일)에 확인한 상품만 넣는다."""
    if not cv["both"] or it.get("jpGone") is True:
        return False
    seen, _ = check_dates(it, cv, updated)
    on_sale = bool(cv["sale_low"] and it.get("krSaleAt"))
    try:
        days = (date.fromisoformat(today) - date.fromisoformat(seen)).days
    except ValueError:
        return True
    return not (days >= 30 or (on_sale and days > 7))


def title_of(it: dict) -> str:
    """화면과 검색 결과에 크게 보여 줄 이름. 한글 이름(name_ko)이 있으면 그것, 없으면 매장 이름(name)."""
    return str(it.get("name_ko") or it["name"])


def code_of(it: dict) -> str:
    """보여 줄 품번. 'CC-상품-이름' 꼴은 상품 이름으로 만든 값이라 비운다 (template.html codeOf 와 같은 규칙)."""
    code = str(it.get("code") or "").strip()
    return "" if code.startswith("CC-") else code


def compare_vals(it: dict, rate: float, usd: float | None) -> dict:
    """화면(template.html buildAll)과 같은 기준: 한국은 판매가(할인 중이면 할인가)와 공식몰 직배송가(od, 배송비 포함), KREAM 최저가 중 낮은 값,
    일본은 환급가 + (한 상품만으로 $800 초과 시) 자진신고 예상 세금."""
    yen = it.get("yen")
    kr = it.get("kr")
    jp = yen * rate / 100 / 1.1 if yen else None
    km = (it.get("km") or {}).get("p")
    sale = it.get("krSale")
    kr_now = sale if (kr and sale and sale < kr) else kr
    od = it.get("od") or {}
    od_p = od["p"] + (od.get("s") or 0) if kr and od.get("p") and not od.get("so") else 0
    km_low = bool(kr and km and km < kr_now and not (od_p and od_p <= km))
    od_low = bool(od_p and not km_low and od_p < kr_now)
    krb = (km if km_low else od_p if od_low else kr_now) if kr else None
    sale_low = bool(kr and not km_low and not od_low and kr_now < kr)
    duty = 0.0
    if jp and usd and 800 <= usd <= 2500:
        lim = 800 * usd
        if jp > lim:
            v = jp
            if it.get("cat") in ("시계", "가방") and v >= 2000000:
                d = v * 0.08
                sp = (v - 2000000) * 0.2
                edu = sp * 0.3
                vat = (v + d + sp + edu) * 0.1
                er = (d + sp + edu + vat) / v
            else:
                er = 0.20
            t = (v - lim) * er
            duty = t - min(t * 0.3, 200000)
    jpc = (jp + duty) if jp else None
    both = bool(jp and kr)
    save = (krb - jpc) if both else None
    pct = (save / krb * 100) if both else None
    return {"jp": jp, "krb": krb, "km_low": km_low, "od_low": od_low, "sale_low": sale_low, "duty": duty, "jpc": jpc, "both": both, "save": save, "pct": pct}


def kr_color(it: dict) -> str:
    """한국 매장에서 가격을 확인한 색상 (상품명 끝 괄호). SPA의 krColor와 같은 규칙."""
    if not it.get("krUrl"):
        return ""
    t = re.sub(r"\s+-\s+[^|()]*\|.*$", "", str(it.get("krTitle") or ""))
    m = re.search(r"\(([^()]*)\)\s*$", t)
    return m.group(1) if m else ""


def about_won(n: float) -> str:
    """공유 그림에 쓰는 어림값. 환율이 조금 움직여도 그림과 화면이 크게 어긋나지 않게 10만 원부터는 만 원 단위로 적는다."""
    n = js_round(n)
    if n >= 100000:
        return f"약 {js_round(n / 10000):,}만 원"
    return f"약 {js_round(n / 1000) * 1000:,}원"


def share_card(it: dict, cv: dict, bko: str, today: str, updated: str) -> dict:
    """공유 그림(scripts/share_cards.py)에 들어갈 글. 싸다는 판정은 화면(template.html priceSide)과 같은 기준."""
    card = {"brand": bko, "name": title_of(it), "lead": "한국가와 일본가", "big": "바로 비교하기", "rows": [], "note": ""}
    if not cv["jp"] or it.get("jpGone") is True:
        return card
    small = it["yen"] < 5500  # 이 상품만으로는 면세 조건이 안 된다
    sub_txt = "합산 면세 시" if small else "면세 환급 후 + 관세" if cv["duty"] else "면세 환급 후"
    card["note"] = sub_txt + (" · 온라인 품절" if it.get("jpSoldOut") is True else "")
    if not cv["both"]:
        card.update(lead="일본에서 사면", big=about_won(cv["jpc"]), rows=[["일본 매장가", f"¥{it['yen']:,}"]])
        return card
    if not is_fair(it, cv, today, updated):
        card["note"] = ""
        return card  # 오래된 한국가로 절약액을 알리지 않는다
    card["rows"] = [["한국", f"{fmt_won(cv['krb'])}원"], ["일본", about_won(cv["jpc"])]]
    gap = abs(cv["save"])
    if gap < 5000 or gap * 100 < cv["krb"] * 3:
        card.update(lead="한국과 일본", big="가격이 비슷해요")
    elif cv["save"] > 0:
        card.update(lead="함께 사서 면세받으면" if small else "일본에서 사면", big=f"{about_won(gap)} 절약")
    else:
        card.update(lead="한국에서 사면", big=f"{about_won(gap)} 절약")
    return card


def item_spa_shell(
    title: str,
    desc: str,
    canonical: str,
    ld_json: list[dict],
    body_html: str,
    spa_ctx: dict[str, str],
    og_image: str = "og.png?v=4",
    noindex: bool = False,
) -> str:
    """/p/{id}/ 상품 상세 페이지: 검색봇용 정적 메타·JSON-LD·본문과 메인 SPA 껍데기(style/app/data)를 하나로 통합합니다."""
    ld_str = safe_inline(json.dumps(ld_json, ensure_ascii=False))
    return (
        "<!DOCTYPE html>\n"
        '<html lang="ko">\n'
        "<head>\n"
        '<meta charset="utf-8">\n'
        f"{MOVE_SCRIPT}\n"
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
        f'<meta name="description" content="{esc(desc)}">\n'
        '<meta name="theme-color" content="#111111">\n'
        '<link rel="manifest" href="/manifest.json">\n'
        '<link rel="apple-touch-icon" href="/icon-192.png?v=3">\n'
        '<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png?v=1">\n'
        + ('<meta name="robots" content="noindex">\n' if noindex else "")
        + f'{spa_ctx["preloads"]}\n'
        f'{spa_ctx["verify_meta"]}\n'
        '<meta property="og:type" content="website">\n'
        '<meta property="og:site_name" content="키라키라">\n'
        f'<meta property="og:title" content="{esc(title)}">\n'
        f'<meta property="og:description" content="{esc(desc)}">\n'
        f'<meta property="og:url" content="{esc(canonical)}">\n'
        f'<meta property="og:image" content="{SITE_URL}/{og_image}">\n'
        '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">\n'
        '<meta name="twitter:card" content="summary_large_image">\n'
        f'<meta name="twitter:title" content="{esc(title)}">\n'
        f'<meta name="twitter:description" content="{esc(desc)}">\n'
        f'<meta name="twitter:image" content="{SITE_URL}/{og_image}">\n'
        f'<link rel="canonical" href="{esc(canonical)}">\n'
        f"<title>{esc(title)}</title>\n"
        f'<script type="application/ld+json">{ld_str}</script>\n'
        f'<link rel="stylesheet" href="{spa_ctx["css_url"]}">\n'
        "</head>\n"
        "<body>\n"
        f'{spa_ctx["body_before_app"]}'
        f'<main id="app">{body_html}</main>'
        f'{spa_ctx["body_after_app"]}'
        "</body>\n"
        "</html>\n"
    )


def brand_spa_shell(
    title: str,
    desc: str,
    canonical: str,
    ld_json: list[dict],
    body_html: str,
    spa_ctx: dict[str, str],
) -> str:
    """/b/{slug}/ 브랜드 페이지: 검색봇용 정적 메타·JSON-LD·본문과 메인 SPA 껍데기를 하나로 통합합니다."""
    return item_spa_shell(title, desc, canonical, ld_json, body_html, spa_ctx)


def brand_links_html(pj: dict, skip: str = "") -> str:
    """검색봇이 브랜드 페이지를 찾을 수 있게 하는 정적 링크 목록."""
    return " · ".join(
        f'<a href="/b/{slugify(b["key"])}/">{esc(b.get("ko") or b["key"])}</a>'
        for b in pj.get("brands", [])
        if b["key"] != skip
    )


def home_static_html(pj: dict) -> str:
    """홈 화면이 그려지기 전의 기본 본문. app.js 가 실행되면 실제 홈으로 바뀐다."""
    return (
        '<div class="wrap" style="padding-top:32px;padding-bottom:48px">'
        '<h1 style="margin:0 0 10px;font-size:28px;line-height:1.3">일본에서 사면 얼마나 아낄까?</h1>'
        f'<p style="margin:0 0 20px;color:#595959">일본 편집샵 브랜드 {len(pj.get("brands", []))}곳, '
        f'상품 {len(pj.get("items", []))}개의 한국가와 일본가(면세 환급 후)를 비교해요.</p>'
        '<h2 style="margin:0 0 8px;font-size:18px">브랜드별 일본 가격</h2>'
        f'<p style="margin:0;color:#595959;line-height:2">{brand_links_html(pj)}</p></div>'
    )


def generate_seo_pages(
    pj: dict,
    sj: dict,
    fx: dict,
    logos: dict[str, str],
    ga_id: str,
    spa_ctx: dict[str, str] | None = None,
) -> list[tuple[str, str, str]]:
    """536개 상품(/p/{id}/) + 49개 브랜드(/b/{slug}/) 정적 SEO 페이지를 생성하고 sitemap 항목을 반환합니다."""
    rate = float(fx.get("rate") or 833.0)
    try:
        usd = float(fx.get("usd")) if fx.get("usd") else None
    except (TypeError, ValueError):
        usd = None
    fx_date = str(fx.get("date") or pj.get("updatedAt") or "2026-12-16")
    updated = str(pj.get("updatedAt") or "")
    brands_map = {b["key"]: b for b in pj.get("brands", [])}
    stores_dict = sj.get("stores") or {}
    alias_dict = sj.get("alias") or {}

    def brand_stores(bkey: str) -> list[dict]:
        rk = alias_dict.get(bkey, bkey)
        return stores_dict.get(rk, [])

    # 기존 p/, b/ 정리 후 재생성
    for sub in ("p", "b"):
        target = SITE_DIR / sub
        if target.exists():
            shutil.rmtree(target)
        target.mkdir(parents=True, exist_ok=True)

    sitemap_urls: list[tuple[str, str, str]] = [(f"{SITE_URL}/", fx_date, "1.0")]

    items = pj.get("items", [])
    by_brand: dict[str, list[tuple[int, dict]]] = {}
    for idx, item in enumerate(items):
        by_brand.setdefault(item["brand"], []).append((idx, item))

    # 1) 49개 브랜드 페이지 (/b/{slug}/)
    for b in pj.get("brands", []):
        bkey = b["key"]
        bko = b.get("ko") or bkey
        bslug = slugify(bkey)
        burl = f"{SITE_URL}/b/{bslug}/"
        b_items = by_brand.get(bkey, [])
        both_list = []
        valid_pcts = []
        kr_max = jp_max = ""  # 한국가·일본가마다 가장 최근 확인일
        for idx, it in b_items:
            yen = it.get("yen")
            kr = it.get("kr")
            cv = compare_vals(it, rate, usd)
            jp = cv["jp"]
            pct = cv["pct"]
            both_list.append((idx, it, jp, pct))
            if is_fair(it, cv, max(fx_date, updated), updated):
                valid_pcts.append(pct)
            kr_d, jp_d = check_dates(it, cv, updated)
            if kr:
                kr_max = max(kr_max, kr_d)
            if yen:
                jp_max = max(jp_max, jp_d)
        both_list.sort(key=lambda x: (x[3] is None, -(x[3] or -999)))

        has_cmp = any(x[3] is not None for x in both_list)
        avg_pct = js_round(sum(valid_pcts) / len(valid_pcts)) if valid_pcts else None
        logo_path = logos.get(bslug)
        b_stores = brand_stores(bkey)

        is_jp_only_brand = b.get("official") == "jp"
        is_jp_guide_brand = (not has_cmp) and (not is_jp_only_brand)
        title = (
            f"{bko} ({bkey}) 일본 면세가 비교 · 평균 {avg_pct}% 절약 — 키라키라"
            if avg_pct is not None and avg_pct > 0
            else f"{bko} ({bkey}) 일본 면세 환급가 및 매장 안내 — 키라키라"
        )
        desc = (
            f"{bko}({bkey}) 상품 {len(b_items)}개의 일본 면세 환급가와 일본 매장 {len(b_stores)}곳 위치 안내. 국내 판매가 확인 전으로 일본가만 먼저 안내합니다."
            if is_jp_guide_brand
            else (
                f"{bko}({bkey}) 상품 {len(b_items)}개의 한국 판매가와 일본 면세 환급가 비교. "
                + (f"평균 {avg_pct}% 절약. " if avg_pct is not None and avg_pct > 0 else "")
                + f"일본 매장 {len(b_stores)}곳 위치와 영업시간 안내."
            )
        )

        rows_html = []
        for idx, it, jp, pct in both_list:
            sub_txt = (
                f"한국 {fmt_won(compare_vals(it, rate, usd)['krb'])}원 → 일본 {fmt_won(jp)}원"
                if (jp and it.get("kr"))
                else (f"일본 {fmt_won(jp)}원" if jp else f"한국 {fmt_won(it.get('kr', 0))}원")
            )
            badge = (
                f"<em>{js_round(pct)}% 절약</em>"
                if (pct is not None and pct > 0)
                else (f'<em style="color:#111">한국이 {abs(js_round(pct))}% 저렴</em>' if pct is not None else '<em style="color:#595959">일본가 확인</em>')
            )
            if it.get("jpGone") is True:
                sub_txt += " · 일본 판매 페이지 없음"
            elif it.get("jpSoldOut") is True:
                sub_txt += " · 일본 온라인 품절"
            rows_html.append(
                f'<a class="it" href="/p/{idx}/"><div><strong>{esc(title_of(it))}</strong>'
                f'<small>{"품번 " + esc(code_of(it)) + " · " if code_of(it) else ""}{esc(sub_txt)}</small></div>{badge}</a>'
            )

        stores_html = ""
        if b_stores:
            st_cards = "".join(
                f'<div class="st"><b>[{esc(st.get("city", ""))}] {esc(st.get("name", ""))}</b>'
                f'<span>{esc(st.get("area", ""))} · {esc(st.get("hours", ""))}</span>'
                f'<span>{esc(st.get("address", ""))}</span></div>'
                for st in b_stores
            )
            stores_html = f'<section class="card"><h2 style="margin:0 0 10px">일본 매장 ({len(b_stores)}곳)</h2><div class="list">{st_cards}</div></section>'

        if kr_max and jp_max and kr_max != jp_max:
            b_chk_meta = f" · 가격 확인 한국가 {esc(fmt_date_kr(kr_max))} · 일본가 {esc(fmt_date_kr(jp_max))}"
        else:
            b_chk_meta = f" · 가격 확인 {esc(fmt_date_kr(kr_max or jp_max))}" if (kr_max or jp_max) else ""
        b_h1 = (
            f"{esc(bko)} ({esc(bkey)}) 일본 면세가 · 매장 안내"
            if is_jp_guide_brand
            else f"{esc(bko)} ({esc(bkey)}) 일본 가격 비교"
        )
        b_ban = (
            f'<div class="ban win"><b>일본 면세 환급 시 평균 {avg_pct}% 절약</b><span>{len(valid_pcts)}개 비교</span></div>'
            if avg_pct is not None and avg_pct > 0
            else (
                '<div class="ban jp"><b>일본가와 매장만 먼저 안내해요</b><span>한국가 확인 중</span></div>'
                if is_jp_guide_brand
                else (
                    '<div class="ban jp"><b>국내 판매처가 없는 일본 전용 브랜드예요</b><span>일본에서만</span></div>'
                    if is_jp_only_brand
                    else ""
                )
            )
        )
        b_cta = "일본가 상세 · 매장 지도 보기 →" if (is_jp_guide_brand or is_jp_only_brand) else "실구매가 비교 · 필터로 보기 →"
        body = (
            f'<div class="bc"><a href="/">홈</a> › <a href="/#/brands">브랜드</a> › {esc(bko)}</div>'
            '<section class="card">'
            + (f'<div class="brand-row"><img src="/{esc(logo_path)}" alt="{esc(bkey)} 로고"></div>' if logo_path else "")
            + f"<h1>{b_h1}</h1>"
            f'<div class="meta">등록 상품 {len(b_items)}개 · 환율 기준 {esc(fmt_date_kr(fx_date))} (100엔 = {rate:,.2f}원){b_chk_meta}</div>'
            + b_ban
            + f'<div class="cta-row"><a class="btn pri" href="/#/search/{urllib.parse.quote(bko)}">{b_cta}</a>'
            f'<a class="btn sec" href="/#/stores">일본 매장 구글 지도</a></div>'
            "</section>"
            f'<section class="card"><h2 style="margin:0 0 10px">등록 상품 목록 ({len(b_items)}개)</h2><div class="list">{"".join(rows_html)}</div></section>'
            + stores_html
        )

        ld = [
            {
                "@context": "https://schema.org",
                "@type": "CollectionPage",
                "name": f"{bko} ({bkey}) 일본 가격 비교",
                "url": burl,
                "description": desc,
                "inLanguage": "ko",
            },
            {
                "@context": "https://schema.org",
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "홈", "item": f"{SITE_URL}/"},
                    {"@type": "ListItem", "position": 2, "name": bko, "item": burl},
                ],
            },
        ]

        out_dir = SITE_DIR / "b" / bslug
        out_dir.mkdir(parents=True, exist_ok=True)
        if spa_ctx:
            ssr_rows = "".join(
                f'<li><a href="/p/{idx}/">{esc(title_of(it))}</a> — {"품번 " + esc(code_of(it)) + " · " if code_of(it) else ""}'
                + (
                    f"한국 {fmt_won(compare_vals(it, rate, usd)['krb'])}원 → 일본 {fmt_won(jp)}원"
                    if (jp and it.get("kr"))
                    else (f"일본 {fmt_won(jp)}원" if jp else f"한국 {fmt_won(it.get('kr', 0))}원")
                )
                + (
                    f" ({js_round(pct)}% 절약)"
                    if (pct is not None and pct > 0)
                    else (f" (한국이 {abs(js_round(pct))}% 저렴)" if pct is not None else "")
                )
                + (" · 일본 판매 페이지 없음" if it.get("jpGone") is True else (" · 일본 온라인 품절" if it.get("jpSoldOut") is True else ""))
                + "</li>"
                for idx, it, jp, pct in both_list
            )
            ssr_stores = ""
            if b_stores:
                st_lis = "".join(
                    f'<li><strong>[{esc(st.get("city", ""))}] {esc(st.get("name", ""))}</strong> — '
                    f'{esc(st.get("area", ""))} · {esc(st.get("hours", ""))} · {esc(st.get("address", ""))}</li>'
                    for st in b_stores
                )
                ssr_stores = f'<section style="margin-top:24px"><h2 style="font-size:18px">일본 매장 ({len(b_stores)}곳)</h2><ul style="padding-left:18px;line-height:1.8">{st_lis}</ul></section>'
            ssr_sum = (
                f"일본 면세 환급 시 평균 {avg_pct}% 절약 ({len(valid_pcts)}개 비교)"
                if avg_pct is not None and avg_pct > 0
                else (
                    "일본가와 매장만 먼저 안내해요 (한국가 확인 중)"
                    if is_jp_guide_brand
                    else (
                        "국내 판매처가 없는 일본 전용 브랜드예요 (일본에서만)"
                        if is_jp_only_brand
                        else ""
                    )
                )
            )
            ssr_body = (
                '<div class="wrap" style="padding-top:24px;padding-bottom:48px">'
                f'<p style="font-size:14px;color:#595959;margin:0 0 12px"><a href="/">홈</a> › <a href="/#/brands">브랜드</a> › {esc(bko)}</p>'
                f'<article><h1 style="margin:0 0 8px;font-size:28px;line-height:1.25">{b_h1}</h1>'
                f'<p style="margin:0 0 12px;color:#595959">{esc(desc)}</p>'
                + (
                    f'<p style="margin:0 0 12px;line-height:1.7">{esc(b["intro"]["lead"])} {esc(b["intro"]["more"])}</p>'
                    if b.get("intro")
                    else ""
                )
                + (f'<p style="font-size:17px;font-weight:700;margin:12px 0">{esc(ssr_sum)}</p>' if ssr_sum else "")
                + f'<p style="font-size:14px;color:#595959">등록 상품 {len(b_items)}개 · 환율 기준 {esc(fmt_date_kr(fx_date))} (100엔 = {rate:,.2f}원){b_chk_meta}</p>'
                + f'<section style="margin-top:24px"><h2 style="font-size:18px">등록 상품 목록 ({len(b_items)}개)</h2><ul style="padding-left:18px;line-height:1.8">{ssr_rows}</ul></section>'
                + ssr_stores
                + '<section style="margin-top:24px"><h2 style="font-size:18px">다른 브랜드 일본 가격</h2>'
                + f'<p style="color:#595959;line-height:2">{brand_links_html(pj, bkey)}</p></section>'
                + "</article></div>"
            )
            b_html = brand_spa_shell(title, desc, burl, ld, ssr_body, spa_ctx)
        else:
            b_html = seo_shell(title, desc, burl, ld, body, ga_id, fx=fx, pj=pj)
        (out_dir / "index.html").write_text(b_html, encoding="utf-8")
        sitemap_urls.append((burl, fx_date, "0.8"))

    cards: list[dict] = []
    today = datetime.now(timezone(timedelta(hours=9))).date().isoformat()

    # 2) 536개 상품 페이지 (/p/{id}/)
    for idx, it in enumerate(items):
        bkey = it["brand"]
        b = brands_map.get(bkey) or {"ko": bkey, "official": "no"}
        bko = b.get("ko") or bkey
        bslug = slugify(bkey)
        purl = f"{SITE_URL}/p/{idx}/"
        yen = it.get("yen")
        kr = it.get("kr")
        cv = compare_vals(it, rate, usd)
        jp = cv["jp"]
        both = cv["both"]
        save = cv["save"]
        pct = cv["pct"]
        krb = cv["krb"]
        jpc = cv["jpc"]
        duty_note = " (관세 포함)" if cv["duty"] else ""
        code_txt = f" ({code_of(it)})" if code_of(it) else ""
        logo_path = logos.get(bslug)

        if both and save is not None and pct is not None:
            if save > 0:
                title = f"{bko} {title_of(it)} 일본 면세가 {fmt_won(jp)}원 ({js_round(pct)}% 절약) — 키라키라"
                desc = f"{bko} {title_of(it)}{code_txt} 한국가 {fmt_won(krb)}원 vs 일본 면세 환급가 {fmt_won(jp)}원(¥{yen:,} ÷ 1.1){duty_note}. 일본에서 사면 {fmt_won(save)}원({js_round(pct)}%) 절약."
                ban = f'<div class="ban win"><b>일본에서 사면 {fmt_won(save)}원 절약{duty_note}</b><span>{js_round(pct)}% 절약</span></div>'
            else:
                title = f"{bko} {title_of(it)} 한국·일본 가격 비교 — 키라키라"
                desc = f"{bko} {title_of(it)}{code_txt} 한국가 {fmt_won(krb)}원 vs 일본 면세 환급가 {fmt_won(jp)}원{duty_note}. 한국에서 사는 편이 {fmt_won(-save)}원 저렴합니다."
                ban = f'<div class="ban lose"><b>한국에서 사는 편이 {fmt_won(-save)}원 저렴해요</b><span>한국 저렴</span></div>'
        elif jp:
            title = f"{bko} {title_of(it)} 일본 면세 환급가 {fmt_won(jp)}원 — 키라키라"
            desc = f"{bko} {title_of(it)}{code_txt} 일본 정가 ¥{yen:,}, 면세 환급 후 {fmt_won(jp)}원. 국내 판매처 및 일본 매장 안내."
            ban = f'<div class="ban jp"><b>일본가 {fmt_won(jp)}원</b><span>면세 환급 후</span></div>'
        else:
            title = f"{bko} {title_of(it)} 가격 비교 — 키라키라"
            desc = f"{bko} {title_of(it)}{code_txt} 한국 판매가 {fmt_won(kr or 0)}원 및 일본 매장 정보."
            ban = '<div class="ban jp"><b>일본가 확인 중</b><span>정보 안내</span></div>'

        is_jp_only_item = (b.get("official") == "jp") and not kr
        kr_lbl = "한국가"
        kr_src = (f"KREAM 최저 구매가 · 정가 {fmt_won(kr)}원보다 쌈" if cv["km_low"] else f"일본 공식몰 한국 배송가 · 배송비 약 {fmt_won(it['od'].get('s') or 0)}원 포함 · 국내 매장보다 쌈" if cv["od_low"] else f"{kr_source(it)[0]} 할인가{' (' + fmt_date_kr(str(it['krSaleAt'])) + ' 확인)' if it.get('krSaleAt') else ''} · 정가 {fmt_won(kr)}원{' · ' + it['krSaleNote'] if it.get('krSaleNote') else ''}" if cv["sale_low"] else (it.get("ks") or "국내 판매처 기준") + (" · 지금 파는 가격과 다를 수 있어요" if kr_source(it)[1] else "")) + (f" · {kr_color(it)} 색상 기준" if kr_color(it) and not cv["km_low"] and not cv["od_low"] else "") + (" · 국내 품절" if it.get("krSoldOut") and not cv["km_low"] and not cv["od_low"] else "")
        kr_box = (
            f'<div class="box"><div class="lb">{esc(kr_lbl)}</div><div class="vl">{fmt_won(krb or 0)}원</div>'
            f'<div class="src">{esc(kr_src)}</div></div>'
            if kr
            else (
                '<div class="box"><div class="lb">한국가</div><div class="vl" style="color:#595959">판매처 없음</div>'
                '<div class="src">국내 공식 매장·편집샵에서 새 상품을 팔지 않아요</div></div>'
                if is_jp_only_item
                else '<div class="box"><div class="lb">한국가</div><div class="vl" style="color:#595959">미등록</div>'
                '<div class="src">국내 정가·판매가 확인 전으로 일본가만 먼저 안내해요</div></div>'
            )
        )
        jp_box = (
            f'<div class="box jp-box"><div class="lb">일본가 · 면세 환급 후</div><div class="vl">{fmt_won(jp)}원</div>'
            f'<div class="src">세금 포함 ¥{yen:,} ÷ 1.1 · {esc(it.get("js") or "일본 공식 출처")}'
            + (f' · $800 초과로 예상 관세 {fmt_won(cv["duty"])}원 별도 (비교에는 포함)' if cv["duty"] else "")
            + '</div></div>'
            if jp
            else '<div class="box"><div class="lb">일본가 · 면세 환급 후</div><div class="vl" style="color:#595959">확인 중</div>'
            '<div class="src">일본가를 확인하고 있어요</div></div>'
        )

        # 상품별 실제 저장된 가격 확인일 (SPA와 동일 기준 · updatedAt 없을 때 환율 날짜 대체 금지)
        kr_chk, jp_chk = check_dates(it, cv, updated)
        one_chk = kr_chk or jp_chk
        if kr_chk and jp_chk and jp_chk != kr_chk:
            chk_html = f"가격 확인일 한국가 {esc(fmt_date_kr(kr_chk))} · 일본가 {esc(fmt_date_kr(jp_chk))}"
            chk_note_prefix = f"가격 확인일 한국가 {esc(fmt_date_kr(kr_chk))} · 일본가 {esc(fmt_date_kr(jp_chk))} · "
        elif one_chk:
            chk_html = f"가격 확인일 {esc(fmt_date_kr(one_chk))}"
            chk_note_prefix = f"가격 확인일 {esc(fmt_date_kr(one_chk))} · "
        else:
            chk_html = "가격 확인일 미기록"
            chk_note_prefix = ""

        # 상품 사진 + 사진 출처 (SPA와 동일 출처·스타일)
        fb_inner = (
            f'<div class="pfb">'
            + (f'<img src="/{esc(logo_path)}" alt="{esc(bkey)} 로고">' if logo_path else f"<b>{esc(bkey)}</b>")
            + f"<span>{esc(bko)}</span></div>"
        )
        ph_url = it.get("ph")
        if ph_url:
            src_shop = str(it.get("phs") or it.get("urlShop") or "판매처")
            src_href = str(it.get("phu") or it.get("url") or "")
            bg_cls = (
                " bg-gray"
                if re.search(r"아마노자쿠|amanojak", src_shop, re.I)
                else (" bg-soft" if re.search(r"coverchord", src_shop, re.I) else "")
            )
            cap_html = (
                f'<a class="rkcap" href="{esc(src_href)}" target="_blank" rel="noopener noreferrer">사진 출처: {esc(src_shop)} ↗</a>'
                if src_href
                else f'<span class="rkcap">사진 출처: {esc(src_shop)}</span>'
            )
            photo_html = (
                f'<div class="pframe hasph{bg_cls}">'
                f'<img class="pimg" src="{esc(shopify_sized(ph_url, 900))}" alt="{esc(bko)} {esc(title_of(it))}" loading="eager" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb-on\')">'
                f"{cap_html}{fb_inner}</div>"
            )
        else:
            photo_html = f'<div class="pframe">{fb_inner}</div>'

        siblings = [x for x in by_brand.get(bkey, []) if x[0] != idx][:4]
        sib_html = ""
        if siblings:
            sib_rows = []
            for sidx, sit in siblings:
                spct = compare_vals(sit, rate, usd)["pct"]
                sib_rows.append(
                    f'<a class="it" href="/p/{sidx}/"><div><strong>{esc(title_of(sit))}</strong>'
                    f'<small>{"품번 " + esc(code_of(sit)) if code_of(sit) else esc(sit.get("cat", ""))}</small></div>'
                    + (f"<em>{js_round(spct)}% 절약</em>" if (spct and spct > 0) else '<em style="color:#595959">비교 보기</em>')
                    + "</a>"
                )
            sib_html = f'<section class="card"><h2 style="margin:0 0 10px">같은 브랜드 다른 상품</h2><div class="list">{"".join(sib_rows)}</div></section>'

        ext_btn = (
            f'<a class="btn out" href="{esc(it["url"])}" target="_blank" rel="noopener noreferrer">판매처 상품 페이지 보기 ↗</a>'
            if it.get("url") and it.get("jpGone") is not True
            else ""
        )

        body = (
            f'<div class="bc"><a href="/">홈</a> › <a href="/b/{esc(bslug)}/">{esc(bko)}</a> › {esc(title_of(it))}</div>'
            '<article class="dtop">'
            '<div class="card">'
            f"{photo_html}"
            + (f'<div class="brand-row"><img src="/{esc(logo_path)}" alt="{esc(bkey)} 로고"><span class="pill">{esc(it.get("cat",""))}</span></div>' if logo_path else f'<div class="brand-row"><span class="pill">{esc(bko)} · {esc(it.get("cat",""))}</span></div>')
            + f'<h1>{esc(title_of(it))}</h1>'
            f'<div class="meta">{esc(bko)} · {esc(bkey)}{" · 품번 " + esc(code_of(it).upper()) if code_of(it) else ""}'
            + (f' · 소재 {esc(it["mat"])}' if it.get("mat") else "")
            + "</div></div>"
            '<div class="card">'
            f"{ban}"
            f'<div class="cmp">{kr_box}{jp_box}</div>'
            f'<div class="pchk">{chk_html} · 환율 기준 {esc(fmt_date_kr(fx_date))} (100엔 = {rate:,.2f}원)</div>'
            + (f'<div class="pchk" style="word-break:keep-all"><strong>가격 안내</strong> · {esc(it["note"])}</div>' if it.get("note") else "")
            + (f'<div class="pchk" style="word-break:keep-all"><strong>한정판</strong> · {esc(it["rare"])}</div>' if it.get("rare") else "")
            + (
                '<div class="pchk" style="word-break:keep-all">'+"<strong>일본 온라인 판매 페이지가 없어졌어요.</strong> 판매가 끝났을 수 있으니 매장에 먼저 물어보세요. 가격은 페이지가 있을 때 확인한 값이에요.</div>"
                if it.get("jpGone") is True
                else f'<div class="pchk" style="word-break:keep-all"><strong>일본 온라인몰 품절:</strong> '
                f'{esc(online_name(it))}에서 {esc(fmt_date_kr(str(it.get("jpCheckedAt") or "")) or "최근")} '
                "확인했을 때 모든 사이즈가 품절이었어요. 일본 매장 재고는 다를 수 있어요.</div>"
                if it.get("jpSoldOut") is True
                else ""
            )
            + f'<div class="cta-row">'
            f'<a class="btn pri" href="/#/item/{idx}">실구매가 계산기 · KREAM 시세 · 후기 열기 →</a>'
            f'<a class="btn sec" href="/b/{esc(bslug)}/">{esc(bko)} 전체 비교</a>'
            f"{ext_btn}</div>"
            f'<p class="note">{chk_note_prefix}환율 기준 {esc(fmt_date_kr(fx_date))}. 2026년 11월 1일 리펀드 면세 제도(매장 세금 포함 결제 후 출국 세관 확인 및 소비세 환급) 기준 예상가예요. 매장에 따라 환급 수수료가 달라질 수 있어요.</p>'
            "</div></article>"
            + sib_html
        )

        product_ld: dict = {
            "@context": "https://schema.org",
            "@type": "Product",
            "name": f"{bko} {title_of(it)}",
            **({"sku": code_of(it)} if code_of(it) else {}),
            "brand": {"@type": "Brand", "name": bkey},
            "category": it.get("cat") or "의류",
            "url": purl,
            "description": desc,
        }
        if jp:
            product_ld["offers"] = {
                "@type": "Offer",
                "priceCurrency": "KRW",
                "price": str(js_round(jp)),
                "availability": "https://schema.org/" + ("OutOfStock" if it.get("jpSoldOut") is True or it.get("jpGone") is True else "InStock"),
                "url": purl,
            }
        ld = [
            product_ld,
            {
                "@context": "https://schema.org",
                "@type": "BreadcrumbList",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "홈", "item": f"{SITE_URL}/"},
                    {"@type": "ListItem", "position": 2, "name": bko, "item": f"{SITE_URL}/b/{bslug}/"},
                    {"@type": "ListItem", "position": 3, "name": title_of(it), "item": purl},
                ],
            },
        ]

        if spa_ctx:
            # 검색봇·JS 미실행 환경용 시맨틱 정적 요약 (브라우저에서는 즉시 동일 주소 /p/{idx}/에서 전체 인터랙티브 상세로 교체됨)
            sib_links = "".join(
                f'<li><a href="/p/{sidx}/">{esc(title_of(sit))}{" (" + esc(code_of(sit).upper()) + ")" if code_of(sit) else ""}</a></li>'
                for sidx, sit in siblings
            )
            kr_txt = (
                f"{esc(kr_lbl)} {fmt_won(krb or 0)}원 ({esc(kr_src)})"
                if kr
                else ("한국가: 국내 판매처 없음" if is_jp_only_item else "한국가: 국내 판매가 확인 중 (일본가만 먼저 안내)")
            )
            jp_txt = (
                f"일본가 {fmt_won(jp)}원 (면세 환급 후 · 세금 포함 ¥{yen:,} ÷ 1.1)"
                + (f" · 예상 관세 {fmt_won(cv['duty'])}원" if cv["duty"] else "")
                if jp
                else "일본가 확인 중"
            )
            sum_txt = (
                f"일본에서 사면 {fmt_won(save)}원({js_round(pct)}%) 절약{duty_note}"
                if (both and save is not None and pct is not None and save > 0)
                else (
                    f"한국에서 사는 편이 {fmt_won(-save)}원 저렴해요"
                    if (both and save is not None)
                    else (f"일본가 {fmt_won(jp)}원 (면세 환급 후)" if jp else "일본가 확인 중")
                )
            )
            ssr_img = (
                f'<img src="{esc(shopify_sized(ph_url, 900))}" alt="{esc(bko)} {esc(title_of(it))}" loading="eager" decoding="async" referrerpolicy="no-referrer" style="max-width:360px;width:100%;height:auto;border-radius:16px;background:#F4F4F4;object-fit:contain;margin:12px 0">'
                if ph_url
                else ""
            )
            ssr_body = (
                '<div class="wrap" style="padding-top:24px;padding-bottom:48px">'
                f'<p style="font-size:14px;color:#595959;margin:0 0 12px"><a href="/">홈</a> › <a href="/b/{esc(bslug)}/">{esc(bko)}</a> › {esc(title_of(it))}</p>'
                f'<article><h1 style="margin:0 0 8px;font-size:28px;line-height:1.25">{esc(bko)} {esc(title_of(it))}</h1>'
                f'<p style="margin:0 0 12px;color:#595959">{esc(bko)} · {esc(bkey)}{" · " + esc(it["name"]) if it.get("name_ko") else ""}{" · 품번 " + esc(code_of(it).upper()) if code_of(it) else ""}</p>'
                f"{ssr_img}"
                f'<p style="font-size:18px;font-weight:700;margin:12px 0">{esc(sum_txt)}</p>'
                f'<ul style="padding-left:18px;line-height:1.8"><li>{kr_txt}</li><li>{jp_txt}</li></ul>'
                f'<p style="font-size:14px;color:#595959">{chk_html} · 환율 기준 {esc(fmt_date_kr(fx_date))} (100엔 = {rate:,.2f}원)</p>'
                + (
                    '<p style="font-size:14px;color:#B20710">'+"<strong>일본 온라인 판매 페이지가 없어졌어요.</strong> 판매가 끝났을 수 있으니 매장에 먼저 물어보세요. 가격은 페이지가 있을 때 확인한 값이에요.</p>"
                    if it.get("jpGone") is True
                    else f'<p style="font-size:14px;color:#B20710"><strong>온라인 품절이어도 매장에는 있을 수 있어요</strong> — 상품 상세의 일본어 재고 문의 문구로 확인하세요 ({esc(online_name(it))} 최근 확인 기준 품절).</p>'
                    if it.get("jpSoldOut") is True
                    else ""
                )
                + (f'<section style="margin-top:24px"><h2 style="font-size:18px">같은 브랜드 다른 상품</h2><ul>{sib_links}</ul></section>' if sib_links else "")
                + "</article></div>"
            )
            card = share_card(it, cv, bko, today, updated)
            cards.append(card)
            ver = hashlib.sha256((CARD_DESIGN + json.dumps(card, ensure_ascii=False)).encode()).hexdigest()[:8]
            page_html = item_spa_shell(title, desc, purl, ld, ssr_body, spa_ctx, og_image=f"og/p/{idx}.png?v={ver}")
        else:
            page_html = seo_shell(title, desc, purl, ld, body, ga_id, fx=fx, pj=pj)

        out_dir = SITE_DIR / "p" / str(idx)
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / "index.html").write_text(page_html, encoding="utf-8")
        sitemap_urls.append((purl, fx_date, "0.7"))
    if cards:
        (SITE_DIR / "og-cards.json").write_text("[\n" + ",\n".join(json.dumps(c, ensure_ascii=False) for c in cards) + "\n]\n", encoding="utf-8")

    return sitemap_urls


def write_hashed(assets_dir: Path, prefix: str, ext: str, content: str) -> str:
    data = content.encode("utf-8")
    h = hashlib.sha256(data).hexdigest()[:8]
    fname = f"{prefix}.{h}.{ext}"
    (assets_dir / fname).write_bytes(data)
    return f"/assets/{fname}"


# 처음 온 사람에게만 한 번. 다시 온 사람(jp_intro·jp_hi 기록), 움직임을 줄인 기기, 검색 로봇, 다른 화면 주소는 건너뛴다.
# 주소 끝에 ?intro=1 을 붙이면 언제든 다시 볼 수 있다. 파일이 늦거나 없으면 어두운 덮개가 저절로 걷힌다.
def kr_source(it):
    """한국가 출처의 짧은 이름과 지난 판매가(발매가)인지. template.html krSource 와 같은 규칙"""
    ks = str(it.get("ks") or "")
    for key, name in (("슬로우스테디", "슬로우스테디"), ("아이엠샵", "아이엠샵"), ("스컬프", "스컬프"), ("편집샵", "편집샵")):
        if key in ks:
            return name, False
    if "KREAM" in ks:
        if "발매가" in ks:
            return "KREAM 발매가", True
        return ("KREAM 스토어" if "스토어" in ks or "브랜드샵" in ks else "KREAM"), False
    if "코오롱몰" in ks:
        return "코오롱몰", False
    return ("공식몰" if "공식" in ks else "국내 판매처"), False


INTRO_HEAD = """<script>(function(){var q=/[?&]intro=1/.test(location.search),L;if(!/^\\/(index\\.html)?$/.test(location.pathname)||!/^(#\\/?)?$/.test(location.hash))return;if(!q){try{L=localStorage;if(L.getItem('jp_intro')||L.getItem('jp_hi'))return}catch(e){return}if(!window.matchMedia||matchMedia('(prefers-reduced-motion: reduce)').matches||/bot|crawl|spider|slurp|yeti|lighthouse|preview/i.test(navigator.userAgent))return}
var d=document.documentElement,A=window.__jpIntro={on:1};function off(){if(A.go)return;A.done=true;d.classList.remove('intro-on');window.dispatchEvent(new Event('jp-intro-end'))}d.classList.add('intro-on');var s=document.createElement('script');s.src='__SRC__';s.onload=function(){A.go=1};s.onerror=off;document.head.appendChild(s);setTimeout(off,2500)})();</script>
<style>html.intro-on body::before{content:"";position:fixed;inset:0;z-index:9998;background:#0B0918}html.intro-on header.top .logo,html.intro-logo header.top .logo{opacity:0}
#intro{position:fixed;inset:0;z-index:9999;overflow:hidden;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}
#intro canvas{display:block;width:100%;height:100%}
#intro p{position:absolute;left:0;right:0;margin:0;padding:0 20px;text-align:center;color:#fff;font:600 20px/28px var(--font-system,sans-serif);letter-spacing:-.02em;pointer-events:none}
#intro button{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(16px,env(safe-area-inset-top));min-height:40px;padding:0 16px;border:1px solid rgba(255,255,255,.55);border-radius:999px;background:rgba(11,9,24,.55);color:#fff;font:600 14px/20px var(--font-system,sans-serif);cursor:pointer;transition:opacity .2s}
#intro button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#intro .intro-t{position:absolute;left:0;right:0;top:max(11.5%,84px);opacity:0;color:#fff;text-align:center;pointer-events:none}
#intro .intro-t svg{display:block;width:min(50vw,420px);height:auto;margin:0 auto}
#intro .intro-t span{display:block;margin-top:16px;font:600 17px/26px var(--font-system,sans-serif);letter-spacing:-.02em}
@media (min-width:761px){#intro p{font-size:28px;line-height:36px}#intro .intro-t span{font-size:24px;line-height:34px}}</style>
"""


def build(skip_seo: bool = False) -> None:
    tpl = (SRC_DIR / "template.html").read_text(encoding="utf-8")
    sb_js = (SRC_DIR / "vendor" / "supabase.umd.js").read_text(encoding="utf-8")

    products_raw = (DATA_DIR / "products.json").read_text(encoding="utf-8").strip()
    # 검색 설명의 "브랜드 N곳, N개 상품"은 늘 지금 자료의 수로 맞춘다
    _pd = json.loads(products_raw)
    n_text = f"브랜드 {len(_pd['brands'])}곳, {len(_pd['items'])}개 상품"
    tpl = re.sub(r"브랜드 \d+곳, \d+개 상품", n_text, tpl)
    stores_raw = (DATA_DIR / "stores.json").read_text(encoding="utf-8").strip()
    fx_raw = (DATA_DIR / "fx.json").read_text(encoding="utf-8").strip()
    banners_path = DATA_DIR / "banners.json"
    banners_obj = (
        json.loads(banners_path.read_text(encoding="utf-8"))
        if banners_path.is_file()
        else {"banners": []}
    )
    credits_path = DATA_DIR / "image-credits.json"
    credits_obj = (
        json.loads(credits_path.read_text(encoding="utf-8"))
        if credits_path.is_file()
        else {"images": []}
    )
    credits_by_banner = {
        c["bannerId"]: c
        for c in credits_obj.get("images", [])
        if c.get("bannerId") and c.get("src") and (SITE_DIR / c["src"]).is_file()
    }
    merged_banners = []
    for b in banners_obj.get("banners", []):
        entry = dict(b)
        c = credits_by_banner.get(b.get("id"))
        if c:
            entry["photo"] = {
                "src": c["src"],
                "brand": c.get("brand") or b.get("brand", ""),
                "brandKo": c.get("brandKo") or b.get("brandKo", ""),
                "itemName": c.get("itemName", ""),
                "shop": c.get("shop", ""),
                "productUrl": c.get("productUrl", ""),
                "width": c.get("width", 800),
                "height": c.get("height", 800),
                "addedAt": c.get("addedAt", ""),
            }
        merged_banners.append(entry)

    # JSON 유효성 검증
    pj = json.loads(products_raw)
    # 큰 상품 카드에서 위아래 빈칸을 사진 가장자리 색으로 채울 사진 (data/photo_fill.json)
    fill = set(json.loads((DATA_DIR / "photo_fill.json").read_text(encoding="utf-8"))["photos"])
    for it in pj["items"]:
        if (it.get("ph") or "").split("?")[0] in fill:
            it["pf"] = 1
    sj = json.loads(stores_raw)
    smap = json.loads((DATA_DIR / "store_map.json").read_text(encoding="utf-8"))
    zones = {f"{c}:{z['n']}" for c, v in smap["cities"].items() for z in v["zones"]}
    bad = [x["name"] for lst in sj["stores"].values() for x in lst if x.get("zone") not in zones]
    if bad:
        raise SystemExit(f"[build.py] 지도에 표시할 동네(zone)가 없는 매장: {bad} · data/stores.json의 zone을 data/store_map.json의 '도시:동네'로 적어 주세요.")
    fx = json.loads(fx_raw)
    legal = load_legal()
    posts = load_posts(len(pj["items"]))

    logos = collect_logos()
    catimg = collect_catimg()

    # 1) <style>...</style> 및 <script id="jpApp">...</script> 추출 → 해시된 외부 에셋(/assets/*)으로 분리
    m_css = re.search(r"<style>\s*(.*?)\s*</style>", tpl, flags=re.S)
    if not m_css:
        raise RuntimeError("src/template.html에서 <style> 블록을 찾을 수 없습니다.")
    css_raw = m_css.group(1)

    m_app = re.search(r'<script id="jpApp">\s*(.*?)\s*</script>', tpl, flags=re.S)
    if not m_app:
        raise RuntimeError('src/template.html에서 <script id="jpApp"> 블록을 찾을 수 없습니다.')
    app_js = m_app.group(1)

    SITE_DIR.mkdir(parents=True, exist_ok=True)
    assets_dir = SITE_DIR / "assets"
    if assets_dir.exists():
        shutil.rmtree(assets_dir)
    assets_dir.mkdir(parents=True, exist_ok=True)

    # 도시별 밤 지도: 그 도시를 볼 때만 내려받는다
    for cid, c in smap["cities"].items():
        c["img"] = write_hashed(assets_dir, f"map-{cid}", "svg", (DATA_DIR / "citymap" / f"{cid}.svg").read_text(encoding="utf-8"))
    # 로고마다 가로세로 비율이 달라, 비슷한 크기로 보이게 화면에서 쓸 비율
    logo_ratio = {}
    for key, f in logos.items():
        raw = (SITE_DIR / f).read_bytes()
        if f.endswith(".svg"):
            w, h = map(float, re.search(rb'viewBox="[\d.\- ]*?([\d.]+) ([\d.]+)"', raw).groups())
        else:
            w, h = struct.unpack(">II", raw[16:24])
        logo_ratio[key] = round(w / h, 1)
        if f.endswith(".svg"):  # 그림 파일은 브라우저가 1년 기억하므로, 고치면 주소가 바뀌게 한다
            logos[key] = f"{f}?v={hashlib.sha256(raw).hexdigest()[:8]}"

    bundle_json = json.dumps(
        {
            "products": pj,
            "stores": sj,
            "storeMap": smap,
            "legal": legal,
            "posts": posts,
            "logos": logos,
            "logoRatio": logo_ratio,
            "catimg": catimg,
            "banners": merged_banners,
        },
        ensure_ascii=False,
        separators=(",", ":"),
    )

    css_url = write_hashed(assets_dir, "style", "css", css_raw)
    sb_url = write_hashed(assets_dir, "supabase", "js", sb_js)
    data_url = write_hashed(assets_dir, "data", "json", bundle_json)
    app_url = write_hashed(assets_dir, "app", "js", app_js)

    preloads = (
        f'<link rel="preload" href="{css_url}" as="style">\n'
        f'<link rel="preload" href="{data_url}" as="fetch" crossorigin>\n'
        f'<link rel="preload" href="{app_url}" as="script">'
    )
    boot_obj = safe_inline(
        json.dumps(
            {"fx": fx, "dataUrl": data_url, "sbUrl": sb_url},
            ensure_ascii=False,
            separators=(",", ":"),
        )
    )
    boot_tags = (
        f"<script>window.__JP_BOOT__={boot_obj};</script>\n"
        f'<script defer src="{app_url}"></script>'
    )

    out = tpl[: m_app.start()] + tpl[m_app.end() :]
    out = re.sub(
        r"<style>\s*.*?\s*</style>",
        f'<link rel="stylesheet" href="{css_url}">',
        out,
        count=1,
        flags=re.S,
    )
    unique_store_count = len(
        {
            x.get("address") or f"{x.get('city', '')}|{x.get('name', '')}"
            for lst in sj.get("stores", {}).values()
            for x in lst
        }
    )
    out = out.replace("<!--__PRELOADS__-->", preloads, 1)
    out = out.replace("<!--__BOOT__-->", boot_tags, 1)
    out = out.replace("<!--__STORE_COUNT__-->", str(unique_store_count))

    leftover = re.findall(r"(?:/\*__[A-Z_]+__\*/|<!--__[A-Z_]+__-->)", out)
    if leftover:
        raise RuntimeError(f"치환되지 않은 플레이스홀더가 남아 있습니다: {leftover}")

    # 첫 방문 인트로는 첫 화면(index.html)에만 넣는다. 스타일이 오기 전에 정해야 화면이 번쩍이지 않아 머리에 바로 적는다.
    intro_url = write_hashed(assets_dir, "intro", "js", (SRC_DIR / "intro.js").read_text(encoding="utf-8"))
    home = out.replace('<main id="app"></main>', f'<main id="app">{home_static_html(pj)}</main>', 1)
    home = home.replace('<link rel="manifest"', INTRO_HEAD.replace("__SRC__", intro_url) + '<link rel="manifest"', 1)
    if intro_url not in home:
        raise RuntimeError("첫 화면에 인트로를 넣지 못했습니다.")
    (SITE_DIR / "index.html").write_text(home, encoding="utf-8")

    # /p/{id}/ 통합 상세 페이지가 메인과 동일한 헤더·푸터·부트 스크립트를 공유하도록 추출
    m_body = re.search(r"<body>\s*(.*?)<main id=\"app\"></main>(.*?)\s*</body>", out, flags=re.S)
    if not m_body:
        raise RuntimeError('site/index.html에서 <main id="app"></main> 껍데기를 찾을 수 없습니다.')
    verify_lines = re.findall(r'<meta name="(?:google|naver)-site-verification"[^>]*>', out)
    rate_str = f"{float(fx.get('rate') or 833.07):,.2f}".rstrip("0").rstrip(".")
    fx_date_str = str(fx.get("date") or "2026-12-18")
    body_before_app = m_body.group(1).replace(
        '<span id="fxText"></span>',
        f'<span id="fxText">100엔 = <strong>{rate_str}원</strong><span class="fxd"> · {esc(fmt_date_kr(fx_date_str))} 기준</span></span>',
        1,
    )
    spa_ctx = {
        "css_url": css_url,
        "preloads": preloads,
        "verify_meta": "\n".join(verify_lines),
        "body_before_app": body_before_app,
        "body_after_app": m_body.group(2),
    }

    # 친구에게 보낸 쇼핑 리스트(/l/#상품번호). 카카오톡 카드용 제목·그림이 따로 있고 검색에는 나오지 않는다
    (SITE_DIR / "l").mkdir(exist_ok=True)
    (SITE_DIR / "l" / "index.html").write_text(
        item_spa_shell(
            "일본 쇼핑 리스트가 도착했어요 — 키라키라",
            "친구가 고른 상품의 한국 가격과 일본 면세 환급가를 한눈에 비교해 보세요.",
            f"{SITE_URL}/l/",
            [],
            '<div class="wrap" style="padding:32px 0 48px"><h1 style="font-size:28px">친구가 보낸 일본 쇼핑 리스트</h1></div>',
            spa_ctx,
            og_image="img/hi/og-list.png",
            noindex=True,
        ),
        encoding="utf-8",
    )

    # Netlify _headers (먼저 선언된 일반 규칙을 /assets/*가 덮어써 불변 장기 캐시 유지)
    (SITE_DIR / "_headers").write_text(
        "/*\n"
        "  X-Content-Type-Options: nosniff\n"
        "  Referrer-Policy: strict-origin-when-cross-origin\n\n"
        "/*.json\n"
        "  Cache-Control: public, max-age=0, must-revalidate\n\n"
        "/img/*\n"
        "  Cache-Control: public, max-age=31536000, immutable\n\n"
        "/assets/*\n"
        "  Cache-Control: public, max-age=31536000, immutable\n",
        encoding="utf-8",
    )

    # PWA manifest.json
    manifest = {
        "name": "키라키라 (KIRAKIRA) — 일본 편집샵 브랜드 가격 비교",
        "short_name": "키라키라",
        "description": f"일본 편집샵 {n_text}의 한국 판매가와 일본 면세 환급가를 비교합니다.",
        "start_url": "/",
        "display": "standalone",
        "background_color": "#111111",
        "theme_color": "#111111",
        "lang": "ko",
        "icons": [
            {"src": "/icon-192.png?v=3", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"},
            {"src": "/icon-512.png?v=3", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"},
        ],
    }
    (SITE_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # 페이지 로드 시 재조회하는 라이브 JSON 파일 동기화
    for name in ("products.json", "stores.json", "fx.json"):
        shutil.copyfile(DATA_DIR / name, SITE_DIR / name)

    # robots.txt + 한국어 404.html + 정적 SEO 페이지(536 상품 + 49 브랜드) + sitemap.xml
    (SITE_DIR / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n",
        encoding="utf-8",
    )

    ga_id = extract_ga_id(tpl)
    body_404 = (
        '<section class="nf"><div class="nf-code">404</div>'
        '<h1>페이지를 찾을 수 없어요</h1>'
        '<p>주소가 잘못되었거나 삭제된 페이지예요. 홈이나 순위에서 다시 찾아 보세요.</p>'
        '<div class="cta-row">'
        '<a class="btn pri" href="/">홈으로 가기</a>'
        '<a class="btn out" href="/#/ranking">순위</a>'
        '<a class="btn out" href="/#/stores">매장 지도</a>'
        "</div></section>"
    )
    (SITE_DIR / "404.html").write_text(
        seo_shell(
            "페이지를 찾을 수 없어요 — 키라키라 (KIRAKIRA)",
            "요청하신 페이지를 찾을 수 없어요. 키라키라 홈으로 이동해 주세요.",
            f"{SITE_URL}/404.html",
            [],
            body_404,
            ga_id,
            fx=fx,
            pj=pj,
        ),
        encoding="utf-8",
    )

    seo_count = 0
    if not skip_seo:
        urls = generate_seo_pages(pj, sj, fx, logos, ga_id, spa_ctx=spa_ctx) + write_posts(posts, pj, spa_ctx)
        seo_count = len(urls)
        url_xml = "\n".join(
            f"  <url>\n    <loc>{esc(u)}</loc>\n    <lastmod>{esc(d)}</lastmod>\n"
            f"    <changefreq>{'daily' if pr == '1.0' else 'weekly'}</changefreq>\n"
            f"    <priority>{pr}</priority>\n  </url>"
            for u, d, pr in urls
        )
        (SITE_DIR / "sitemap.xml").write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            f"{url_xml}\n"
            "</urlset>\n",
            encoding="utf-8",
        )

    print(
        f"[build.py] 완료: site/index.html ({len(out):,} bytes) | "
        f"상품 {len(pj.get('items', []))}개 · 매장 {unique_store_count}곳 · "
        f"SEO 페이지 {seo_count}개 · "
        f"환율 100엔={fx.get('rate')}원 ({fx.get('date')})"
    )


if __name__ == "__main__":
    build(skip_seo="--no-seo" in sys.argv)
