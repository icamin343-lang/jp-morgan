#!/usr/bin/env python3
"""예시 그림에 상품의 색을 입힌다(사람이 필요할 때만 실행. 빌드나 자동 확인에서는 돌지 않는다).

실행: python3 scripts/color_art.py        (필요: pip install pillow numpy scipy)
- 사진(ph)이 없는 상품의 이름·jpColor 에서 색을 읽어 products.json 의 tone 과 site/img/cat/<종류>--<색>.webp 를 만든다.
- 바탕은 우리 그림(site/img/cat/<종류>.webp)뿐이다. 매장 사진을 읽거나 베끼지 않는다. 로고·프린트도 그리지 않는다.
- 색을 모르면 tone 을 넣지 않는다(선 그림 그대로). 짐작으로 색을 정하지 않는다.
"""
import json
import re
from pathlib import Path

import numpy as np
import scipy.ndimage as nd
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CAT = ROOT / "site" / "img" / "cat"
DATA = ROOT / "data" / "products.json"
# 색을 입히면 오히려 틀려 보이는 종류(밑창·유리·금속이 섞인 것)는 선 그림을 쓴다
SKIP = {"watch", "glasses", "jewelry", "sneaker", "hightop", "runner", "trainer"}
DENIM_IT = {"jeans", "denimjk", "shirt", "cap", "shorts", "trousers"}
HOLES = {"bag": [(335, 300)], "belt": [(310, 375)]}  # 끈·벨트 안쪽의 빈 곳

C = {  # 색 이름: RGB
    "black": (48, 48, 51), "ink": (42, 45, 54), "washedblack": (92, 92, 96), "charcoal": (76, 77, 81), "gray": (140, 142, 146),
    "heather": (184, 185, 187), "silver": (208, 206, 199), "white": (250, 250, 248), "ivory": (243, 238, 224), "ecru": (236, 227, 205),
    "oatmeal": (226, 215, 194), "beige": (212, 193, 160), "sand": (205, 184, 148), "stone": (190, 180, 162), "camel": (184, 134, 82),
    "natural": (214, 172, 128), "khaki": (166, 146, 102), "mustard": (201, 154, 52), "yellow": (224, 194, 104), "orange": (208, 120, 62),
    "brown": (104, 72, 52), "sealbrown": (66, 45, 38), "chestnut": (122, 68, 46), "red": (164, 48, 48), "burgundy": (108, 34, 46),
    "brick": (160, 78, 62), "pink": (226, 170, 172), "dustypink": (196, 140, 130), "eggplant": (82, 66, 84),
    "navy": (40, 50, 78), "darknavy": (30, 37, 58), "blue": (96, 124, 164), "lightblue": (160, 187, 214), "chambray": (122, 150, 182),
    "indigo": (46, 59, 92), "indigolight": (98, 122, 158), "indigofade": (124, 146, 176),
    "olive": (99, 101, 70), "sage": (122, 130, 114), "green": (62, 98, 74), "armygreen": (88, 98, 68), "moss": (104, 110, 70), "graphite": (88, 90, 94), "airforce": (72, 88, 122),
}
PAREN = [  # 괄호 안의 색 이름(긴 것부터 맞춘다)
    ("에어포스 블루", "airforce"), ("블루 그레이", "chambray"), ("라이트 그레이", "silver"), ("모닝 스카이", "lightblue"), ("색스", "lightblue"),
    ("인디고 빈티지 피니시", "indigolight"), ("인디고 딥 워시", "indigo"), ("먹 염색 블랙", "charcoal"), ("감물 염색 브라운", "brown"), ("그레이 베이지", "stone"),
    ("카키 베이지", "sand"), ("필드 베이지", "beige"), ("샌드 화이트", "ivory"), ("실버 그레이", "silver"), ("헤더 그레이", "heather"), ("더블 그레이", "gray"),
    ("톱 그레이", "heather"), ("세이지 그린", "sage"), ("드라이 올리브", "olive"), ("올리브 드랩", "olive"), ("모스 그린", "moss"), ("포스 그린", "sage"), ("아미 그린", "armygreen"),
    ("다크 네이비", "darknavy"), ("라이트 블루", "lightblue"), ("잉크 블랙", "ink"), ("셰이드 블랙", "washedblack"), ("씰 브라운", "sealbrown"), ("실 브라운", "sealbrown"),
    ("오프화이트", "ivory"), ("아이보리", "ivory"), ("에크루", "ecru"), ("밀크", "ivory"), ("오트밀", "oatmeal"), ("시탄", "dustypink"), ("에그플랜트", "eggplant"),
    ("그라파이트", "graphite"), ("체스트넛", "chestnut"), ("체리", "burgundy"), ("브릭", "brick"), ("버건디", "burgundy"), ("와인", "burgundy"), ("머스터드", "mustard"), ("카멜", "camel"),
    ("내추럴", "natural"), ("샌드", "sand"), ("스톤", "stone"), ("차콜", "charcoal"), ("세이지", "sage"), ("크림", "ivory"), ("블랙", "black"), ("화이트", "white"),
    ("네이비", "navy"), ("올리브", "olive"), ("카키", "khaki"), ("베이지", "beige"), ("브라운", "brown"), ("그레이", "gray"), ("옐로", "yellow"), ("레드", "red"),
    ("핑크", "pink"), ("그린", "green"), ("블루", "blue"), ("인디고", "indigo"),
]
WASHED = re.compile(r"유즈드|하드 워시|핸드 ?워시|빈티지 워시|페이드|페이디드|스톤|다트포드|이어 워시|빈티지 피니시")


