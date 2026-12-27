/* 첫 방문 인트로(12/27). 노을 진 도쿄 풍경이 KIRAKIRA 글자 안에 담기고, 글자가 머리의 로고 자리로 들어간다.
   모두 코드로 직접 그린다(사진·외부 그림·소리 없음). 켜는 조건은 template.html 머리의 짧은 코드가 정한다. */
(function () {
  var API = window.__jpIntro = window.__jpIntro || {}, root = document.documentElement;
  var END = 5000, NIGHT = [11, 9, 24], done = false, t0 = 0, held = 0, W, H, D, L, S, box, cv, c, cap, skip;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function out(x) { return 1 - Math.pow(1 - x, 3); }
  function io(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function mix(a, b, x) { return a + (b - a) * x; }
  function rnd(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function rgb(a, b, x) { return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(mix(a[i], b[i], x)); }).join(',') + ')'; }

  /* ---- 글자: 높이 100, KIRA 한 덩어리 너비 316 ---- */
  var KIRA = [
    'M0 0H27V37L51 0H84L51 48 86 100H54L27 60V100H0Z',
    'M94 0H121V100H94Z',
    'M129 0H173C197 0 210 13 210 33 210 48 203 58 190 63L213 100H182L163 67H156V100H129ZM156 22V46H170C178 46 183 42 183 34 183 26 178 22 170 22Z',
    'M253 0H283L316 100H287L281 80H254L248 100H220ZM268 30L260 59H275Z'
  ].join('');
  var P = window.Path2D ? new Path2D(KIRA) : null;

  function layer(w, h, f) { var k = document.createElement('canvas'); k.width = Math.ceil(w * D); k.height = Math.ceil(h * D); var g = k.getContext('2d'); g.scale(D, D); f(g); return { k: k, w: w, h: h }; }
  function grad(g, y0, y1, st) { var q = g.createLinearGradient(0, y0, 0, y1); st.forEach(function (s) { q.addColorStop(s[0], s[1]); }); return q; }
  function glow(g, x, y, r, col, a) { var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(' + col + ',' + a + ')'); q.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }

  /* 건물 한 줄. o: 바닥 y, 높이 범위, 너비 범위, 색, 창문 확률 */
  function city(g, w, o, r) {
    for (var x = -20; x < w + 20;) {
      var bw = mix(o.bw[0], o.bw[1], r()), bh = mix(o.bh[0], o.bh[1], Math.pow(r(), 1.5)), y = o.y - bh;
      g.fillStyle = grad(g, y, o.y, [[0, o.c[0]], [1, o.c[1]]]); g.fillRect(x, y, bw + 1, H * 1.3 - y);
      g.fillStyle = 'rgba(255,170,130,' + o.rim + ')'; g.fillRect(x + bw - 1.5, y, 1.5, bh); g.fillRect(x, y, bw, 1);
      g.fillStyle = o.c[0];
      if (o.roof && r() > .45) { var q = x + bw * (.2 + r() * .4), n = r(); if (n > .6) { g.fillRect(q, y - 9, 14, 9); g.fillRect(q + 2, y - 12, 10, 3); } else { g.fillRect(q, y - 16 - n * 14, 1.6, 30); g.fillRect(q - 4, y - 10 - n * 14, 9, 1.2); } }
      for (var wy = y + 8; wy < o.y + 40; wy += o.wy) for (var wx = x + 5; wx < x + bw - o.ws - 3; wx += o.wx) if (r() < o.win) { g.fillStyle = ['rgba(255,214,150,', 'rgba(255,176,120,', 'rgba(255,240,214,', 'rgba(255,150,170,'][Math.floor(r() * 4)] + (.45 + r() * .5) + ')'; g.fillRect(wx, wy, o.ws, o.wh); }
      x += bw + (r() > .8 ? 5 : 0);
    }
  }
  function tower(g, x, base, h) { // 철탑
    var w = h * .17, y = function (p) { return base - h * p; }, hw = function (p) { return w * (Math.pow(1 - p, 2.1) * .92 + .055); };
    g.lineCap = 'round'; g.strokeStyle = '#FF7A55'; g.lineWidth = Math.max(1.3, h * .009);
    [-1, 1].forEach(function (s) { g.beginPath(); for (var p = 0; p <= .86; p += .02) g.lineTo(x + s * hw(p), y(p)); g.stroke(); });
    g.lineWidth = Math.max(.7, h * .0045);
    for (var p = .02; p < .84;) { var n = p + .028 + (1 - p) * .034; g.beginPath(); g.moveTo(x - hw(p), y(p)); g.lineTo(x + hw(n), y(n)); g.moveTo(x + hw(p), y(p)); g.lineTo(x - hw(n), y(n)); g.moveTo(x - hw(n), y(n)); g.lineTo(x + hw(n), y(n)); g.stroke(); p = n; }
    g.fillStyle = '#FFE3BE'; g.fillRect(x - hw(.42) - 5, y(.44), hw(.42) * 2 + 10, h * .036); g.fillRect(x - hw(.68) - 3, y(.695), hw(.68) * 2 + 6, h * .02);
    g.fillStyle = '#FF7A55'; g.fillRect(x - .9, y(1), 1.8, h * .16);
  }
  function sign(txt, col, s) { // 세로 간판
    var n = txt.length, w = s * 1.7, h = s * 1.16 * n + s * .7, pad = s;
    var q = layer(w + pad * 2, h + pad * 2, function (g) {
      g.translate(pad, pad); g.shadowColor = 'rgb(' + col + ')'; g.shadowBlur = s * .9 * D; g.fillStyle = 'rgba(24,10,40,.94)'; g.strokeStyle = 'rgb(' + col + ')'; g.lineWidth = Math.max(1.6, s * .09);
      g.beginPath(); g.rect(0, 0, w, h); g.fill(); g.stroke(); g.shadowBlur = s * .55 * D; g.fillStyle = '#FFF3E6'; g.font = '700 ' + s + 'px "Hiragino Sans","Apple SD Gothic Neo","Noto Sans JP","Noto Sans CJK JP","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (var i = 0; i < n; i++) g.fillText(txt[i], w / 2, s * .35 + s * 1.16 * (i + .5));
    }); q.pad = pad; return q;
  }

  function build() {
    W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
    D = Math.min(window.devicePixelRatio || 1, 2); if (W * H * D * D > 4.2e6) D = Math.sqrt(4.2e6 / (W * H));
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    var m = Math.min(W, H), wide = W > H, hz = H * .66, w = W * 1.16, r = rnd(77); S = { hz: hz, m: m, wide: wide };
    L = {};
    L.sky = layer(w, H * 1.2, function (g) {
      g.fillStyle = grad(g, 0, hz + H * .12, [[0, '#150F36'], [.26, '#3B1D61'], [.48, '#8E2F72'], [.66, '#E0526C'], [.82, '#FF8E5E'], [1, '#FFD39A']]); g.fillRect(0, 0, w, H * 1.2);
      for (var i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,' + (.15 + r() * .6) + ')'; var q = r() * 1.3 + .4; g.fillRect(r() * w, r() * r() * H * .4, q, q); }
      var sx = w * .6, sy = hz - m * .06; g.globalCompositeOperation = 'lighter'; glow(g, sx, sy, m * 1.05, '255,96,70', .34); glow(g, sx, sy, m * .5, '255,170,90', .5); g.globalCompositeOperation = 'source-over';
      g.fillStyle = grad(g, sy - m * .15, sy + m * .15, [[0, '#FFF6DA'], [1, '#FFC079']]); g.beginPath(); g.arc(sx, sy, m * .15, 0, 7); g.fill();
      for (i = 0; i < 26; i++) { var cx = r() * w, cy = mix(H * .2, hz - m * .04, r()), cw = m * (.18 + r() * .5), ch = m * (.006 + r() * .016); g.fillStyle = cy > hz - H * .22 ? 'rgba(255,214,170,' + (.16 + r() * .24) + ')' : 'rgba(255,120,140,' + (.1 + r() * .2) + ')'; g.beginPath(); g.ellipse(cx, cy, cw, ch, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + cw * .3, cy - ch * 1.4, cw * .5, ch * .8, 0, 0, 7); g.fill(); }
    });
    L.fuji = layer(w, H * 1.2, function (g) {
      var x = w * (wide ? .3 : .27), b = hz + 4, h = m * (wide ? .3 : .27), k = h * 1.9, y = b - h, u = h * .085;
      g.fillStyle = grad(g, y, b, [[0, '#6E3475'], [1, '#D8647A']]); g.beginPath(); g.moveTo(x - k, b); g.quadraticCurveTo(x - k * .32, b - h * .34, x - u, y); g.lineTo(x - u * .3, y + 2.5); g.lineTo(x + u * .4, y); g.lineTo(x + u, y + 1); g.quadraticCurveTo(x + k * .32, b - h * .34, x + k, b); g.fill();
      g.fillStyle = 'rgba(255,226,214,.92)'; g.beginPath(); g.moveTo(x - u, y); g.lineTo(x - u * .3, y + 2.5); g.lineTo(x + u * .4, y); g.lineTo(x + u, y + 1);
      [[2.6, .24], [1.9, .19], [1.35, .31], [.7, .2], [.1, .29], [-.6, .19], [-1.2, .3], [-1.9, .19], [-2.6, .24]].forEach(function (q) { g.lineTo(x + u * q[0], y + h * q[1]); }); g.closePath(); g.fill();
      g.fillStyle = grad(g, b - h * .5, b, [[0, 'rgba(255,170,130,0)'], [1, 'rgba(255,180,135,.75)']]); g.fillRect(x - k, b - h * .5, k * 2, h * .5);
    });
    L.far = layer(w, H * 1.2, function (g) {
      city(g, w, { y: hz + H * .05, bw: [m * .03, m * .085], bh: [H * .03, H * .12], c: ['#93406F', '#C75B74'], rim: .35, win: .1, wx: 6, wy: 8, ws: 2, wh: 2.4 }, r);
      g.fillStyle = grad(g, hz - H * .04, hz + H * .06, [[0, 'rgba(255,170,120,0)'], [1, 'rgba(255,150,120,.5)']]); g.fillRect(0, hz - H * .04, w, H * .1);
    });
    L.tower = layer(m * .3, H, function (g) { var h = m * (wide ? .52 : .62); glow(g, m * .15, H * .9 - h * .3, m * .15, '255,120,80', .4); tower(g, m * .15, H * .9, h); });
    L.mid = layer(w, H * 1.3, function (g) { city(g, w, { y: hz + H * .15, bw: [m * .07, m * .17], bh: [H * .06, H * .2], c: ['#351A50', '#4C2159'], rim: .28, roof: 1, win: .38, wx: 8, wy: 11, ws: 3.6, wh: 4.6 }, r); });
    L.near = layer(w * 1.1, H * 1.4, function (g) {
      var ww = w * 1.1, a = wide ? .21 : .3;
      function b(x, bw, y) { g.fillStyle = grad(g, y, H * 1.1, [[0, '#1B0F35'], [1, '#0F0822']]); g.fillRect(x, y, bw, H * 1.4 - y); g.fillStyle = 'rgba(255,150,130,.35)'; g.fillRect(x, y, bw, 1.4); for (var wy = y + 14; wy < H * 1.2; wy += 20) for (var wx = x + 9; wx < x + bw - 12; wx += 14) if (r() < .34) { g.fillStyle = r() > .5 ? 'rgba(255,205,140,.78)' : 'rgba(255,150,160,.5)'; g.fillRect(wx, wy, 7, 10); } }
      b(-10, ww * a + 10, H * .4); b(ww * a - 2, ww * .09, H * .62); b(ww * (1 - a), ww * a + 10, H * .47); b(ww * (1 - a - .1), ww * .1 + 2, H * .69);
      g.fillStyle = '#120A26'; g.fillRect(ww * a * .3, H * .4 - 22, 34, 22); g.fillRect(ww * a * .3 + 4, H * .4 - 28, 26, 6);
      g.fillRect(ww * (1 - a * .5), H * .47 - 46, 2.4, 46); g.fillRect(ww * (1 - a * .5) - 9, H * .47 - 36, 20, 2); g.fillRect(ww * (1 - a * .5) - 6, H * .47 - 28, 14, 2);
      // 전깃줄
      g.strokeStyle = 'rgba(13,7,28,.9)'; g.lineWidth = 1.4; for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(ww * a * .9, H * (.43 + i * .014)); g.quadraticCurveTo(ww * .5, H * (.56 + i * .022), ww * (1 - a * .95), H * (.49 + i * .013)); g.stroke(); }
      // 고가 철길
      var y = H * .84; g.fillStyle = '#0C0720'; g.fillRect(0, y, ww, H * .038); g.fillStyle = 'rgba(255,150,130,.4)'; g.fillRect(0, y, ww, 1.4); g.fillStyle = '#0C0720'; for (i = 0; i < 9; i++) g.fillRect(ww * (i + .3) / 9, y, m * .035, H * .5);
      g.fillStyle = grad(g, y + H * .038, H * 1.05, [[0, 'rgba(10,6,24,.72)'], [1, 'rgba(10,6,24,.96)']]); g.fillRect(0, y + H * .038, ww, H * .6);
    });
    var tw = m * 1.5, th = Math.max(15, H * .032);
    L.train = layer(tw, th, function (g) { for (var i = 0; i < 5; i++) { var x = tw / 5 * i; g.fillStyle = '#F1E6E0'; g.fillRect(x + 1, 0, tw / 5 - 2, th); g.fillStyle = '#C0101E'; g.fillRect(x + 1, th * .72, tw / 5 - 2, th * .12); for (var j = 0; j < 6; j++) { g.fillStyle = j % 3 === 2 ? '#CDBFC4' : '#FFD98F'; g.fillRect(x + 6 + j * (tw / 5 - 10) / 6, th * .2, (tw / 5 - 10) / 6 - 3, th * .42); } } });
    var s = Math.max(15, m * (wide ? .036 : .05));
    L.signs = [[sign('古着', '255,92,120', s * 1.25), .015, .47, 750], [sign('デニム', '255,170,80', s), .075, .5, 1000], [sign('靴', '255,214,120', s * 1.2), .885, .54, 900], [sign('かばん', '255,110,170', s), .945, .57, 1200]];
    if (!wide) { L.signs[0][1] = .025; L.signs[1][1] = .148; L.signs[2][1] = .775; L.signs[3][1] = .895; }
    L.bok = []; for (var i = 0; i < 22; i++) L.bok.push([r(), .9 + r() * .1, m * (.008 + r() * .02), ['255,190,110', '255,90,90', '255,236,200'][Math.floor(r() * 3)], .2 + r() * .4, r() > .5 ? 1 : -1]);
    // 글자 자리: 세로 화면은 두 줄, 가로 화면은 한 줄
    var u = wide ? Math.min(W * .74 / 644, H * .3 / 100) : Math.min(W * .8 / 316, H * .2 / 100), g = 12 * u;
    S.u = u; S.w = wide ? [[W / 2 - 322 * u, H * .46 - 50 * u], [W / 2 + 6 * u, H * .46 - 50 * u]] : [[W / 2 - 158 * u, H * .44 - 100 * u - g / 2], [W / 2 - 158 * u, H * .44 + g / 2]];
    var by = S.w[1][1] + 100 * u; cap.style.top = Math.round(by + Math.max(24, m * .06)) + 'px';
    // 확대의 중심: 첫 글자 I 의 기둥 가운데가 화면 가운데에 오도록
    S.z = Math.max(W / (27 * u), H / (100 * u)) * 1.25; var px = S.w[0][0] + 107.5 * u, py = S.w[0][1] + 50 * u;
    S.qx = (px * S.z - W / 2) / (S.z - 1); S.qy = (py * S.z - H / 2) / (S.z - 1);
  }
  function put(q, x, y) { c.drawImage(q.k, x, y, q.w, q.h); }

  function scene(t) {
    var e = out(seg(t, 0, 3000)), p = t / END, dy = (1 - e) * H, w = W * 1.16, x0 = -(w - W) / 2;
    c.save(); var z = mix(1.1, 1, e); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
    put(L.sky, x0 + p * 6, -H * .02 + dy * .03);
    var a = seg(t, 100, 3600), ax = mix(-.1, 1.02, a) * W, ay = mix(.34, .12, a) * H; // 비행기
    var tr = c.createLinearGradient(ax - S.m * .5, 0, ax, 0); tr.addColorStop(0, 'rgba(255,230,220,0)'); tr.addColorStop(1, 'rgba(255,240,230,.75)');
    var an = Math.atan2(-.22 * H, 1.12 * W); c.save(); c.translate(ax, ay); c.rotate(an); c.fillStyle = tr; c.beginPath(); c.moveTo(-S.m * .5, 0); c.lineTo(-10, -1.1); c.lineTo(-10, 1.1); c.fill();
    c.fillStyle = '#FFF6EE'; c.beginPath(); c.moveTo(9, 0); c.lineTo(5, -1.6); c.lineTo(-9, -1.4); c.lineTo(-12, -5); c.lineTo(-14, -5); c.lineTo(-12.5, 0); c.lineTo(-9, 1.4); c.lineTo(5, 1.5); c.fill(); c.beginPath(); c.moveTo(2, 0); c.lineTo(-5, 7); c.lineTo(-7.5, 7); c.lineTo(-3, 0); c.fill();
    if (t % 700 < 160) { c.fillStyle = '#FF5A5A'; c.beginPath(); c.arc(-6, 7, 2, 0, 7); c.fill(); } c.restore();
    put(L.fuji, x0 + p * 2, dy * .05);
    put(L.far, x0 - p * 6, dy * .09);
    put(L.tower, W * (S.wide ? .7 : .62) - p * 9, S.hz + H * .06 - H * .9 + dy * .13);
    put(L.mid, x0 - p * 16, dy * .18);
    var nx = -(L.near.w - W) / 2 - p * 34 + 17, ny = dy * .42;
    put(L.near, nx, ny);
    put(L.train, mix(W * 1.05, -L.train.w * .75, seg(t, 300, 4300)), H * .84 - L.train.h + ny + 1);
    L.signs.forEach(function (q) { var d = t - q[3], on = d < 0 ? .16 : d < 70 ? 1 : d < 130 ? .25 : d < 190 ? .9 : d < 240 ? .4 : 1; c.globalAlpha = on; put(q[0], nx + (L.near.w - W) / 2 + q[1] * W - q[0].pad, H * q[2] + ny - q[0].pad); }); c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter'; L.bok.forEach(function (b) { var bx = ((b[0] + b[5] * t * .00006 + 2) % 1) * W; c.fillStyle = 'rgba(' + b[3] + ',' + b[4] + ')'; c.beginPath(); c.arc(bx, b[1] * H + ny * .6, b[2], 0, 7); c.fill(); });
    c.globalCompositeOperation = 'source-over'; c.restore();
  }
  function star(x, y, r, a) { c.save(); c.translate(x, y); c.globalAlpha = a; c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, r * 1.1, '255,225,190', .55); c.fillStyle = '#fff'; c.beginPath(); for (var i = 0; i < 8; i++) { var q = i % 2 ? r * .1 : r, n = i * Math.PI / 4; c.lineTo(Math.cos(n) * q, Math.sin(n) * q); } c.fill(); c.restore(); }

  function draw(t) {
    c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    var fly = seg(t, 4220, 4740), f = io(fly), white = io(seg(t, 3900, 4350)), k = seg(t, 1900, 3250);
    if (white < 1) scene(t);
    if (k > 0 && P) {
      var s = Math.pow(S.z, 1 - (1 - Math.pow(1 - k, 2.6))), all = new Path2D(), pos = [];
      S.w.forEach(function (w, i) {
        var u = S.u * s, x = S.qx + (w[0] - S.qx) * s, y = S.qy + (w[1] - S.qy) * s, g = S.g && S.g[i];
        if (fly > 0 && g) { var fx = i && !S.wide ? io(clamp(fly * 1.5)) : f; x = mix(x, g[0], fx); y = mix(y, g[1], i && !S.wide ? io(clamp(fly * 1.5 - .5)) : f); u = mix(u, g[2], i && !S.wide ? io(clamp(fly * 1.35)) : f); }
        pos.push([x, y, u]); all.addPath(P, new DOMMatrix([u, 0, 0, u, x, y]));
      });
      var bg = new Path2D(all); bg.rect(-2, -2, W + 4, H + 4);
      c.globalAlpha = 1 - seg(t, 4700, END); c.fillStyle = rgb(NIGHT, [255, 255, 255], white); c.fill(bg, 'evenodd');
      if (white > 0) { c.globalAlpha = white * (1 - seg(t, 4780, END - 40)); pos.forEach(function (q, i) { c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[2]); c.fillStyle = i ? S.red || '#C0101E' : '#1C1C1E'; c.fill(P, 'evenodd'); c.restore(); }); }
      c.globalAlpha = 1;
      if (fly === 0) (S.wide ? [[0, 62, 4, 3150], [1, 300, 6, 3300], [0, 262, 92, 3450], [1, 108, 60, 3560]] : [[0, 300, 4, 3150], [1, 16, 6, 3300], [1, 268, 92, 3450], [0, 100, 88, 3560]]).forEach(function (q) { var a = seg(t, q[3], q[3] + 620); if (a > 0 && a < 1) { var o = pos[q[0]]; star(o[0] + q[1] * o[2], o[1] + q[2] * o[2], S.m * .075 * Math.sin(a * Math.PI), Math.sin(a * Math.PI) * (1 - white)); } });
    }
    var dark = 1 - seg(t, 0, 450); if (dark > 0) { c.globalAlpha = dark; c.fillStyle = rgb(NIGHT, NIGHT, 0); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    var ca = out(seg(t, 2850, 3350)) * (1 - seg(t, 3850, 4100)); cap.style.opacity = ca; cap.style.transform = 'translateY(' + (1 - out(seg(t, 2850, 3350))) * 12 + 'px)';
    if (t > 3850) { skip.style.opacity = 0; skip.style.pointerEvents = 'none'; }
  }
  /* 머리의 로고 자리. KIRA 두 덩어리의 위치와 크기 */
  function goal() {
    var lg = document.querySelector('header.top .logo span'), i = lg && lg.querySelector('i'); if (!i) return;
    S.red = getComputedStyle(i).color; var r = document.createRange(); r.selectNode(lg.firstChild); var fs = parseFloat(getComputedStyle(lg).fontSize);
    S.g = [r.getBoundingClientRect(), i.getBoundingClientRect()].map(function (b) { var h = fs * .73, u = b.width / 316; return [b.left, b.top + (b.height - h) / 2, u]; });
  }
  function finish() {
    if (done) return; done = true; API.done = true;
    window.removeEventListener('resize', onSize); box.style.transition = 'opacity .22s'; box.style.opacity = 0; root.classList.remove('intro-logo');
    setTimeout(function () { box.remove(); }, 240); window.dispatchEvent(new Event('jp-intro-end'));
  }
  function onSize() { if (!done && Math.abs(window.innerWidth - W) > 1) { build(); S.g = null; } }
  function loop(now) {
    if (done) return; if (!t0) t0 = now; var t = now - t0;
    if (held && now - held > 400) { t0 += now - held - 16; t = now - t0; } held = now; // 다른 탭에 갔다 오면 이어서
    if (t > 3700 && !S.g) goal();
    if (t >= END) { finish(); return; }
    if (t > 4760) root.classList.remove('intro-logo'); // 진짜 로고로 바뀐다
    draw(t); requestAnimationFrame(loop);
  }
  function start() {
    if (done || !P || !P.addPath || !window.DOMMatrix) { root.classList.remove('intro-on'); API.done = true; window.dispatchEvent(new Event('jp-intro-end')); return; }
    box = document.createElement('div'); box.id = 'intro'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', '키라키라 시작 화면');
    box.innerHTML = '<canvas aria-hidden="true"></canvas><p><span class="ib">일본에서 사면</span> <span class="ib">얼마나 아낄까요?</span></p><button type="button">건너뛰기</button>';
    cv = box.firstChild; c = cv.getContext('2d'); cap = box.querySelector('p'); skip = box.querySelector('button'); document.body.appendChild(box);
    build(); cap.style.opacity = 0;
    box.addEventListener('click', finish); // 화면 아무 곳이나 눌러도 바로 들어간다
    ['wheel', 'touchmove'].forEach(function (n) { box.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
    document.addEventListener('keydown', function k(e) { if (done) { document.removeEventListener('keydown', k); return; } if (e.key !== 'Tab' && e.key !== 'Shift') finish(); });
    window.addEventListener('resize', onSize); try { localStorage.setItem('jp_intro', '1'); } catch (e) {}
    API.at = function (t) { done = true; if (t > 3700 && !S.g) goal(); draw(t); }; // 검수용: 그 순간의 그림
    draw(0); root.classList.add('intro-logo'); root.classList.remove('intro-on'); requestAnimationFrame(loop);
  }
  if (API.done) return; // 너무 늦게 도착했으면 틀지 않는다
  if (document.body && document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();
