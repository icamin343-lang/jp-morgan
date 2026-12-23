#!/usr/bin/env python3
"""매장 지도의 도시별 밤 지도(data/citymap/*.svg)와 data/store_map.json의 동네 위치를 만든다.
도시·동네를 더하거나 옮길 때만 실행한다. (pip install shapely)

  node scripts/make_store_map.js            # 일본 전체 모양과 도시 위치 → data/store_map.json
  python3 scripts/make_city_maps.py --raw osm.json [--fetch]

- --fetch: OpenStreetMap(Overpass API)에서 도로·강·공원·철도를 받아 --raw 파일에 저장한다. 한 번만 받고 되풀이하지 말 것.
- 자료: © OpenStreetMap contributors, ODbL 1.0. 지도 아래에 출처와 https://www.openstreetmap.org/copyright 링크를 꼭 둔다.
- 동네·역 위치는 대략적인 위도·경도다.
"""
from __future__ import annotations

import argparse
import json
import math
import time
import urllib.parse
import urllib.request
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge, polygonize, unary_union

DATA = Path(__file__).resolve().parent.parent / "data"

# at: 화면 가운데(경도, 위도)와 너비(km) · loop: 밝게 그리는 순환선 [OSM 이름에 든 글자, 표시 이름, 이름표 위치]
# zones: [동네, 경도, 위도, {left: 이름을 왼쪽에, move: 겹치지 않게 옮기는 값(%), out: 화면 밖이면 방향}]
CITY = {
    "tokyo": {"at": (139.731, 35.6735, 13), "loop": ("山手線", "야마노테선", (139.7690, 35.7245)), "marks": [], "zones": [
        ("하라주쿠·오모테산도", 139.7085, 35.6675, {"left": 1, "move": (1.5, -3)}), ("시부야", 139.6990, 35.6585, {"left": 1, "move": (-2, 2.5)}),
        ("에비스·나카메구로", 139.7050, 35.6450, {"move": (0, 1.5)}), ("우에노·아사쿠사", 139.7770, 35.7110, {"left": 1}),
        ("긴자·도쿄역", 139.7660, 35.6755, {}), ("신주쿠·요요기", 139.6985, 35.6870, {"left": 1}), ("롯폰기", 139.7305, 35.6615, {}),
        ("지유가오카", 139.6688, 35.6073, {"out": "s"}), ("오미야", 139.6237, 35.9062, {"out": "n"})]},
    "osaka": {"at": (135.500, 34.680, 8.6), "loop": ("大阪環状線", "오사카 순환선", (135.5265, 34.7095)), "marks": [], "zones": [
        ("우메다", 135.4955, 34.7040, {}), ("혼마치·교마치보리", 135.4960, 34.6860, {"left": 1}), ("신사이바시·호리에", 135.4975, 34.6745, {"left": 1}),
        ("난바", 135.5020, 34.6617, {}), ("다니마치", 135.5170, 34.6770, {})]},
    "kyoto": {"at": (135.765, 35.006, 5.5), "loop": None, "marks": [("교토역", 135.7588, 34.9858)], "zones": [
        ("시조·가라스마", 135.7625, 35.0050, {"left": 1}), ("기온·히가시야마", 135.7770, 35.0055, {}), ("후쿠치야마", 135.13, 35.30, {"out": "w"})]},
    "fukuoka": {"at": (130.401, 33.590, 5.5), "loop": None, "marks": [("하카타역", 130.4205, 33.5897)], "zones": [
        ("텐진·다이묘", 130.3965, 33.5885, {}), ("게고·아카사카", 130.3890, 33.5835, {"left": 1}), ("하카타", 130.4085, 33.5965, {})]},
    "nagoya": {"at": (136.932, 35.150, 11), "loop": None, "marks": [("나고야역", 136.8830, 35.1707)], "zones": [
        ("오스", 136.9020, 35.1600, {}), ("우에다", 136.9790, 35.1330, {"left": 1})]},
}
FRAME = box(-10, -10, 1010, 1010)
BIG = {"tokyo", "nagoya"}  # 넓게 보는 도시는 작은 길과 공원을 덜 그린다


