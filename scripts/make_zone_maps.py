#!/usr/bin/env python3
"""동네별 골목 지도(data/zonemap/*.svg)와 매장 위치(data/store_map.json 의 zones[].m, pts)를 만든다.
매장이나 동네를 더하거나 옮길 때만 실행한다. make_city_maps.py 다음에 실행한다. (pip install shapely)

  python3 scripts/make_zone_maps.py --raw zones.json --fetch   # 주소 → 위치(국토지리원), 골목길(OpenStreetMap)을 받아 둔다. 한 번만.
  python3 scripts/make_zone_maps.py --raw zones.json           # 받아 둔 자료로 지도를 만든다.

- 매장 위치: 国土地理院 주소 검색. 번지(番·号·番地)까지 맞은 곳만 지도에 찍고, 나머지는 목록에만 둔다.
- 골목길: © OpenStreetMap contributors, ODbL 1.0. 지도 아래 출처 표시를 꼭 둔다.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

from make_city_maps import CITY, DATA, fill, loop_line, sea, stroke

UA = {"User-Agent": "kirakira-jp.shop store map (one-time)"}
# 주소 검색이 그대로는 못 찾는 주소를 지번만 남겨 다시 물어본다
ASK = {
    "京都府京都市中京区六角通富小路東入大黒町88-1": "京都府京都市中京区大黒町88番地",
    "京都府京都市東山区新門前通大和大路東入3丁目梅本町256-2": "京都府京都市東山区梅本町256番地",
    "京都府京都市中京区寺町通蛸薬師下ル円福寺前町280": "京都府京都市中京区円福寺前町280番地",
    "京都府京都市中京区烏丸通姉小路下ル場之町586-2 新風館1F": "京都府京都市中京区場之町586番地",
    "京都府福知山市堀今岡6 ゆらのガーデン内": "京都府福知山市字堀今岡6番地",
}
MINOR = {"residential": "d", "unclassified": "d", "living_street": "d", "pedestrian": "e", "tertiary": "c", "secondary": "b", "primary": "a", "trunk": "a", "motorway": "m"}


def get(url: str, data: bytes | None = None, tries: int = 5):
    for t in range(tries):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=180))
        except Exception as e:  # 붐비면 잠시 뒤 다시
            print("다시", str(e)[:80])
            time.sleep(25)
    raise SystemExit("자료를 받지 못했습니다.")


# 공개 Overpass 서버. 앞의 것이 안 되면 다음 것을 쓴다
OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
# 지번으로는 못 찾아 시설 이름으로 찾는 곳: 주소 → (이름, 찾을 범위)
NAMED = {
    "大阪府大阪市北区大深町5-54 グラングリーン大阪 南館 2F": ("グラングリーン大阪", "34.700,135.485,34.715,135.500"),
    "京都府福知山市堀今岡6 ゆらのガーデン内": ("ゆらのガーデン", "35.25,135.08,35.34,135.18"),
}


def osm(q: str) -> list:
    d = urllib.parse.urlencode({"data": q}).encode()
    for t in range(4):
        for u in OVERPASS:
            try:
                return json.load(urllib.request.urlopen(urllib.request.Request(u, data=d, headers=UA), timeout=120))["elements"]
            except Exception as e:
                print("다시", u.split("/")[2], str(e)[:70], flush=True)
                time.sleep(6)
        time.sleep(30)
    raise SystemExit("자료를 받지 못했습니다.")


def places() -> dict:
    d, out = json.loads((DATA / "stores.json").read_text(encoding="utf-8")), {}
    for g in ("stores", "shops"):
        for v in d[g].values():
            for x in v if isinstance(v, list) else [v]:
                if isinstance(x, dict) and x.get("address") and ":" in str(x.get("zone")):
                    out.setdefault(x["address"], x["zone"])
    return out


def fetch(raw: Path) -> None:
    pts, zones = {}, {}
    for a, z in places().items():
        r = get("https://msearch.gsi.go.jp/address-search/AddressSearch?q=" + urllib.parse.quote(ASK.get(a, a)), tries=3)
        b = r[0] if r else None
        t = b["properties"]["title"] if b else ""
        ok = bool(re.search(r"[０-９0-9]+(番|号|番地)", t))
        pts[a] = {"zone": z, "title": t, "ok": ok, **({"at": b["geometry"]["coordinates"]} if b else {})}
        print("GEO", ok, a, "→", t)
        time.sleep(1)
    for a, (n, bb) in NAMED.items():
        if pts.get(a, {}).get("ok"):
            continue
        e = osm(f'[out:json][timeout:60];nwr["name"~"{n}"]({bb});out center tags;')
        print("이름", n, [(x.get("tags", {}).get("name"), x.get("center") or (x.get("lat"), x.get("lon"))) for x in e][:12])
        pts[a]["osm"] = [[x.get("tags", {}).get("name"), *((x["center"]["lon"], x["center"]["lat"]) if "center" in x else (x["lon"], x["lat"]))] for x in e]
        if e:
            c = [q[1:] for q in pts[a]["osm"]]
            pts[a].update(ok=True, title="OSM " + n, at=[sum(q[0] for q in c) / len(c), sum(q[1] for q in c) / len(c)])
    for z in sorted({p["zone"] for p in pts.values()}):
        p = [q["at"] for q in pts.values() if q["zone"] == z and q["ok"]] or [q["at"] for q in pts.values() if q["zone"] == z and "at" in q]
        if not p:
            print("위치 없음", z)
            continue
        lo, la = (min(q[0] for q in p) + max(q[0] for q in p)) / 2, (min(q[1] for q in p) + max(q[1] for q in p)) / 2
        cx = math.cos(math.radians(la)) * 111.32
        span = max((max(q[0] for q in p) - min(q[0] for q in p)) * cx, (max(q[1] for q in p) - min(q[1] for q in p)) * 110.95)
        km = round(max(1.0, span * 1.3), 2)
        dy, dx = km / 2 / 110.95 * 1.05, km / 2 / cx * 1.05
        bb = f"{la - dy:.5f},{lo - dx:.5f},{la + dy:.5f},{lo + dx:.5f}"
        q = (f'[out:json][timeout:120];(way["highway"~"^({"|".join(MINOR)})$"]({bb});way["railway"~"^(rail|subway|light_rail|monorail)$"]["service"!~"."]({bb});'
             f'way["natural"~"^(water|coastline)$"]({bb});relation["natural"="water"]({bb});way["waterway"~"^(river|canal)$"]({bb});'
             f'way["leisure"~"^(park|garden)$"]({bb});relation["leisure"="park"]({bb});node["railway"="station"]({bb}););out geom qt;')
        els, st, s = [], [], 1000 / km
        for e in osm(q):
            t = e.get("tags", {})
            pr = lambda g: [[round(500 + (n["lon"] - lo) * cx * s, 1), round(500 - (n["lat"] - la) * 110.95 * s, 1)] for n in g if n]
            if e["type"] == "node":
                st.append([t.get("name", ""), t.get("name:ko", ""), *pr([e])[0]])
                continue
            if t.get("highway") in MINOR and not t.get("natural") and not t.get("leisure"):
                c = MINOR[t["highway"]]
            elif t.get("railway"):
                c = "u" if t["railway"] == "subway" or t.get("tunnel") == "yes" else "r"
            else:
                c = "k" if t.get("natural") == "coastline" else "w" if t.get("natural") == "water" else "l" if t.get("waterway") else "p"
            if e["type"] == "way":
                els.append([c, "", t.get("name", ""), pr(e.get("geometry") or [])])
            else:
                els += [[c, (m.get("role") or "outer")[:1], t.get("name", ""), pr(m["geometry"])] for m in e.get("members", []) if m.get("geometry")]
        zones[z] = {"at": [round(lo, 6), round(la, 6), km], "els": els, "st": st}
        print("OSM", z, [round(lo, 4), round(la, 4)], km, "km", len(els), [x[0] for x in st])
        time.sleep(8)
    raw.write_text(json.dumps({"pts": pts, "zones": zones}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", type=Path, required=True)
    ap.add_argument("--fetch", action="store_true")
    a = ap.parse_args()
    if a.fetch:
        return fetch(a.raw)


if __name__ == "__main__":
    main()
