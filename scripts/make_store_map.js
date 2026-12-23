// 매장 지도에 쓰는 data/store_map.json을 만든다. 도시·동네를 더하거나 옮길 때만 실행한다.
//   mkdir /tmp/geo && cd /tmp/geo && npm i jpn-atlas@1.0.2 topojson-client@3 topojson-simplify@3 d3-geo@3
//   NODE_PATH=/tmp/geo/node_modules node scripts/make_store_map.js
// 지형 자료: jpn-atlas 1.0.2 (BSD-3-Clause, Copyright (c) 2018 Dan Henri) / 원자료 国土地理院 地球地図日本
// 동네·역 위치는 대략적인 위도·경도다.
const fs = require('fs'), path = require('path');
const topo = require('topojson-client'), simp = require('topojson-simplify'), d3 = require('d3-geo');
const T = JSON.parse(fs.readFileSync(require.resolve('jpn-atlas/japan/japan.json')));
const P = d3.geoPath();
const KM = 6371 / 1700; // 자료의 1칸이 몇 km인지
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

// at: 전체 지도에서의 위치 · nudge·move: 숫자와 이름이 겹치지 않게 옮기는 값(%) · box: 확대 화면의 가운데와 너비(km)
// zones: [동네, 경도, 위도, 화면 밖이면 방향] · left: 이름을 숫자 왼쪽에 쓰는 동네
const CITY = {
  tokyo: {ko: '도쿄', sub: '근교 포함', at: [139.74, 35.69], nudge: [3.5, -4.5], box: [139.731, 35.6735, 13], move: {'하라주쿠·오모테산도': [1.5, -3], '시부야': [-2, 2.5], '에비스·나카메구로': [0, 1.5]}, left: ['하라주쿠·오모테산도', '시부야', '신주쿠·요요기', '우에노·아사쿠사'],
    zones: [['하라주쿠·오모테산도', 139.7085, 35.6675], ['시부야', 139.6990, 35.6585], ['에비스·나카메구로', 139.7050, 35.6450], ['우에노·아사쿠사', 139.7770, 35.7110], ['긴자·도쿄역', 139.7660, 35.6755], ['신주쿠·요요기', 139.6985, 35.6870], ['롯폰기', 139.7305, 35.6615], ['지유가오카', 139.6688, 35.6073, 's'], ['오미야', 139.6237, 35.9062, 'n']],
    rails: [['야마노테선', [139.7690, 35.7245], true, [[139.7671,35.6812],[139.7709,35.6918],[139.7731,35.6984],[139.7747,35.7075],[139.7773,35.7138],[139.7782,35.7215],[139.7707,35.7281],[139.7669,35.7320],[139.7608,35.7381],[139.7470,35.7365],[139.7394,35.7334],[139.7281,35.7317],[139.7109,35.7295],[139.7066,35.7212],[139.7038,35.7126],[139.7000,35.7013],[139.7006,35.6896],[139.7020,35.6830],[139.7027,35.6702],[139.7016,35.6580],[139.7101,35.6467],[139.7158,35.6340],[139.7235,35.6264],[139.7284,35.6197],[139.7388,35.6285],[139.7407,35.6355],[139.7476,35.6457],[139.7567,35.6554],[139.7583,35.6663],[139.7630,35.6751]]]]},
  osaka: {ko: '오사카', at: [135.50, 34.69], nudge: [-0.5, 6.5], box: [135.500, 34.680, 8.6], left: ['혼마치·교마치보리', '신사이바시·호리에'],
    zones: [['우메다', 135.4955, 34.7040], ['혼마치·교마치보리', 135.4960, 34.6860], ['신사이바시·호리에', 135.4975, 34.6745], ['난바', 135.5020, 34.6617], ['다니마치', 135.5170, 34.6770]],
    rails: [['오사카 순환선', [135.5265, 34.7095], true, [[135.4959,34.7025],[135.5121,34.7048],[135.5209,34.7051],[135.5341,34.6966],[135.5345,34.6888],[135.5341,34.6805],[135.5329,34.6733],[135.5303,34.6654],[135.5290,34.6588],[135.5234,34.6480],[135.5140,34.6473],[135.5009,34.6500],[135.4927,34.6539],[135.4883,34.6586],[135.4794,34.6657],[135.4621,34.6695],[135.4664,34.6821],[135.4749,34.6884],[135.4864,34.6971]]],
      ['미도스지선', null, false, [[135.5002,34.7335],[135.4978,34.7033],[135.5013,34.6926],[135.4999,34.6824],[135.5005,34.6750],[135.5001,34.6670],[135.4976,34.6556],[135.5060,34.6498],[135.5135,34.6467]]]]},
  kyoto: {ko: '교토', at: [135.76, 35.01], nudge: [-2.5, -3.5], left: true, zones: [['시조·가라스마'], ['기온·히가시야마'], ['후쿠치야마']]},
  fukuoka: {ko: '후쿠오카', at: [130.40, 33.59], zones: [['텐진·다이묘'], ['게고·아카사카'], ['하카타']]},
  nagoya: {ko: '나고야', at: [136.91, 35.16], nudge: [1.5, 1.5], zones: [['오스'], ['우에다']]},
};
const out = {credit: '国土地理院 地球地図日本', license: 'jpn-atlas 1.0.2, BSD-3-Clause, Copyright (c) 2018 Dan Henri', view: V, land, cities: {}};
for (const id in CITY) {
  const c = CITY[id], a = pr(c.at), n = c.nudge || [0, 0];
  const o = out.cities[id] = {ko: c.ko, x: +((a[0] - V[0]) / V[2] * 100 + n[0]).toFixed(1), y: +((a[1] - V[1]) / V[3] * 100 + n[1]).toFixed(1), zones: []};
  if (c.sub) o.sub = c.sub;
  if (c.left === true) o.left = 1;
  if (!c.box) { o.zones = c.zones.map(z => ({n: z[0]})); continue; }
  const m = pr(c.box), h = c.box[2] / KM, x0 = m[0] - h / 2, y0 = m[1] - h / 2, k = 1000 / h;
  const at = l => { const q = pr(l); return [(q[0] - x0) * k, (q[1] - y0) * k]; };
  o.to = [+m[0].toFixed(2), +m[1].toFixed(2)];
  const near = T.objects.municipalities.geometries.filter(g => { const b = P.bounds(topo.feature(T, g)); return b[0][0] < x0 + 1.5 * h && b[1][0] > x0 - .5 * h && b[0][1] < y0 + 1.5 * h && b[1][1] > y0 - .5 * h && b[1][0] - b[0][0] < 40; });
  const clip = d3.geoIdentity().clipExtent([[-60, -60], [1060, 1060]]);
  const mv = d3.geoTransform({point(x, y) { this.stream.point((x - x0) * k, (y - y0) * k); }});
  const PP = d3.geoPath({stream: s => mv.stream(clip.stream(s))});
  o.land = r(PP(topo.merge(T, near)), 0);
  o.line = r(PP(topo.mesh(T, {type: 'GeometryCollection', geometries: near}, (p, q) => p !== q)), 0);
  o.rails = c.rails.map(([name, label, loop, pts]) => { const l = label && at(label); return Object.assign({n: name, d: 'M' + pts.map(p => at(p).map(Math.round).join(' ')).join('L') + (loop ? 'Z' : '')}, l ? {x: +(l[0] / 10).toFixed(1), y: +(l[1] / 10).toFixed(1)} : {}); });
  o.zones = c.zones.map(z => { if (z[3]) return {n: z[0], out: z[3]}; const q = at([z[1], z[2]]), g = (c.move || {})[z[0]] || [0, 0]; return Object.assign({n: z[0], x: +(q[0] / 10 + g[0]).toFixed(1), y: +(q[1] / 10 + g[1]).toFixed(1)}, c.left.includes(z[0]) ? {left: 1} : {}); });
}
fs.writeFileSync(path.join(__dirname, '..', 'data', 'store_map.json'), JSON.stringify(out) + '\n');
console.log('data/store_map.json', JSON.stringify(out).length, '글자');
