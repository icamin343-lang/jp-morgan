#!/usr/bin/env python3
"""매일 가격 확인 뒤 "확인 필요" 목록을 GitHub 이슈 한 개에 정리한다.

- 이슈는 하나만 두고 본문을 매일 바꾼다. 새로 걸린 상품이 있거나 매달 1일이면 댓글을 남겨 알림이 가게 한다.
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
DEFAULT_DAY = json.loads((ROOT / "data/products.json").read_text(encoding="utf-8"))["updatedAt"]  # 확인일이 없는 상품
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


def manual_list(items: list[dict], today: dt.date, rate: float, n: int = 30) -> list[str]:
    """자동으로 볼 수 없는 한국 가격 중, 확인한 지 20일이 지났고 절약 금액이 큰 것부터.
    30일이 지나면 순위에서 빠지므로 그 전에 다시 볼 수 있게 20일부터 올린다. 확인일을 바꾸면 목록에서 빠지고 다음 상품이 올라온다."""
    pool = []
    for i, it in enumerate(items):
        if not (it.get("yen") and it.get("kr")) or it.get("jpGone"):
            continue
        km = it.get("km") or {}
        shop = min(it["kr"], it.get("krSale") or it["kr"])
        by_km = bool(km.get("id") and km.get("p") and (km["p"] < shop or it.get("ksrc") == "KR"))
        if not by_km and it.get("krUrl"):
            continue
        low = min(shop, km.get("p") or shop)
        save = low - min(it["yen"], it.get("jpSale") or it["yen"]) * rate / 100 / 1.1
        day = str((km.get("d") if by_km else it.get("checkedAt")) or DEFAULT_DAY)
        if save <= 0 or (today - dt.date.fromisoformat(day)).days < 20:
            continue
        what = f"[KREAM 최저가](https://kream.co.kr/products/{km['id']})" if by_km else str(it.get("ks") or "한국 가격")
        pool.append((bool(it.get("jpSoldOut")), -save, i, what, won(low, "kr"), day))
    pool.sort(key=lambda x: x[:3])
    return [f"| [{items[i]['brand']} {items[i]['name']}]({SITE}/p/{i}/) | {what} | {now} | {won(round(-neg), 'kr')} | {day} |"
            for _, neg, i, what, now, day in pool[:n]]


def sale_list(items: list[dict], today: dt.date) -> list[str]:
    """확인한 지 5일이 지난 한국 할인가. 7일이 지나면 순위에서 빠지므로 그 전에 다시 볼 수 있게 올린다."""
    pool = []
    for i, it in enumerate(items):
        sale, day = it.get("krSale"), str(it.get("krSaleAt") or "")
        if not (sale and day and it.get("yen") and it.get("kr")) or sale >= it["kr"] or it.get("jpGone"):
            continue
        p = (it.get("km") or {}).get("p")
        if (p and p < sale) or (today - dt.date.fromisoformat(day)).days < 5:
            continue
        pool.append((day, it["brand"], i, f"| [{it['brand']} {it['name']}]({SITE}/p/{i}/) | {it.get('ks') or '한국 가격'} | {won(sale, 'kr')} | {won(it['kr'], 'kr')} | {day} |"))
    return [x[3] for x in sorted(pool)]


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
    rate = json.loads((ROOT / "data/fx.json").read_text(encoding="utf-8"))["rate"]
    ml = manual_list(items, dt.date.fromisoformat(review["date"]), rate)
    L += ["", f"### 4. 직접 봐야 하는 한국 가격 ({len(ml)}개)", "자동으로 확인할 수 없는 상품 중 절약 금액이 큰 것부터 30개까지입니다. 확인한 지 30일이 지나면 순위에서 빠집니다.", ""]
    L += (["| 상품 | 볼 것 | 지금 값 | 관세 전 절약 | 마지막 확인 |", "|---|---|---|---|---|"] + ml) if ml else ["없습니다."]
    sl = sale_list(items, dt.date.fromisoformat(review["date"]))
    L += ["", f"### 5. 다시 봐야 하는 한국 할인가 ({len(sl)}개)", "확인한 지 7일이 지나면 순위에서 빠지고, 다시 확인하면 돌아옵니다.", ""]
    L += (["| 상품 | 볼 것 | 마지막으로 본 할인가 | 정가 | 마지막 확인 |", "|---|---|---|---|---|"] + sl) if sl else ["없습니다."]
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
    first = dt.datetime.now(KST).day == 1
    if a.dry_run:
        print(body, f"\n\n(새로 걸린 상품 {len(new)}개 · 매달 1일 {first})")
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
    if first:
        msg.append("이번 달에 직접 봐 주실 한국 가격을 위 목록 4번에 정리했습니다.")
    if msg:
        api("POST", f"/issues/{no}/comments", {"body": "\n".join(msg)})
    print("이슈 갱신:", found[0]["html_url"], "댓글" if msg else "댓글 없음")


if __name__ == "__main__":
    main()
