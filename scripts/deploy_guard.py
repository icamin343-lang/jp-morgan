#!/usr/bin/env python3
"""자동 배포 전에 데이터가 이상하지 않은지 본다. 이상하면 배포를 멈추고 이유를 남긴다.
출력(GITHUB_OUTPUT): changed=true/false, ok=true/false, reason=문장"""
from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAX_PRICE_CHANGES = 60   # 하루에 이보다 많이 바뀌면 매장 쪽 이상일 수 있다
MAX_NEW_GONE = 30
MAX_ERRORS = 120


def main() -> None:
    new = json.loads((ROOT / "data/products.json").read_text(encoding="utf-8"))["items"]
    old = json.loads(subprocess.run(["git", "show", "HEAD:data/products.json"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)["items"]
    review = json.loads((ROOT / "data/price_review.json").read_text(encoding="utf-8"))["items"]
    why = []
    if len(new) < len(old):
        why.append(f"상품 수가 {len(old)}개에서 {len(new)}개로 줄었습니다.")
    pairs = list(zip(old, new))
    price = sum(1 for a, b in pairs if a.get("yen") != b.get("yen") or a.get("kr") != b.get("kr"))
    gone = sum(1 for a, b in pairs if b.get("jpGone") and not a.get("jpGone"))
    err = sum(1 for r in review if "실패" in r["reason"] and "HTTP 404" not in r["reason"])
    if price > MAX_PRICE_CHANGES:
        why.append(f"하루에 가격이 {price}개나 바뀌었습니다.")
    if gone > MAX_NEW_GONE:
        why.append(f"판매 페이지 {gone}개가 한꺼번에 없어졌습니다.")
    if err > MAX_ERRORS:
        why.append(f"읽지 못한 상품이 {err}개입니다.")
    size = (ROOT / "site/index.html").stat().st_size
    if size < 3000:
        why.append("첫 화면 파일이 비정상적으로 작습니다.")
    changed = new != old
    text = " ".join(why)
    print(f"가격 바뀜 {price} · 새로 없어짐 {gone} · 읽기 실패 {err} · 데이터 변경 {changed} · {'통과' if not why else text}")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            f.write(f"changed={'true' if changed else 'false'}\nok={'true' if not why else 'false'}\nreason={text}\n")


if __name__ == "__main__":
    main()