def tone_of(x: dict):
    """(색, 무늬) 또는 None. 이름에 적힌 것만 쓴다."""
    it, n = x.get("it") or "", x.get("name_ko") or x.get("name") or ""
    if it in SKIP or not (CAT / f"{it}.webp").exists():
        return None
    par = " ".join(re.findall(r"\(([^)]+)\)", n))
    body = re.sub(r"\([^)]*\)", " ", n)
    # 무늬: 이름에 적힌 큰 갈래만
    pat = ("tiger" if re.search(r"타이거 스트라이프", par) else "check" if re.search(r"체크|플레이드|플래드", n) and "부클레" not in n
           else "wabash" if "워배시" in par else "border" if re.search(r"보더", body) and it in {"tee", "sweat", "knit"} else "pin" if "코크 스트라이프" in body else "")
    if pat == "tiger":
        return "olive", pat
    if pat == "wabash":
        return "indigo", pat
    first = re.split(r"\s*[×/,]\s*", par)[0] if par else ""
    denim = it in {"jeans", "denimjk"} or "데님" in body
    washed = bool(WASHED.search(n))
    col = next((c for k, c in PAREN if k in first), None)
    if not col and denim and it in DENIM_IT:
        col = "ecru" if "에크루" in n else "black" if re.search(r"블랙 데님|블랙", body) else "indigo"
    if not col and "샴브레이" in body and it == "shirt":
        col = "chambray"
    if not col:  # 괄호 없이 이름 끝에 색을 적은 상품(로고 베이스볼 캡 네이비 등)
        m = re.search(r"(블랙|네이비|화이트|레드|카키|올리브)$", body.strip()) or re.match(r"(블랙) 치노", body)
        col = dict(PAREN)[m.group(1)] if m else "indigo" if re.search(r"인디고 (티셔츠|리넨)", body) else None
    if not col or "에이지드 네이비" in first:  # 콜림보의 에이지드 네이비는 밝은 보랏빛 파랑이라 네이비로 칠하면 틀려 보인다
        return None
    if denim and washed:
        col = {"indigo": "indigolight", "black": "washedblack"}.get(col, col)
    if it == "trousers" and col == "green" and "퍼티그" in n:  # 군용 작업 바지의 그린
        col = "armygreen"
    if it == "jeans" and col == "blue":  # 청바지의 「블루」는 물 빠진 데님 색
        col = "indigolight"
    if col == "natural" and it not in {"belt", "wallet", "bag", "boots"}:  # 천의 「내추럴」은 염색하지 않은 색
        col = "ecru"
    if col == "green" and "N-1" in n:  # 군용 N-1 재킷의 그린
        col = "armygreen"
    if it == "shirt" and "샴브레이" in body and col == "blue":
        col = "chambray"
    return col, pat


def art_of(x: dict):
    """종류 그림보다 모양이 더 가까운 그림의 이름, 없으면 None. 이름에 적힌 것과 널리 알려진 군용 형식만 쓰고, 모르면 종류 그림 그대로 둔다."""
    it, n = x.get("it") or "", f"{x.get('name_ko') or ''} {x.get('name') or ''}"
    long = re.search(r"긴소매|롱 ?슬리브|L/S|Long Sleeve|서멀", n)
    if x.get("cat") == "티셔츠" and it in {"tee", "sweat"}:
        if re.search(r"헨리넥|Henley", n):
            return "henley-ls" if long else "henley"
        return "longtee" if long else None
    if x.get("cat") == "모자" and re.search(r"비니|니트 캡", n):  # 챙이 없는 니트 모자(1/2)
        return "beanie"
    if it == "trousers" and re.search(r"카고|BDU|M-51 필드|정글 트라우저|컴뱃 트로피컬", n):
        return "cargo"
    if it == "leatherjk" and re.search(r"A-2(?!\d)", n):  # A-2 는 앞이 곧은 지퍼, 밑단 시보리. 라이더 재킷 그림과 다르다
        return "jacket"
    if x.get("cat") == "재킷" and it in {"jacket", "flight", "down"} and re.search(r"N-1(?!\d)", n):
        return "deckjk"
    if it == "coat" and re.search(r"M-65 피쉬테일 코트", n):  # 군용 피쉬테일 코트는 정장 코트 그림과 모양이 다르다
        return "parka-nohood"
    if re.search(r"M-65.*파카", n) and re.search(r"후드 없음|No Hood", n):
        return "parka-nohood"
    if re.search(r"M-51 파카", n) or (it == "jacket" and re.search(r"필드 파카", n)):
        return "parka"
    return None


