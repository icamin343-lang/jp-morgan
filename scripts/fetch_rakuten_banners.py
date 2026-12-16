#!/usr/bin/env python3
"""라쿠텐 상품 검색 API(Ichiba Item Search)로 배너 4개용 상품 이미지 URL과 itemUrl을 가져옵니다.

약관 준수 원칙:
- API 키(RAKUTEN_APP_ID)는 코드에 쓰지 않고 환경 변수에서만 읽습니다.
- 이미지 파일을 다운로드·저장·편집하지 않고, API가 반환한 mediumImageUrls[0] 주소 문자열 그대로만 기록합니다.
- 중고·렌탈·구매대행 상품을 제외합니다.

사용법 (맥북 터미널):
  RAKUTEN_APP_ID="발급받은_애플리케이션_ID" python3 scripts/fetch_rakuten_banners.py
"""

from __future__ import annotations

import datetime
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BANNERS_PATH = ROOT / "data" / "banners.json"
API_URL = "https://app.rakuten.co.jp/services/api/IchibaItem/Search/20220601"
BAD_RE = re.compile(r"中古|USED|ユーズド|古着|レンタル|購入代行|代理購入|訳あり|ジャンク", re.I)


def fetch_item(app_id: str, affiliate_id: str, keyword: str) -> dict | None:
    params = {
        "applicationId": app_id,
        "keyword": keyword,
        "hits": "15",
        "imageFlag": "1",
        "availability": "1",
        "formatVersion": "2",
    }
    if affiliate_id:
        params["affiliateId"] = affiliate_id
    url = f"{API_URL}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={"User-Agent": "KIRAKIRA-BannerFetcher/1.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        data = json.loads(r.read().decode("utf-8"))

    for item in data.get("Items") or []:
        name = str(item.get("itemName") or "")
        imgs = item.get("mediumImageUrls") or []
        img_url = str(imgs[0]) if imgs else ""
        item_url = str(item.get("affiliateUrl") or item.get("itemUrl") or "")
        if not img_url or not item_url or BAD_RE.search(name):
            continue
        # 약관 준수: mediumImageUrls[0] 문자열을 수정·편집·다운로드하지 않고 그대로 저장
        return {
            "img": img_url,
            "itemUrl": item_url,
            "itemName": name[:120],
            "shopName": str(item.get("shopName") or "")[:60],
            "itemPrice": int(item.get("itemPrice") or 0) or None,
            "source": "rakuten",
        }
    return None


def main() -> int:
    app_id = (os.environ.get("RAKUTEN_APP_ID") or "").strip()
    affiliate_id = (os.environ.get("RAKUTEN_AFFILIATE_ID") or "").strip()
    if not app_id:
        print(
            "오류: 환경 변수 RAKUTEN_APP_ID가 비어 있습니다.\n"
            '실행 예시: RAKUTEN_APP_ID="여기에_앱_ID" python3 scripts/fetch_rakuten_banners.py',
            file=sys.stderr,
        )
        return 1

    doc = json.loads(BANNERS_PATH.read_text(encoding="utf-8"))
    ok = 0
    for idx, b in enumerate(doc.get("banners") or []):
        kw = b.get("keyword") or b.get("brand") or ""
        try:
            hit = fetch_item(app_id, affiliate_id, kw)
            if hit:
                b["rakuten"] = hit
                ok += 1
                print(f"OK   [{b['id']}] {kw} -> {hit['shopName']} | {hit['itemName'][:40]}")
            else:
                print(f"MISS [{b['id']}] {kw} (조건 일치 상품 없음)")
        except Exception as e:
            print(f"ERR  [{b['id']}] {kw}: {e}", file=sys.stderr)
        if idx < len(doc.get("banners") or []) - 1:
            time.sleep(1.1)  # 라쿠텐 API 호출 제한(초당 1회) 준수

    if ok > 0:
        doc["updatedAt"] = datetime.date.today().isoformat()
        BANNERS_PATH.write_text(
            json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        print(f"\n완료: {ok}/{len(doc.get('banners') or [])}개 배너 이미지 URL 저장됨 ({BANNERS_PATH})")
    return 0 if ok > 0 else 2


if __name__ == "__main__":
    raise SystemExit(main())
