#!/usr/bin/env python3
"""매일 가격 확인 뒤 "확인 필요" 목록을 GitHub 이슈 한 개에 정리한다.

- 이슈는 하나만 두고 본문을 매일 바꾼다. 새로 걸린 상품이 있거나 월요일이면 댓글을 남겨 알림이 가게 한다.
- --dry-run 이면 GitHub에 쓰지 않고 내용만 출력한다.
- 저장소가 공개이므로 상품·가격 정보만 적는다.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import subprocess
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TITLE = "가격 확인 필요 목록 (매일 자동 갱신)"
SITE = "https://kirakira-jp.shop"
AUTO_JP = {"DIVERSE CITY", "COVERCHORD", "CROUKA", "FULLCOUNT"}
KST = dt.timezone(dt.timedelta(hours=9))


def load_prev() -> set[tuple]:
    try:
        raw = subprocess.run(["git", "show", "HEAD:data/price_review.json"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
        return {key(r) for r in json.loads(raw)["items"] if kind(r)}
    except Exception:
        return set()


def kind(r: dict) -> str:
    """이슈에 올릴 종류. 잠깐 접속이 안 된 것은 빈 값(개수만 센다)."""
    if "new" in r:
        return "price"
    if "이름" in r["reason"]:
        return "name"
    if "HTTP 404" in r["reason"]:
        return "gone"
    return ""


def key(r: dict) -> tuple:
    return (r["item"], r["side"], kind(r), r.get("new"))


def won(v, side: str) -> str:
    return f"{v:,}엔" if side == "jp" else f"{v:,}원"


def manual_list(items: list[dict], n: int = 10) -> list[str]:
    """자동으로 볼 수 없는 가격 중 확인한 지 가장 오래된 것부터."""
    pool = []
    for i, it in enumerate(items):
        if not (it.get("yen") and it.get("kr")) or it.get("jpSoldOut") or it.get("jpGone"):
            continue
        km = it.get("km") or {}
        if km.get("id") and km.get("p"):
            pool.append((str(km.get("d") or ""), i, "KREAM 즉시구매가", f"https://kream.co.kr/products/{km['id']}", won(km["p"], "kr")))
        elif not it.get("krUrl"):
            pool.append((str(it.get("checkedAt") or ""), i, "한국 가격", "", won(it["kr"], "kr") + f" · {it.get('ks') or ''}"))
        if it.get("urlShop") not in AUTO_JP:
            pool.append((str(it.get("jpCheckedAt") or it.get("checkedAt") or ""), i, "일본 가격", it.get("url") or "", won(it["yen"], "jp")))
    pool.sort(key=lambda x: (x[0], x[1]))
    out = []
    for day, i, what, url, now in pool[:n]:
        it = items[i]
        out.append(f"| [{it['brand']} {it['name']}]({SITE}/p/{i}/) | {('[' + what + '](' + url + ')') if url else what} | {now} | {day or '기록 없음'} |")
    return out


def build(review: dict, items: list[dict], new: set[tuple], held: str) -> str:
    rs = review["items"]
    g = {k: [r for r in rs if kind(r) == k] for k in ("price", "name", "gone", "")}
    mark = lambda r: "🆕 " if key(r) in new else ""
    L = [f"마지막 확인: **{review['date']}**", ""]
    if held:
        L += [f"> ⚠️ **오늘은 실제 사이트에 자동으로 올리지 않았습니다.** {held}", ""]
    L += [f"### 1. 가격이 20% 넘게 바뀐 상품 ({len(g['price'])}개)", "사이트에는 예전 가격이 그대로 있습니다.", ""]
    if g["price"]:
        L += ["| 상품 | 쪽 | 바뀐 가격 |", "|---|---|---|"]
        L += [f"| {mark(r)}[{r['item']}]({SITE}/p/{r['i']}/) | {'일본' if r['side'] == 'jp' else '한국'} | {won(r['old'], r['side'])} → {won(r['new'], r['side'])} |" for r in g["price"]]
    else:
        L.append("없습니다.")
    L += ["", f"### 2. 연결된 한국 상품의 이름이 다른 상품 ({len(g['name'])}개)", "다른 상품일 수 있어 가격을 반영하지 않았습니다.", ""]
    if g["name"]:
        L += ["| 상품 | 한국 매장의 이름 |", "|---|---|"]
        L += [f"| {mark(r)}[{r['item']}]({SITE}/p/{r['i']}/) | [{r.get('title') or '열기'}]({items[r['i']].get('krUrl') or ''}) |" for r in g["name"]]
    else:
        L.append("없습니다.")
    fresh = [r for r in g["gone"] if key(r) in new]
    L += ["", f"### 3. 판매 페이지가 없어진 상품 (모두 {len(g['gone'])}개)"]
    L += [f"- 🆕 [{r['item']}]({SITE}/p/{r['i']}/) ({'일본' if r['side'] == 'jp' else '한국'})" for r in fresh] or ["오늘 새로 없어진 상품은 없습니다."]
    L += ["", "### 4. 직접 봐야 하는 가격 10개", "자동으로 확인할 수 없는 상품 중 가장 오래된 것부터입니다.", "", "| 상품 | 볼 것 | 지금 값 | 마지막 확인 |", "|---|---|---|---|"]
    L += manual_list(items)
    L += ["", f"<sub>잠깐 접속이 안 된 상품 {len(g[''])}개는 내일 다시 확인합니다.</sub>"]
    return "\n".join(L)


def api(method: str, path: str, data: dict | None = None):
    req = urllib.request.Request(
        f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}{path}",
        data=json.dumps(data).encode() if data else None, method=method,
        headers={"Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}", "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read() or "null")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--held", default="", help="자동 배포를 멈춘 이유")
    a = ap.parse_args()
    review = json.loads((ROOT / "data/price_review.json").read_text(encoding="utf-8"))
    items = json.loads((ROOT / "data/products.json").read_text(encoding="utf-8"))["items"]
    new = {key(r) for r in review["items"] if kind(r)} - load_prev()
    body = build(review, items, new, a.held)
    monday = dt.datetime.now(KST).weekday() == 0
    if a.dry_run:
        print(body, f"\n\n(새로 걸린 상품 {len(new)}개 · 월요일 {monday})")
        return
    found = [x for x in api("GET", "/issues?state=open&per_page=100") if x["title"] == TITLE and "pull_request" not in x]
    if not found:
        print("이슈 만듦:", api("POST", "/issues", {"title": TITLE, "body": body})["html_url"])
        return
    no = found[0]["number"]
    api("PATCH", f"/issues/{no}", {"body": body})
    msg = []
    if a.held:
        msg.append(f"오늘은 실제 사이트에 자동으로 올리지 않았습니다. {a.held}")
    if new:
        msg.append(f"새로 확인할 상품이 {len(new)}개 있습니다.")
    if monday:
        msg.append("이번 주에 직접 봐 주실 가격 10개를 위 목록 4번에 정리했습니다.")
    if msg:
        api("POST", f"/issues/{no}/comments", {"body": "\n".join(msg)})
    print("이슈 갱신:", found[0]["html_url"], "댓글" if msg else "댓글 없음")


if __name__ == "__main__":
    main()
