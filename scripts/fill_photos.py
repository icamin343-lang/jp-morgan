#!/usr/bin/env python3
"""532개 상품 공식 사진 일괄 채우기 배치 스크립트.

Supabase Edge Function Secrets에 `RAKUTEN_APP_ID` 또는 `YAHOO_CLIENT_ID`를 등록한 뒤
이 스크립트를 실행하면, 532개 상품의 공식 사진·출처를 product_photos 테이블에 안전하게 채웁니다.
(API 속도 제한을 지키기 위해 요청당 0.6초 간격을 둡니다.)

사용법:
  python3 scripts/fill_photos.py          # 전체 532개 상품 스캔 (이미 캐시된 상품은 스킵)
  python3 scripts/fill_photos.py --limit 20  # 처음 20개만 시험 실행
"""

from __future__ import annotations

import json
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PRODUCTS = ROOT / "data" / "products.json"
FN_URL = "https://oulpjwjubcbcgsvwxodr.supabase.co/functions/v1/product-photo"
API_KEY = "sb_publishable_yW76WyxHSH4a_JAVd1Q7Jg_7Y7JwcHo"


def invoke(key: str, brand: str, code: str) -> dict:
    payload = json.dumps({"key": key, "brand": brand, "code": code}).encode("utf-8")
    req = urllib.request.Request(
        FN_URL,
        data=payload,
        method="POST",
        headers={"Content-Type": "application/json", "apikey": API_KEY},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> int:
    limit = None
    if "--limit" in sys.argv:
        idx = sys.argv.index("--limit")
        if idx + 1 < len(sys.argv):
            limit = int(sys.argv[idx + 1])

    pj = json.loads(PRODUCTS.read_text(encoding="utf-8"))
    items = pj.get("items", [])
    if limit is not None:
        items = items[:limit]

    found = 0
    cached = 0
    missed = 0

    for i, item in enumerate(items, 1):
        brand = item.get("brand", "")
        code = item.get("code", "")
        key = f"{brand}|{code}"
        try:
            res = invoke(key, brand, code)
        except Exception as exc:
            print(f"[{i}/{len(items)}] {key}: 호출 오류 ({exc})")
            time.sleep(1.0)
            continue

        if res.get("configured") is False:
            print(
                "[중단] Supabase Edge Function Secrets에 RAKUTEN_APP_ID 또는 YAHOO_CLIENT_ID가 아직 없습니다.\n"
                "키를 등록한 뒤 다시 실행해 주세요."
            )
            return 2

        if res.get("cached"):
            cached += 1
        elif res.get("img"):
            found += 1
            print(f"[{i}/{len(items)}] ✓ {key} ({res.get('source')} · {res.get('shop')})")
        else:
            missed += 1

        if not res.get("cached"):
            time.sleep(0.6)

    print(f"\n[완료] 전체 {len(items)}개 | 신규 매칭 {found}개 · 캐시 히트 {cached}개 · 미매칭 {missed}개")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