def fetch(raw: Path) -> None:
    out = {}
    for k, c in CITY.items():
        x, y, km = c["at"]
        dy = km / 2 / 111 * 1.04
        dx = dy / math.cos(math.radians(y))
        b = f"{y - dy:.5f},{x - dx:.5f},{y + dy:.5f},{x + dx:.5f}"
        q = (f'[out:json][timeout:120];(way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"]({b});'
             f'way["railway"~"^(rail|subway)$"]["service"!~"."]({b});way["natural"="coastline"]({b});'
             f'way["natural"="water"]({b});relation["natural"="water"]({b});way["waterway"~"^(river|canal)$"]({b});'
             f'way["leisure"~"^(park|garden)$"]({b});relation["leisure"="park"]({b}););out geom qt;')
        for t in range(5):
            try:
                r = urllib.request.Request("https://overpass-api.de/api/interpreter", data=urllib.parse.urlencode({"data": q}).encode(),
                                           headers={"User-Agent": "kirakira-jp.shop store map (one-time)"})
                els = json.load(urllib.request.urlopen(r, timeout=180))["elements"]
                break
            except Exception as e:  # 붐비면 잠시 뒤 다시
                print(k, e)
                time.sleep(30)
        else:
            raise SystemExit(f"{k} 자료를 받지 못했습니다.")
        out[k] = {"at": [x, y, km], "els": [compact(e, x, y, km) for e in els]}
        out[k]["els"] = [s for e in out[k]["els"] for s in e]
        print(k, len(out[k]["els"]))
        time.sleep(8)
    raw.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def compact(e: dict, x: float, y: float, km: float) -> list:
    """OSM 요소 → [종류, 관계 안의 역할, 이름, [[x, y], ...]] (화면 1000칸 좌표)"""
    t = e.get("tags", {})
    road = {"motorway": "m", "trunk": "a", "primary": "a", "secondary": "b", "tertiary": "c"}
    if t.get("highway") in road and not t.get("natural") and not t.get("leisure"):
        c = road[t["highway"]]
    elif t.get("railway") in ("rail", "subway"):
        c = "u" if t["railway"] == "subway" or t.get("tunnel") == "yes" else "r"
    else:
        c = "k" if t.get("natural") == "coastline" else "w" if t.get("natural") == "water" else "l" if t.get("waterway") else "p"
    s, cx = 1000 / km, math.cos(math.radians(y)) * 111.32
    pr = lambda g: [[round(500 + (q["lon"] - x) * cx * s, 1), round(500 - (q["lat"] - y) * 110.95 * s, 1)] for q in g if q]
    if e["type"] == "way":
        return [[c, "", t.get("name", ""), pr(e.get("geometry") or [])]]
    return [[c, (m.get("role") or "outer")[:1], t.get("name", ""), pr(m["geometry"])] for m in e.get("members", []) if m.get("geometry")]


def lines(g):
    return [g] if g.geom_type == "LineString" else [y for x in getattr(g, "geoms", []) for y in lines(x)]


def polys(g):
    return [g] if g.geom_type == "Polygon" else [y for x in getattr(g, "geoms", []) for y in polys(x)]


def path(ps, close=False) -> str:
    o, px, py = "", None, None
    n = 0
    for x, y in ((round(a), round(b)) for a, b in ps):
        if px is None:
            o = f"M{x} {y}l"
        elif (x, y) != (px, py):
            dx, dy = x - px, y - py
            o += ("" if n == 0 or dx < 0 else " ") + str(dx) + ("" if dy < 0 else " ") + str(dy)
            n += 1
        px, py = x, y
    return o + ("z" if close else "") if n else ""


def stroke(els, kinds, tol, minlen, want=lambda n: True) -> str:
    s = [LineString(p) for c, _, n, p in els if c in kinds and want(n) and len({tuple(q) for q in p}) > 1]
    if not s:
        return ""
    m = linemerge(unary_union(s)).intersection(FRAME)
    return "".join(path(l.simplify(tol).coords) for l in lines(m) if l.length >= minlen)


def loop_line(els, name) -> str:
    """순환선은 상하행선이 여러 가닥이라, 두껍게 합친 뒤 고리의 가운데만 남겨 한 줄로 매끈하게 그린다."""
    s = [LineString(p) for c, _, n, p in els if c in "ru" and name in n and "貨物" not in n and len({tuple(q) for q in p}) > 1]
    band = unary_union([l.buffer(5) for l in s]).buffer(7).buffer(-9.5)
    return "".join(path(x.simplify(.6).exterior.coords, True) + "".join(path(h.coords, True) for h in x.simplify(.6).interiors if Polygon(h).area > 400)
                   for x in polys(band.intersection(FRAME)) if x.area > 60)


def fill(els, kind, minarea, tol) -> str:
    whole = [Polygon(p).buffer(0) for c, r, _, p in els if c == kind and not r and len(p) > 3 and p[0] == p[-1]]
    ring = [LineString(p) for c, r, _, p in els if c == kind and r == "o" and len(p) > 1]
    if ring:
        whole += list(polygonize(unary_union(ring)))
    u = unary_union([x for x in whole if x.area > 1]).buffer(.6).buffer(-.6).intersection(FRAME).simplify(tol)
    return "".join(path(x.exterior.coords, True) + "".join(path(h.coords, True) for h in x.interiors if Polygon(h).area > minarea) for x in polys(u) if x.area > minarea)


