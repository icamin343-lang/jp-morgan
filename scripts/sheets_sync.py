#!/usr/bin/env python3
"""JP · Japan Morgan 구글 스프레드시트(CSV) 연동 도구.

플러그인 연결 없이도 Google Sheets에서 상품·브랜드·일본 매장 데이터를
표 형태로 편하게 편집하고 사이트에 반영할 수 있습니다.

사용법:
  1) 현재 데이터를 구글 시트용 CSV로 내보내기:
     python3 scripts/sheets_sync.py export

  2) 구글 시트에서 수정한 CSV 파일(또는 '웹에 게시 > CSV' URL)을 사이트에 반영:
     python3 scripts/sheets_sync.py import-stores <CSV경로 또는 URL>
     python3 scripts/sheets_sync.py import-products <CSV경로 또는 URL>
"""

from __future__ import annotations

import csv
import io
import json
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
SHEETS_DIR = ROOT / "sheets"
KST = timezone(timedelta(hours=9))

PRODUCT_COLS = [
    "brand",
    "code",
    "name",
    "cat",
    "yen",
    "kr",
    "js",
    "ks",
    "url",
    "urlShop",
    "mat",
]

STORE_COLS = ["brand", "city", "name", "area", "address", "hours"]
BRAND_COLS = ["key", "ko", "alias", "official"]


def read_csv_source(src: str) -> list[dict[str, str]]:
    if src.startswith(("http://", "https://")):
        req = urllib.request.Request(src, headers={"User-Agent": "JP-JapanMorgan-SheetsSync/1.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read().decode("utf-8-sig")
    else:
        raw = Path(src).read_text(encoding="utf-8-sig")
    reader = csv.DictReader(io.StringIO(raw))
    return [row for row in reader]


def parse_opt_int(val: str | None) -> int | None:
    s = str(val or "").replace(",", "").strip()
    if not s:
        return None
    n = int(round(float(s)))
    if n < 0:
        raise ValueError(f"음수 가격은 허용되지 않습니다: {val}")
    return n


def cmd_export() -> int:
    SHEETS_DIR.mkdir(parents=True, exist_ok=True)
    pj = json.loads((DATA_DIR / "products.json").read_text(encoding="utf-8"))
    sj = json.loads((DATA_DIR / "stores.json").read_text(encoding="utf-8"))

    # 1) brands.csv
    with (SHEETS_DIR / "brands.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=BRAND_COLS)
        w.writeheader()
        for b in pj.get("brands", []):
            w.writerow({k: b.get(k, "") for k in BRAND_COLS})

    # 2) products.csv
    with (SHEETS_DIR / "products.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=PRODUCT_COLS)
        w.writeheader()
        for item in pj.get("items", []):
            w.writerow({k: "" if item.get(k) is None else item.get(k, "") for k in PRODUCT_COLS})

    # 3) stores.csv
    store_count = 0
    with (SHEETS_DIR / "stores.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=STORE_COLS)
        w.writeheader()
        for brand, arr in (sj.get("stores") or {}).items():
            for st in arr:
                w.writerow({"brand": brand, **{k: st.get(k, "") for k in STORE_COLS[1:]}})
                store_count += 1

    print(
        f"[sheets_sync] 내보내기 완료 -> {SHEETS_DIR}\n"
        f"  - brands.csv ({len(pj.get('brands', []))}개 브랜드)\n"
        f"  - products.csv ({len(pj.get('items', []))}개 상품)\n"
        f"  - stores.csv ({store_count}개 매장)\n"
        "  Google Drive에 올려 'Google Sheets로 열기' 하면 바로 편집할 수 있습니다."
    )
    return 0


def rebuild() -> None:
    sys.path.insert(0, str(ROOT / "src"))
    import build as site_build  # type: ignore

    site_build.build()


def cmd_import_stores(src: str) -> int:
    rows = read_csv_source(src)
    if not rows:
        raise ValueError("매장 CSV가 비어 있습니다.")
    sj = json.loads((DATA_DIR / "stores.json").read_text(encoding="utf-8"))
    new_stores: dict[str, list[dict[str, str]]] = {}
    count = 0
    for r in rows:
        brand = (r.get("brand") or "").strip()
        name = (r.get("name") or "").strip()
        address = (r.get("address") or "").strip()
        if not (brand and name and address):
            continue
        entry = {
            "city": (r.get("city") or "").strip() or "도쿄",
            "name": name,
            "area": (r.get("area") or "").strip(),
            "address": address,
            "hours": (r.get("hours") or "").strip() or "방문 전 확인",
        }
        new_stores.setdefault(brand, []).append(entry)
        count += 1
    if count == 0:
        raise ValueError("유효한 매장 행이 없습니다. 필수 컬럼(brand, name, address)을 확인하세요.")
    sj["stores"] = new_stores
    sj["checkedAt"] = datetime.now(KST).strftime("%Y-%m-%d")
    (DATA_DIR / "stores.json").write_text(
        json.dumps(sj, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"[sheets_sync] 매장 {count}곳 ({len(new_stores)}개 브랜드) 반영 완료")
    rebuild()
    return 0


def cmd_import_products(src: str) -> int:
    rows = read_csv_source(src)
    if not rows:
        raise ValueError("상품 CSV가 비어 있습니다.")
    pj = json.loads((DATA_DIR / "products.json").read_text(encoding="utf-8"))
    existing = {(x.get("brand"), x.get("code")): x for x in pj.get("items", [])}
    merged: list[dict] = []
    added = 0
    updated = 0

    for r in rows:
        brand = (r.get("brand") or "").strip()
        code = (r.get("code") or "").strip()
        name = (r.get("name") or "").strip()
        if not (brand and code and name):
            continue
        base = dict(existing.get((brand, code), {}))
        is_new = (brand, code) not in existing
        base["brand"] = brand
        base["code"] = code
        base["name"] = name
        base["cat"] = (r.get("cat") or base.get("cat") or "의류").strip()

        yen = parse_opt_int(r.get("yen"))
        kr = parse_opt_int(r.get("kr"))
        if yen is not None:
            base["yen"] = yen
        else:
            base.pop("yen", None)
        if kr is not None:
            base["kr"] = kr
        else:
            base.pop("kr", None)

        for field in ("js", "ks", "url", "urlShop", "mat"):
            val = (r.get(field) or "").strip()
            if val:
                base[field] = val
            elif field in ("js", "ks", "url", "urlShop", "mat") and field in r and not val:
                base.pop(field, None)

        merged.append(base)
        if is_new:
            added += 1
        else:
            updated += 1

    if not merged:
        raise ValueError("유효한 상품 행이 없습니다. 필수 컬럼(brand, code, name)을 확인하세요.")

    pj["items"] = merged
    pj["updatedAt"] = datetime.now(KST).strftime("%Y-%m-%d")
    (DATA_DIR / "products.json").write_text(
        json.dumps(pj, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"[sheets_sync] 상품 {len(merged)}개 반영 완료 (기존 갱신 {updated}, 신규 추가 {added})")
    rebuild()
    return 0


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 1
    cmd = sys.argv[1]
    if cmd == "export":
        return cmd_export()
    if cmd == "import-stores" and len(sys.argv) >= 3:
        return cmd_import_stores(sys.argv[2])
    if cmd == "import-products" and len(sys.argv) >= 3:
        return cmd_import_products(sys.argv[2])
    print(__doc__)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