def disk(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


_sil = {}


def shape(it):
    """(선 그림 밝기, 옷 안쪽 마스크 0~1)"""
    if it not in _sil:
        a = np.pad(np.asarray(Image.open(CAT / f"{it}.webp").convert("L")).astype(float), 20, constant_values=255)
        lab, _ = nd.label(~nd.binary_dilation(a < 222, disk(3)))
        keep = ({lab[0, 0]} | {lab[y + 20, x + 20] for x, y in HOLES.get(it, ())}) - {0}
        s = nd.binary_opening(~nd.binary_dilation(np.isin(lab, list(keep)), disk(3)), disk(6))
        l2, k = nd.label(s)
        z = nd.sum(s, l2, range(1, k + 1))
        s = np.isin(l2, [i + 1 for i, v in enumerate(z) if v > .03 * max(z)])
        s = nd.gaussian_filter(s.astype(float), 2.2) > .5
        _sil[it] = a[20:-20, 20:-20], nd.gaussian_filter(s.astype(float), .9)[20:-20, 20:-20]
    return _sil[it]


def paint(it, col, pat):
    a, m = shape(it)
    h, w = a.shape
    c = np.array(C[col], float)
    base = np.ones((h, w, 3)) * c
    y, x = np.mgrid[0:h, 0:w]
    light = np.array([246, 243, 234.])
    if pat == "check":
        bg = c * .35 + light * .65 if c.mean() < 150 else light
        k1 = ((x % 92) < 38).astype(float) + ((y % 92) < 38)
        base = bg + (c - bg) * (k1 / 2)[..., None]
        thin = ((x + 28) % 92 < 5) | ((y + 28) % 92 < 5)
        base[thin] = base[thin] * .45 + light * .55
    elif pat == "border":
        base[(y % 78) < 39] = light
    elif pat in ("pin", "wabash"):
        g = 26 if pat == "wabash" else 18
        base[(x % g) < 3] = (light if pat == "wabash" else c * .6)
    elif pat == "tiger":
        r = np.random.default_rng(7)
        f = nd.gaussian_filter(r.standard_normal((h, w)), (6, 34))
        g = nd.gaussian_filter(r.standard_normal((h, w)), (5, 28))
        base = np.where((g > g.std() * .5)[..., None], np.array([146, 138, 100.]), base)
        base = np.where((f > f.std() * .45)[..., None], np.array([44, 44, 40.]), base)
    t = (1 - a / 255)[..., None]
    line = c * .35 + 255 * .5 if base[m > .5].mean() < 112 else c * .25 + np.array([24, 24, 28.])
    r = base * (1 - t) + line * t
    r = a[..., None] * (1 - m[..., None]) + r * m[..., None]
    return Image.fromarray(r.clip(0, 255).astype("uint8"))


def main():
    d = json.loads(DATA.read_text(encoding="utf-8"))
    made, n = {}, 0
    for x in d["items"]:
        x.pop("tone", None)
        t, art = (None, None) if x.get("ph") else (tone_of(x), art_of(x))
        if t:
            stem = art or x["it"]
            x["tone"] = f"{stem}--{t[0]}" + (f"-{t[1]}" if t[1] else "")
            made[x["tone"]] = (stem, *t)
            n += 1
        elif art:  # 색을 모르면 새 모양의 선 그림만 쓴다
            x["tone"] = art
    for f in CAT.glob("*--*.webp"):
        if f.stem not in made:
            f.unlink()
    for k, v in made.items():
        paint(*v).save(CAT / f"{k}.webp", quality=78, method=6)
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=2, separators=(",", ": ")) + "\n", encoding="utf-8")
    print(f"색 입힌 상품 {n}개, 그림 {len(made)}장, {sum((CAT / f'{k}.webp').stat().st_size for k in made) // 1024}KB")


if __name__ == "__main__":
    main()
