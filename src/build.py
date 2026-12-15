#!/usr/bin/env python3
"""JP · Japan Morgan 정적 사이트 빌더.

저장소 루트 기준으로 src/template.html + data/*.json + src/vendor/supabase.umd.js
+ site/img/* 에셋을 합쳐 site/index.html과 site/*.json을 생성합니다.
외부 파이썬 패키지 없이 표준 라이브러리만으로 동작합니다.
"""

from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "src"
DATA_DIR = ROOT / "data"
SITE_DIR = ROOT / "site"

IMG_EXTS = {"svg", "png", "webp", "jpg", "jpeg"}


def safe_inline(raw_json: str) -> str:
    """<script> 태그 안에 안전하게 넣기 위해 </ 시퀀스를 이스케이프합니다."""
    return raw_json.replace("</", "<\\/")


def load_legal() -> dict[str, str]:
    legal_json = DATA_DIR / "legal.json"
    if legal_json.is_file():
        return json.loads(legal_json.read_text(encoding="utf-8"))
    raise FileNotFoundError(f"법적 고지 파일이 없습니다: {legal_json}")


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
                key = re.sub(r"[^0-9a-z]+", "-", stem.lower()).strip("-")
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
                catimg[stem] = f"img/cat/{f.name}"
    return catimg


def build() -> None:
    tpl = (SRC_DIR / "template.html").read_text(encoding="utf-8")
    sb_js = (SRC_DIR / "vendor" / "supabase.umd.js").read_text(encoding="utf-8")

    products_raw = (DATA_DIR / "products.json").read_text(encoding="utf-8").strip()
    stores_raw = (DATA_DIR / "stores.json").read_text(encoding="utf-8").strip()
    fx_raw = (DATA_DIR / "fx.json").read_text(encoding="utf-8").strip()

    # JSON 유효성 검증
    pj = json.loads(products_raw)
    sj = json.loads(stores_raw)
    fx = json.loads(fx_raw)
    legal = load_legal()

    logos = collect_logos()
    catimg = collect_catimg()

    out = tpl
    out = out.replace("/*__SUPABASE__*/", sb_js, 1)
    out = out.replace("/*__PRODUCTS__*/null", safe_inline(products_raw), 1)
    out = out.replace("/*__STORES__*/null", safe_inline(stores_raw), 1)
    out = out.replace("/*__FX__*/null", safe_inline(fx_raw), 1)
    out = out.replace(
        "/*__LEGAL__*/null",
        safe_inline(json.dumps(legal, ensure_ascii=False)),
        1,
    )
    out = out.replace("/*__LOGOS__*/{}", json.dumps(logos, ensure_ascii=False), 1)
    out = out.replace("/*__CATIMG__*/{}", json.dumps(catimg, ensure_ascii=False), 1)

    leftover = re.findall(r"/\*__[A-Z_]+__\*/", out)
    if leftover:
        raise RuntimeError(f"치환되지 않은 플레이스홀더가 남아 있습니다: {leftover}")

    SITE_DIR.mkdir(parents=True, exist_ok=True)
    (SITE_DIR / "index.html").write_text(out, encoding="utf-8")

    # 페이지 로드 시 재조회하는 라이브 JSON 파일 동기화
    for name in ("products.json", "stores.json", "fx.json"):
        shutil.copyfile(DATA_DIR / name, SITE_DIR / name)

    # SEO 파일 자동 생성 (Google Search Console / 네이버 서치어드바이저용)
    site_url = "https://incandescent-madeleine-d91604.netlify.app"
    lastmod = str(fx.get("date") or pj.get("updatedAt") or "2026-12-16")
    (SITE_DIR / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\nSitemap: {site_url}/sitemap.xml\n",
        encoding="utf-8",
    )
    (SITE_DIR / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        "  <url>\n"
        f"    <loc>{site_url}/</loc>\n"
        f"    <lastmod>{lastmod}</lastmod>\n"
        "    <changefreq>daily</changefreq>\n"
        "    <priority>1.0</priority>\n"
        "  </url>\n"
        "</urlset>\n",
        encoding="utf-8",
    )

    print(
        f"[build.py] 완료: site/index.html ({len(out):,} bytes) | "
        f"상품 {len(pj.get('items', []))}개 · 매장 {sum(len(v) for v in sj.get('stores', {}).values())}곳 · "
        f"로고 {len(logos)}개 · 카테고리 {len(catimg)}개 · "
        f"환율 100엔={fx.get('rate')}원 ({fx.get('date')})"
    )


if __name__ == "__main__":
    build()
