// 매장 지도의 일본 전체 모양과 도시 위치(data/store_map.json)를 만든다. 도시를 더하거나 옮길 때만 실행한다.
//   mkdir /tmp/geo && cd /tmp/geo && npm i jpn-atlas@1.0.2 topojson-client@3 topojson-simplify@3 d3-geo@3
//   NODE_PATH=/tmp/geo/node_modules node scripts/make_store_map.js
// 지형 자료: jpn-atlas 1.0.2 (BSD-3-Clause, Copyright (c) 2018 Dan Henri) / 원자료 国土地理院 地球地図日本
const fs = require('fs'), path = require('path');
const topo = require('topojson-client'), simp = require('topojson-simplify'), d3 = require('d3-geo');
const T = JSON.parse(fs.readFileSync(require.resolve('jpn-atlas/japan/japan.json')));
const P = d3.geoPath();
// jpn-atlas는 이미 투영된 좌표라 같은 투영을 맞춰 쓴다 (도쿄 23구 중심으로 맞춤, 오차 약 0.5km)
const pr = d3.geoAzimuthalEqualArea().rotate([-138.5, -35.7]).scale(1700).translate([433.14, 311.35]);
const r = (s, p) => (s || '').replace(/-?\d+\.\d+/g, v => String(+(+v).toFixed(p)));

const V = [208, 128, 322, 322];
const jp = topo.feature(simp.simplify(simp.presimplify(T), 0.9), T.objects.country);
const polys = [];
(function walk(x) {
  if (x.type === 'FeatureCollection') x.features.forEach(walk);
  else if (x.type === 'Feature') walk(x.geometry);
  else if (x.type === 'GeometryCollection') x.geometries.forEach(walk);
  else if (x.type === 'MultiPolygon') x.coordinates.forEach(c => polys.push(c));
  else if (x.type === 'Polygon') polys.push(x.coordinates);
})(jp);
const seen = c => { const b = P.bounds({type: 'Polygon', coordinates: c}); return b[1][0] > V[0] && b[0][0] < V[0] + V[2] && b[1][1] > V[1] && b[0][1] < V[1] + V[3]; };
const land = r(P({type: 'MultiPolygon', coordinates: polys.filter(c => Math.abs(P.area({type: 'Polygon', coordinates: c})) > 2.2 && seen(c))}), 1);

// at: 전체 지도에서의 위치 · nudge: 숫자와 이름이 겹치지 않게 옮기는 값(%) · left: 이름을 왼쪽에 쓰는 도시
// 동네 위치와 도시별 지도는 이어서 scripts/make_city_maps.py가 채운다.
const CITY = {
  tokyo: {ko: '도쿄', sub: '근교 포함', at: [139.74, 35.69], nudge: [0.5, -6]},
  osaka: {ko: '오사카', at: [135.50, 34.69], nudge: [-0.5, 6.5]},
  kyoto: {ko: '교토', at: [135.76, 35.01], nudge: [-2.5, -3.5], left: true},
  fukuoka: {ko: '후쿠오카', at: [130.40, 33.59]},
  nagoya: {ko: '나고야', at: [136.91, 35.16], nudge: [1.5, 1.5]},
};
const out = {credit: '国土地理院 地球地図日本', license: 'jpn-atlas 1.0.2, BSD-3-Clause, Copyright (c) 2018 Dan Henri', view: V, land, cities: {}};
for (const id in CITY) {
  const c = CITY[id], a = pr(c.at), n = c.nudge || [0, 0];
  out.cities[id] = Object.assign({ko: c.ko}, c.sub ? {sub: c.sub} : {}, c.left ? {left: 1} : {},
    {x: +((a[0] - V[0]) / V[2] * 100 + n[0]).toFixed(1), y: +((a[1] - V[1]) / V[3] * 100 + n[1]).toFixed(1), to: a.map(v => +v.toFixed(2))});
}
fs.writeFileSync(path.join(__dirname, '..', 'data', 'store_map.json'), JSON.stringify(out) + '\n');
console.log('data/store_map.json', JSON.stringify(out).length, '글자');