def sea(els) -> str:
    """해안선은 진행 방향의 오른쪽이 바다다."""
    s = [LineString(p) for c, _, _, p in els if c == "k" and len(p) > 1]
    if not s:
        return ""
    out = []
    for part in polygonize(unary_union([unary_union(s).intersection(FRAME), FRAME.exterior])):
        score = 0.0
        for l in s:
            for a, b in zip(l.coords, l.coords[1:]):
                n = math.dist(a, b)
                if n < 2:
                    continue
                mx, my, ox, oy = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -(b[1] - a[1]) / n * .7, (b[0] - a[0]) / n * .7
                score += n * (part.contains(Point(mx + ox, my + oy)) - part.contains(Point(mx - ox, my - oy)))
        if score > 0:
            out.append(part)
    return "".join(path(x.exterior.coords, True) + "".join(path(h.coords, True) for h in x.interiors) for x in polys(unary_union(out).simplify(.8)) if x.area > 40) if out else ""


def svg(k: str, els: list) -> str:
    big, loop = k in BIG, CITY[k]["loop"]
    in_loop = lambda n: bool(loop) and loop[0] in n and "貨物" not in n
    line = lambda d, col, w, x="": f'<path d="{d}" stroke="{col}" stroke-width="{w}"{x}/>' if d else ""
    area = lambda d, col: f'<path d="{d}" fill="{col}" stroke="none" fill-rule="evenodd"/>' if d else ""
    body = (area(sea(els), "#122B3C") + area(fill(els, "p", 60 if big else 40, 1), "#1F3428") + area(fill(els, "w", 30, .8), "#122B3C")
            + line(stroke(els, "l", 1.2, 25), "#122B3C", 3)
            + ("" if k == "tokyo" else line(stroke(els, "c", 1.5, 18), "#2B2B31", 2))
            + line(stroke(els, "b", 1.5, 14), "#36363D", 2.8) + line(stroke(els, "a", 1.3, 10), "#484852", 3.8) + line(stroke(els, "m", 1.3, 10), "#5E5E6A", 4.6)
            + line(stroke(els, "r", 1.3, 25, lambda n: not in_loop(n)), "#777784", 1.5, ' stroke-dasharray="7 5"'))
    if loop:
        d = loop_line(els, loop[0])
        body += f'<path d="{d}" fill="none" stroke="#17171A" stroke-width="9"/><path d="{d}" fill="#F2F2F5" stroke="none" fill-rule="evenodd"/>'
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none" stroke-linejoin="round" stroke-linecap="round">'
            "<!-- Map data (c) OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright -->"
            f'<path d="M0 0h1000v1000H0z" fill="#17171A" stroke="none"/>{body}</svg>\n')


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", type=Path, required=True)
    ap.add_argument("--fetch", action="store_true")
    a = ap.parse_args()
    if a.fetch:
        fetch(a.raw)
    raw = json.loads(a.raw.read_text(encoding="utf-8"))
    sm_path = DATA / "store_map.json"
    sm = json.loads(sm_path.read_text(encoding="utf-8"))
    (DATA / "citymap").mkdir(exist_ok=True)
    for k, c in CITY.items():
        x, y, km = c["at"]
        rx, ry, rkm = raw[k]["at"]
        cx = math.cos(math.radians(y)) * 111.32
        ox, oy, z = (rx - x) * cx / km * 1000, -(ry - y) * 110.95 / km * 1000, rkm / km  # 받은 뒤 화면 가운데를 조금 옮긴 경우
        els = [[t, r, n, [((px - 500) * z + 500 + ox, (py - 500) * z + 500 + oy) for px, py in p]] for t, r, n, p in raw[k]["els"]]
        s = svg(k, els)
        (DATA / "citymap" / f"{k}.svg").write_text(s, encoding="utf-8")
        at = lambda lo, la: (50 + (lo - x) * cx / km * 100, 50 - (la - y) * 110.95 / km * 100)
        o = sm["cities"][k]
        for old in ("land", "line", "rails"):
            o.pop(old, None)
        o["zones"] = []
        for name, lo, la, opt in c["zones"]:
            if opt.get("out"):
                o["zones"].append({"n": name, "out": opt["out"]})
                continue
            px, py = at(lo, la)
            mx, my = opt.get("move", (0, 0))
            o["zones"].append({"n": name, "x": round(px + mx, 1), "y": round(py + my, 1), **({"left": 1} if opt.get("left") else {})})
        tag = [(n, lo, la, 1) for n, lo, la in c["marks"]] + ([(c["loop"][1], *c["loop"][2], 0)] if c["loop"] else [])
        o["tags"] = [{"n": n, "x": round(at(lo, la)[0], 1), "y": round(at(lo, la)[1], 1), **({"dot": 1} if dot else {})} for n, lo, la, dot in tag]
        print(k, len(s) // 1024, "KB")
    sm_path.write_text(json.dumps(sm, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
