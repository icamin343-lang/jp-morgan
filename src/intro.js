/* 첫 방문 인트로(12/27). 건널목 앞의 여행자, 지나가는 전철, 반짝이는 눈(キラッ)이 KIRAKIRA 글자 안에 담기고 머리의 로고 자리로 들어간다.
   모두 코드로 직접 그린다(사진·외부 그림·소리 없음). 켜는 조건은 template.html 머리의 짧은 코드가 정한다. */
(function () {
  var API = window.__jpIntro = window.__jpIntro || {}, root = document.documentElement;
  var END = 5900, NIGHT = [30, 26, 46], done = false, t0 = 0, held = 0, W, H, D, L, S, box, cv, c, cap, skip;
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

var INK = '#1E1A2E', RED = '#D7141F', RED2 = '#9E0F22', CREAM = '#FFF3DC', SKIN = '#FFDDC2', SKIN2 = '#EFAE92', HAIR = '#2B2440', HAIR2 = '#4A3F6B', DEN = '#33497E', DEN2 = '#233360', YEL = '#FFC531';
  function layer(w, h, f) { var k = document.createElement('canvas'); k.width = Math.ceil(w * D); k.height = Math.ceil(h * D); var g = k.getContext('2d'); g.scale(D, D); f(g); return { k: k, w: w, h: h }; }
  /* 먹선이 있는 면 하나 */
  function ink(g, d, fill, lw, line) { var q = typeof d === 'string' ? new Path2D(d) : d; if (fill) { g.fillStyle = fill; g.fill(q); } if (lw) { g.strokeStyle = line || INK; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(q); } }
  function box2(g, x, y, w, h, fill, lw) { g.fillStyle = fill; g.fillRect(x, y, w, h); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'miter'; g.strokeRect(x, y, w, h); } }
  function dots(g, x, y, w, h, gap, r0, r1, col) { g.fillStyle = col; for (var j = 0, yy = y; yy < y + h; yy += gap * .5, j++) { var r = mix(r0, r1, (yy - y) / h); if (r <= .2) continue; for (var xx = x + (j % 2) * gap / 2; xx < x + w; xx += gap) { g.beginPath(); g.arc(xx, yy, r, 0, 7); g.fill(); } } }

  /* ---- 만화 소리 글자 ---- */
  var KANA = {
    'キ': 'M12 36L84 22M4 68L94 52M40 4L60 110', 'ラ': 'M20 14L82 8M8 42L90 36C86 70 64 94 34 110', 'ッ': 'M8 52L15 72M30 48L36 68M60 46C58 74 44 94 22 106',
    'カ': 'M6 36L86 26C84 62 78 92 64 104L50 94M44 4C42 50 30 84 6 108', 'ン': 'M14 18L38 36M10 102C50 94 76 64 90 26'
  };
  function kana(g, txt, x, y, s, tilt, fill, edge) { // s: 글자 높이
    var k = s / 110; g.save(); g.translate(x, y); g.rotate(tilt); g.transform(1, 0, -.12, 1, 0, 0); g.scale(k, k); g.lineCap = 'butt'; g.lineJoin = 'miter'; g.miterLimit = 3;
    [[50, '#fff'], [40, edge], [22, fill]].forEach(function (p) { g.strokeStyle = p[1]; g.lineWidth = p[0]; for (var i = 0; i < txt.length; i++) { g.save(); g.translate(i * 100, (i % 2) * 8); g.stroke(new Path2D(KANA[txt[i]])); g.restore(); } }); g.restore();
  }

  /* ---- 건널목 배경 ---- */
  function cloud(g, x, y, s) {
    var B = [[-150, 0, 46], [-104, -34, 56], [-48, -74, 66], [18, -104, 72], [78, -62, 62], [128, -22, 52], [166, 6, 40], [-10, -30, 80], [60, -10, 70], [-80, 0, 60]];
    g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.rect(-400, -400, 800, 424); g.clip();
    g.fillStyle = '#B9CBE6'; B.forEach(function (b) { g.beginPath(); g.arc(b[0] + 7, b[1] + 11, b[2], 0, 7); g.fill(); });
    g.fillStyle = '#fff'; B.forEach(function (b) { g.beginPath(); g.arc(b[0] - 4, b[1] - 5, b[2] * .93, 0, 7); g.fill(); });
    g.fillStyle = '#DCE6F4'; [[-96, 6, 34], [-22, -14, 44], [58, 6, 40], [116, 12, 28]].forEach(function (b) { g.beginPath(); g.arc(b[0], b[1], b[2], 0, 7); g.fill(); }); g.restore();
  }
  function shop(g, x, y, u) { // 헌 옷 가게. y: 땅
    g.save(); g.translate(x, y); g.scale(u, u); var L1 = 3;
    box2(g, -150, -190, 190, 190, '#E9D3AE', L1); g.fillStyle = '#C9A97F'; g.fillRect(-148, -188, 186, 16); for (var i = 0; i < 6; i++) box2(g, -150 + i * 32, -190, 1, 60, INK);
    ink(g, 'M-172 -186L-146 -244H36L64 -186Z', '#56607F', L1); g.strokeStyle = '#3C4463'; g.lineWidth = 2; for (i = -140; i < 40; i += 15) { g.beginPath(); g.moveTo(i, -242); g.lineTo(i + (i + 50) * .14, -188); g.stroke(); } ink(g, 'M-176 -186H68', null, 7);
    box2(g, -124, -120, 136, 120, '#3A3350', L1); box2(g, -118, -114, 58, 114, '#7FA6C9', 2); box2(g, -52, -114, 58, 114, '#7FA6C9', 2); ink(g, 'M-110 -40L-74 -104M-100 -30L-70 -84M-44 -40L-8 -104', null, 3, '#CFE2EE');
    ['古', '着'].forEach(function (c, k) { var X = -122 + k * 67; ink(g, 'M' + X + ' -126H' + (X + 65) + 'V-66L' + (X + 32) + ' -70L' + X + ' -66Z', RED, 2.4); g.fillStyle = CREAM; g.font = '800 38px "Hiragino Sans","Apple SD Gothic Neo","Noto Sans JP","Noto Sans CJK JP","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, X + 32, -97); });
    ink(g, 'M20 -46H62M26 -46V0M56 -46V0', null, 3); ['#33497E', '#D7141F', '#F2E2BF'].forEach(function (c, k) { ink(g, 'M' + (24 + k * 11) + ' -46H' + (36 + k * 11) + 'V-12H' + (24 + k * 11) + 'Z', c, 2); }); g.restore();
  }
  function pole(g, x, y, u) { g.save(); g.translate(x, y); g.scale(u, u); box2(g, -7, -430, 14, 430, '#A7A2AE', 3); g.fillStyle = '#7E7990'; g.fillRect(1, -428, 5, 426); [[-52, -400, 104], [-40, -368, 80]].forEach(function (b) { box2(g, b[0], b[1], b[2], 8, '#7E7990', 2.6); [-.42, -.14, .2, .42].forEach(function (k) { box2(g, k * b[2] - 3, b[1] - 9, 6, 9, CREAM, 2); }); }); ink(g, 'M10 -336H38V-276H10Z', '#C9C4CE', 3); box2(g, -7, -120, 14, 62, YEL, 2.6); ink(g, 'M-7 -74L7 -92M-7 -98L7 -116', null, 5); g.restore(); }
  function vend(g, x, y, u) { g.save(); g.translate(x, y); g.scale(u, u); box2(g, 0, -134, 70, 134, RED, 3); box2(g, 7, -126, 56, 58, CREAM, 2.4); for (var j = 0; j < 2; j++) for (var i = 0; i < 5; i++) box2(g, 11 + i * 10.4, -120 + j * 27, 7, 17, ['#33497E', '#D7141F', '#FFC531', '#F08A6B', '#7FA6C9'][(i + j * 2) % 5], 1.4); box2(g, 12, -30, 46, 18, '#3A2030', 2.4); box2(g, 48, -60, 12, 20, '#F2D8D8', 1.8); g.restore(); }

  /* ---- 주인공: 뒷모습. 발이 (0,0), 키 330 ---- */
  function back(g, f, wind) {
    var L1 = 4, sw = Math.sin(f * 1.1) * 4 * wind, w = wind;
    // 여행 가방
    g.save(); g.translate(92, 0); ink(g, 'M-20 -112V-150H16V-112', null, 5); ink(g, 'M-38 -112H34C40 -112 42 -108 42 -104V-14C42 -8 40 -6 34 -6H-38C-44 -6 -46 -8 -46 -14V-104C-46 -108 -44 -112 -38 -112Z', CREAM, L1); ink(g, 'M-24 -108V-10M-2 -108V-10M20 -108V-10', null, 2.6, '#D9BF93'); box2(g, -36, -7, 14, 9, INK); box2(g, 18, -7, 14, 9, INK); ink(g, 'M-40 -84L-14 -92L-10 -70L-36 -62Z', RED, 2.6); g.restore();
    // 다리와 신발. 접어 올린 청바지 끝단의 빨간 줄
    ink(g, 'M-38 -150L-42 -34H-6L0 -120L8 -34H44L38 -150Z', DEN, L1); ink(g, 'M-20 -120L-24 -40M22 -120L26 -40', null, 2, DEN2);
    ink(g, 'M-45 -40H-4V-20H-45Z', '#DCE5F2', 3); ink(g, 'M5 -40H46V-20H5Z', '#DCE5F2', 3); ink(g, 'M-10 -38V-22M11 -38V-22', null, 3.4, RED);
    ink(g, 'M-44 -20H-6L-4 0H-50Z', '#7A3E2A', 3.4); ink(g, 'M6 -20H44L50 0H4Z', '#7A3E2A', 3.4); box2(g, -51, -3, 49, 5, INK); box2(g, 3, -3, 49, 5, INK);
    // 오른팔(가방 손잡이)
    ink(g, 'M44 -248C62 -232 72 -200 80 -160L62 -150C50 -184 42 -200 36 -214Z', DEN2, L1); ink(g, 'M62 -152L80 -160L84 -146L68 -140Z', SKIN, 3);
    // 웃옷
    ink(g, 'M-50 -250C-30 -264 30 -264 50 -250L54 -140C30 -132 -30 -132 -54 -140Z', '#3C558F', L1); ink(g, 'M-49 -216H49M-22 -216L-18 -142M22 -216L18 -142M-53 -154C-30 -147 30 -147 53 -154', null, 2, '#F0B24A'); g.fillStyle = 'rgba(30,26,46,.22)'; g.fill(new Path2D('M22 -262C36 -258 46 -254 50 -250L54 -140C44 -136 34 -135 26 -134Z'));
    // 왼팔과 천 가방
    ink(g, 'M-46 -248C-64 -234 -70 -196 -70 -150L-52 -146C-50 -176 -44 -196 -38 -214Z', '#3C558F', L1); ink(g, 'M-36 -250C-52 -220 -76 -180 -82 -150M-28 -254C-40 -220 -54 -176 -54 -150', null, 3.4, '#C9A97F'); ink(g, 'M-98 -152H-44L-40 -84H-104Z', '#F2E2BF', L1); ink(g, 'M-72 -139C-70 -124 -66 -120 -52 -118C-66 -116 -70 -112 -72 -97C-74 -112 -78 -116 -92 -118C-78 -120 -74 -124 -72 -139Z', DEN);
    // 목도리 자락
    g.save(); g.translate(16, -254); var a = -.15 - w * .75 + Math.sin(f * .9) * .1 * w; g.rotate(a); ink(g, 'M-8 0C20 ' + (8 + sw) + ' 50 ' + (22 - sw * 2) + ' 92 ' + (12 + sw * 2) + 'L100 ' + (38 + sw * 2) + 'C58 ' + (50 - sw) + ' 22 ' + (40 + sw) + ' -12 26Z', RED, L1); ink(g, 'M92 ' + (14 + sw * 2) + 'L106 ' + (12 + sw * 2) + 'M96 ' + (25 + sw * 2) + 'L111 ' + (24 + sw * 2) + 'M100 ' + (36 + sw * 2) + 'L114 ' + (37 + sw * 2), null, 4, RED2); g.restore();
    ink(g, 'M-40 -258C-34 -276 34 -276 40 -258C42 -240 -42 -240 -40 -258Z', RED, L1); ink(g, 'M-34 -252C-12 -244 14 -244 34 -252', null, 2.6, RED2);
    // 머리
    ink(g, 'M-42 -290C-52 -352 -16 -368 2 -366C36 -366 52 -340 44 -292C' + (56 + sw + w * 10) + ' -282 ' + (54 + w * 16) + ' ' + (-272 + sw) + ' ' + (58 + w * 18) + ' ' + (-264 + sw) + 'C44 -262 34 -262 28 -264L20 -254L8 -263L-4 -253L-14 -263L-28 -255L-32 -266C-40 -270 -42 -280 -42 -290Z', HAIR, L1);
    ink(g, 'M-26 -330C-14 -346 14 -346 28 -332C14 -338 -12 -338 -26 -330Z', HAIR2); ink(g, 'M0 -350C-6 -320 -10 -296 -12 -272M12 -350C18 -320 22 -300 22 -276', null, 2.2, HAIR2);
    ink(g, 'M4 -365C8 -380 ' + (18 + w * 8) + ' -384 ' + (26 + w * 10) + ' ' + (-378 + sw), null, 5, INK);
  }

  /* ---- 주인공: 얼굴. 가운데가 (0,0), 턱이 y=131 ---- */
  function eye(g, x, side, open, gl) {
    g.save(); g.translate(x, 22); g.scale(side, 1);
    if (open < .25) { ink(g, 'M-25 6C-12 18 12 18 26 4', null, 7); ink(g, 'M24 5L33 0M18 10L27 10', null, 4); g.restore(); return; }
    g.save(); g.scale(1, open); var W0 = new Path2D('M-25 4C-22 -22 10 -34 27 -8C27 14 18 31 0 32C-14 31 -23 20 -25 4Z');
    ink(g, W0, '#fff'); g.save(); g.clip(W0); g.fillStyle = '#E3D3DC'; g.fillRect(-30, -34, 62, 18);
    g.fillStyle = '#5A2230'; g.beginPath(); g.ellipse(1, 2, 18.5, 27, 0, 0, 7); g.fill(); g.fillStyle = '#B4433A'; g.beginPath(); g.ellipse(1, 12, 15.5, 17, 0, 0, 7); g.fill(); g.fillStyle = '#F08A5B'; g.beginPath(); g.ellipse(1, 20, 11, 8, 0, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.ellipse(1, 1, 8, 12, 0, 0, 7); g.fill(); ink(g, new Path2D('M19.5 2A18.5 27 0 1 1 -17.5 2A18.5 27 0 1 1 19.5 2'), null, 2.6); g.restore();
    g.fillStyle = '#fff'; g.save(); g.scale(side, 1); g.beginPath(); g.ellipse(-6, -10, 7 + gl * 2, 9 + gl * 2, -.3, 0, 7); g.fill(); g.beginPath(); g.arc(8, 15, 3.6 + gl * 1.5, 0, 7); g.fill(); g.restore();
    ink(g, 'M-29 7C-25 -25 9 -41 30 -12L38 -14L31 -3L39 0L28 6C22 -22 -10 -26 -22 -4Z', INK, 1.5); ink(g, 'M-8 33C2 36 12 33 19 26', null, 2.6, '#7A3B40'); g.restore();
    ink(g, 'M-20 -31C-6 -42 14 -42 27 -30', null, 2.4, '#C27C6C'); g.restore();
  }
  function hairline(p, f, amp) { return p.replace(/~(-?[\d.]+)/g, function (_, v) { return (parseFloat(v) + Math.sin(f * 1.05 + v * .07) * amp).toFixed(1); }); }
  function face(g, f, wind, open, smile, gl) {
    var k = wind, S1 = 5;
    // 뒷머리: 바람에 오른쪽으로
    ink(g, hairline('M-116 -20C-134 -128 -62 -182 4 -180C84 -180 138 -122 122 -14C132 10 ' + (150 + 40 * k) + ' ~20 ' + (176 + 60 * k) + ' ~16C' + (156 + 40 * k) + ' ~44 ' + (138 + 30 * k) + ' ~54 124 56C136 74 ' + (150 + 40 * k) + ' ~84 ' + (166 + 46 * k) + ' ~82C' + (142 + 30 * k) + ' ~108 112 114 88 108L-84 108C-112 82 -124 34 -116 -20Z', f, 5 * k), HAIR, S1);
    // 목, 윗옷, 목도리
    ink(g, 'M-34 88L-38 176H40L36 88Z', SKIN2, S1);
    ink(g, 'M-70 178C-130 190 -190 214 -226 520H234C206 214 134 190 74 178Z', '#3C558F', S1); ink(g, 'M-72 184L-124 206L-92 262L-24 520L-8 232ZM76 184L128 206L98 262L28 520L12 232Z', DEN, S1); ink(g, 'M-114 208L-86 254L-28 312M118 208L92 254L32 312', null, 2.6, '#F0B24A'); ink(g, 'M-196 262C-180 240 -160 224 -138 214M204 262C188 240 168 224 146 214', null, 2.6, '#F0B24A');
    ink(g, hairline('M58 168C120 ~150 180 ~176 262 ~138L330 ~150L322 ~196C250 ~196 170 ~232 74 214Z', f, 9 * k), RED, S1); ink(g, hairline('M120 ~180C170 ~182 220 ~176 300 ~160', f, 9 * k), null, 3.4, RED2);
    ink(g, 'M-92 146C-60 126 66 126 96 146C112 172 100 212 70 222C24 236 -26 236 -70 222C-100 210 -110 172 -92 146Z', RED, S1); g.fillStyle = RED2; g.fill(new Path2D('M-100 190C-60 214 60 214 103 186C100 206 88 217 70 222C24 236 -26 236 -70 222C-88 215 -99 204 -100 190Z')); ink(g, 'M-90 160C-50 184 40 186 92 162M-60 206C-40 196 -26 190 -14 180M20 212C34 200 46 194 62 188', null, 3.4, RED2);
    // 얼굴
    ink(g, 'M-94 4C-108 -8 -114 12 -106 30C-102 42 -94 46 -88 42Z', SKIN, 4); ink(g, 'M94 4C108 -8 114 12 106 30C102 42 94 46 88 42Z', SKIN, 4);
    var F = new Path2D('M-92 -40C-96 26 -86 66 -56 96C-36 116 -14 131 2 131C18 131 40 116 60 95C88 66 96 26 92 -40C90 -110 -90 -110 -92 -40Z'); ink(g, F, SKIN, S1); g.save(); g.clip(F);
    g.fillStyle = SKIN2; g.fill(new Path2D('M-100 -110H100V-6C92 -20 88 -24 84 -8C78 2 70 6 64 10C62 -10 56 -18 48 -22C40 -6 30 4 16 8C18 -8 14 -20 6 -28C-6 -8 -22 4 -40 8C-36 -6 -38 -14 -42 -20C-54 -2 -66 8 -76 14C-86 6 -90 -4 -92 -10L-100 -10Z')); g.fill(new Path2D('M96 0C94 50 82 82 50 108L74 118L110 60Z'));
    g.fillStyle = 'rgba(235,96,92,.34)'; g.beginPath(); g.ellipse(-60, 62, 19, 9, 0, 0, 7); g.ellipse(64, 62, 19, 9, 0, 0, 7); g.fill(); g.restore(); ink(g, 'M-70 66L-64 57M-60 67L-54 58M-50 66L-45 59M52 66L58 57M62 67L68 58M72 66L77 59', null, 2.6, '#D65A55');
    eye(g, -46, -1, open, gl); eye(g, 48, 1, open, gl);
    ink(g, 'M2 60L6 70L0 72', null, 3, '#B4634F'); ink(g, 'M-72 -26C-60 -35 -42 -36 -28 -30M30 -30C44 -36 62 -35 74 -26', null, 5, HAIR);
    if (smile > .5) { ink(g, 'M-20 90C-8 95 12 95 25 89C23 108 12 116 2 116C-8 116 -18 107 -20 90Z', '#8E2433', 3.6); g.fillStyle = '#F07F78'; g.fill(new Path2D('M-10 109C-4 103 10 103 15 108C10 115 -4 116 -10 109Z')); g.fillStyle = '#fff'; g.fill(new Path2D('M-16 92C-6 96 12 96 21 91L20 97C10 100 -6 100 -15 98Z')); } else ink(g, 'M-6 96C-1 92 6 92 11 96C8 102 -2 102 -6 96Z', '#8E2433', 3.4);
    // 앞머리
    var X = 7 * k, H1 = hairline('M-112 6C-130 -122 -62 -178 6 -176C82 -176 132 -118 118 8C' + (118 + X) + ' ~34 ' + (112 + X) + ' ~52 ' + (112 + X * 2.4) + ' ~70C102 48 98 14 92 -16C88 2 ' + (84 + X) + ' ~8 ' + (76 + X) + ' ~14C76 -8 68 -26 56 -40C52 -20 ' + (44 + X) + ' ~-4 ' + (28 + X) + ' ~4C30 -16 24 -34 14 -48C4 -24 ' + (-10 + X) + ' ~-6 ' + (-30 + X) + ' ~2C-26 -14 -28 -28 -34 -40C-46 -18 ' + (-58 + X) + ' ~0 ' + (-70 + X) + ' ~14C-78 2 -84 -8 -88 -22C-92 8 -96 34 -106 64C-110 44 -111 26 -112 6Z', f, 3 * k);
    ink(g, H1, HAIR, S1); ink(g, 'M-88 -92C-60 -132 -20 -140 -6 -138L-16 -118L2 -136C40 -138 76 -118 92 -86L70 -100L74 -84L44 -112L42 -96L14 -120L4 -98L-14 -114L-36 -88L-36 -110L-66 -78L-62 -98Z', HAIR2); ink(g, 'M4 -174C-14 -140 -30 -100 -34 -46M10 -174C16 -140 18 -100 14 -54M18 -172C44 -140 56 -96 56 -46M-8 -172C-50 -148 -80 -100 -88 -30', null, 2.2, '#17122A');
    ink(g, hairline('M4 -175C6 -200 ' + (30 + 24 * k) + ' ~-214 ' + (52 + 34 * k) + ' ~-200C' + (34 + 24 * k) + ' ~-196 22 -188 18 -174Z', f, 4 * k), HAIR, 4);
  }

  function build() {
    W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
    D = Math.min(window.devicePixelRatio || 1, 2); if (W * H * D * D > 4.2e6) D = Math.sqrt(4.2e6 / (W * H));
    cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    var m = Math.min(W, H), wide = W > H, u = wide ? H / 640 : Math.min(H / 800, W / 420), gy = H * (wide ? .7 : .665); S = { m: m, wide: wide, k: u, gy: gy };
    L = {}; var r = rnd(41);
    L.bg = layer(W * 1.1, H * 1.06, function (g) {
      var w = W * 1.1, q = g.createLinearGradient(0, 0, 0, gy); q.addColorStop(0, '#3D86C6'); q.addColorStop(.55, '#86BFE2'); q.addColorStop(1, '#FBE9CB'); g.fillStyle = q; g.fillRect(0, 0, w, H * 1.06);
      dots(g, 0, gy * .3, w, gy * .62, 9 * u, 0, 2.5 * u, 'rgba(255,255,255,.5)');
      cloud(g, w * (wide ? .67 : .7), gy * .8, u * 1.5); cloud(g, w * (wide ? .2 : .12), gy * .66, u * .85);
      // 먼 집들
      for (var x = -10; x < w + 20;) { var bw = mix(46, 92, r()) * u, bh = mix(30, 72, r()) * u, y = gy - 26 * u - bh; g.fillStyle = ['#A9B6CC', '#C4BFCB', '#B7C4D2'][Math.floor(r() * 3)]; g.fillRect(x, y, bw, bh + 40 * u); g.fillStyle = '#7B86A3'; g.beginPath(); g.moveTo(x - 5 * u, y); g.lineTo(x + bw * .22, y - 20 * u); g.lineTo(x + bw * .78, y - 20 * u); g.lineTo(x + bw + 5 * u, y); g.fill(); g.fillStyle = '#8795B0'; for (var i = 0; i < 2; i++) g.fillRect(x + bw * (.2 + i * .36), y + 12 * u, bw * .2, 14 * u); x += bw + 4 * u; }
      pole(g, w * (wide ? .8 : .86), gy - 6 * u, u * 1.02); g.strokeStyle = INK; for (i = 0; i < 4; i++) { g.lineWidth = 1.8 * u; g.beginPath(); g.moveTo(w * (wide ? .8 : .86) + (i - 1.5) * 26 * u, gy - 412 * u + (i % 2) * 30 * u); g.quadraticCurveTo(w * .4, gy - (330 - i * 16) * u, -10, gy - (452 - i * 26) * u); g.stroke(); }
      shop(g, wide ? w * .27 : w * .34, gy - 6 * u, u * 1.02); vend(g, wide ? w * .27 + 78 * u : w * .34 + 74 * u, gy - 6 * u, u);
      // 철길과 길
      g.fillStyle = '#8E8494'; g.fillRect(0, gy - 8 * u, w, 60 * u); g.fillStyle = '#6E6478'; for (i = 0; i < 150; i++) g.fillRect(r() * w, gy - 6 * u + r() * 54 * u, 3 * u, 2 * u); box2(g, -5, gy + 4 * u, w + 10, 5 * u, '#D9D3DC', 2 * u); box2(g, -5, gy + 34 * u, w + 10, 6 * u, '#D9D3DC', 2 * u);
      g.fillStyle = '#6B6680'; g.fillRect(0, gy + 52 * u, w, H); g.fillStyle = '#7C7791'; g.beginPath(); g.moveTo(w * .5 - 110 * u, gy - 8 * u); g.lineTo(w * .5 + 110 * u, gy - 8 * u); g.lineTo(w * .5 + 330 * u, H * 1.1); g.lineTo(w * .5 - 330 * u, H * 1.1); g.fill();
      dots(g, 0, gy + 60 * u, w, H * 1.06 - gy - 60 * u, 10 * u, .4 * u, 3.4 * u, 'rgba(30,26,46,.34)'); g.fillStyle = CREAM; g.beginPath(); g.moveTo(w * .5 - 168 * u, gy + 62 * u); g.lineTo(w * .5 + 168 * u, gy + 62 * u); g.lineTo(w * .5 + 178 * u, gy + 76 * u); g.lineTo(w * .5 - 178 * u, gy + 76 * u); g.fill();
    });
    var cw = 520 * u, th = 236 * u; S.cw = cw; S.th = th;
    L.car = layer(cw, th, function (g) { g.scale(u, u); box2(g, 2, 14, 516, 196, CREAM, 4); g.fillStyle = '#C9C2D3'; g.fillRect(4, 4, 512, 12); g.fillStyle = RED; g.fillRect(4, 142, 512, 26); g.fillRect(4, 176, 512, 6); [[26, 62], [98, 62], [226, 62], [298, 62], [430, 62]].forEach(function (q) { box2(g, q[0], 50, q[1], 66, '#6FA8D0', 3.6); ink(g, 'M' + (q[0] + 10) + ' 108L' + (q[0] + 34) + ' 56M' + (q[0] + 24) + ' 110L' + (q[0] + 48) + ' 58', null, 5, '#BFDDEC'); }); [170, 372].forEach(function (x) { box2(g, x, 42, 46, 166, '#EADFC6', 3.6); box2(g, x + 9, 52, 28, 58, '#6FA8D0', 3); }); box2(g, 30, 208, 460, 14, '#4A4460', 3); [90, 150, 370, 430].forEach(function (x) { g.fillStyle = INK; g.beginPath(); g.arc(x, 220, 14, 0, 7); g.fill(); }); });
    L.dot = layer(W, H, function (g) { dots(g, 0, H * .45, W, H * .56, 14 * u, 0, 6.5 * u, '#F59A23'); });
    L.grain = [1, 2, 3].map(function (n) { var q = rnd(n * 991); return layer(180, 180, function (g) { for (var i = 0; i < 520; i++) { g.fillStyle = q() > .5 ? 'rgba(255,255,255,.09)' : 'rgba(30,26,46,.055)'; g.fillRect(q() * 180, q() * 180, 1.3, 1.3); } }).k; });
    // 글자 자리: 세로 화면은 두 줄, 가로 화면은 한 줄
    var v = wide ? Math.min(W * .78 / 644, H * .36 / 100) : Math.min(W * .84 / 316, H * .22 / 100), gp = 12 * v;
    S.u = v; S.w = wide ? [[W / 2 - 322 * v, H * .46 - 50 * v], [W / 2 + 6 * v, H * .46 - 50 * v]] : [[W / 2 - 158 * v, H * .44 - 100 * v - gp / 2], [W / 2 - 158 * v, H * .44 + gp / 2]];
    var by = S.w[1][1] + 100 * v; cap.style.top = Math.round(by + Math.max(24, m * .06)) + 'px';
    S.z = Math.max(W / (27 * v), H / (100 * v)) * 1.25; var px = S.w[0][0] + 107.5 * v, py = S.w[0][1] + 50 * v;
    S.qx = (px * S.z - W / 2) / (S.z - 1); S.qy = (py * S.z - H / 2) / (S.z - 1);
  }

  function signal(g, x, y, u, f, bar) { // 건널목 신호와 차단기
    g.save(); g.translate(x, y); g.scale(u, u); for (var i = 0; i < 9; i++) box2(g, -6, -270 + i * 30, 12, 30, i % 2 ? INK : YEL); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(-6, -270, 12, 270);
    [.72, -.72].forEach(function (a) { g.save(); g.translate(0, -286); g.rotate(a); for (var i = 0; i < 6; i++) { g.fillStyle = i % 2 ? INK : YEL; g.fillRect(-54 + i * 18, -8, 18, 16); } g.lineWidth = 3; g.strokeRect(-54, -8, 108, 16); g.restore(); });
    box2(g, -46, -226, 92, 8, INK); [-34, 34].forEach(function (X, i) { var on = (Math.floor(f / 4) + i) % 2 === 0; g.fillStyle = INK; g.beginPath(); g.arc(X, -222, 23, 0, 7); g.fill(); if (on) { g.fillStyle = 'rgba(255,70,60,.35)'; g.beginPath(); g.arc(X, -222, 34, 0, 7); g.fill(); } g.fillStyle = on ? '#FF3B30' : '#5E1B28'; g.beginPath(); g.arc(X, -222, 15, 0, 7); g.fill(); if (on) { g.fillStyle = '#FFD9CF'; g.beginPath(); g.arc(X - 5, -227, 4.5, 0, 7); g.fill(); } });
    box2(g, -15, -78, 30, 78, '#4A4460', 3); g.translate(0, -66); g.rotate(bar); for (i = 0; i < 22; i++) { g.fillStyle = i % 2 ? INK : YEL; g.fillRect(i * 22, -5, 22, 10); } g.lineWidth = 2.6; g.strokeRect(0, -5, 484, 10); g.restore();
  }
  /* 장면 1: 건널목 */
  function sceneA(t, f) {
    var u = S.k, p = seg(t, 0, 2100), z = mix(1.0, 1.1, io(p)), run = seg(t, 950, 2100), shake = run > .05 && run < 1 ? (f % 2 ? 1 : -1) * 1.6 : 0;
    c.save(); c.translate(W / 2, S.gy + shake); c.scale(z, z); c.translate(-W / 2, -S.gy);
    c.drawImage(L.bg.k, -W * .05, 0, L.bg.w, L.bg.h);
    if (run > 0) { var x = W + 60 - run * (S.cw * 5.2 + W); for (var i = 0; i < 5; i++) { var X = x + i * S.cw; if (X < W && X > -S.cw) c.drawImage(L.car.k, X, S.gy - S.th + 26 * u, S.cw + 1, S.th); } c.strokeStyle = 'rgba(255,255,255,.75)'; var q = rnd(f * 7 + 3); for (i = 0; i < 9; i++) { c.lineWidth = (1 + q() * 3) * u; var y = S.gy - S.th * (.05 + q() * 1.1), X2 = q() * W; c.beginPath(); c.moveTo(X2, y); c.lineTo(X2 + (120 + q() * 200) * u, y); c.stroke(); } }
    signal(c, S.wide ? W / 2 + 250 * u : W / 2 + 142 * u, S.gy + 70 * u, u * 1.04, f, Math.PI + mix(-1.1, 0, io(seg(t, 150, 850))) * -1);
    var wind = seg(t, 1050, 1300); c.fillStyle = 'rgba(30,26,46,.45)'; c.beginPath(); c.ellipse(W / 2 + 14 * u, S.gy + 176 * u, 128 * u, 13 * u, 0, 0, 7); c.fill();
    c.save(); c.translate(W / 2 - (S.wide ? 20 : 34) * u, S.gy + 176 * u); c.scale(u * 1.12, u * 1.12); back(c, f, .12 + wind * .88); c.restore();
    if (t > 200 && t < 1800) { var ka = Math.floor(f / 4) % 2; kana(c, 'カン', W * (S.wide ? (ka ? .56 : .3) : (ka ? .43 : .1)), S.gy - (S.wide ? (ka ? 372 : 398) : (ka ? 452 : 408)) * u, 58 * u, ka ? .05 : -.13, YEL, INK); }
    c.restore();
  }
  /* 장면 2: 바람과 얼굴 */
  function sceneB(t, f) {
    var T = t - 2000, u = Math.max(W / 560, H / 760) * (S.wide ? .86 : 1), q = rnd(f * 13 + 5), i, gl = out(seg(T, 520, 760)), open = T < 160 ? 1 : T < 250 ? .5 : T < 420 ? 0 : T < 500 ? .55 : 1;
    if (T > 240 && T < 480) open = 0;
    c.fillStyle = '#86BFE2'; c.fillRect(0, 0, W, H); var rows = 11, h = H / rows;
    for (i = 0; i < rows; i++) { c.fillStyle = [CREAM, '#6FA8D0', CREAM, '#A8D0E8', RED, CREAM, '#6FA8D0', '#A8D0E8', CREAM, RED, '#6FA8D0'][i]; c.fillRect(0, i * h, W, h + 1); }
    c.fillStyle = 'rgba(255,255,255,.62)'; for (i = 0; i < 26; i++) { var y = q() * H, l = (.25 + q() * .6) * W, x = q() * W * 1.3 - l * .4; c.fillRect(x, y, l, (1.5 + q() * 7) * u); } c.fillStyle = 'rgba(30,26,46,.5)'; for (i = 0; i < 9; i++) c.fillRect(q() * W, q() * H, W * (.1 + q() * .3), (1 + q() * 2) * u);
    dots(c, 0, H * .55, W, H * .5, 13 * u, 0, 5 * u, 'rgba(30,26,46,.2)');
    var z = mix(1.02, 1.12, out(seg(T, 0, 1300))), jx = T < 420 ? (f % 2 ? 2 : -2) : 0;
    c.save(); c.translate(W / 2 + jx, H * (S.wide ? .5 : .47) - (S.wide ? (H * .04 + 26 * u * z) * io(seg(t, 3150, 4100)) : 0)); c.scale(u * z, u * z); c.rotate(-.06); face(c, f, .55 + .45 * (1 - seg(T, 500, 1100)), open, T > 480 ? 1 : 0, gl); c.restore();
    if (gl > 0) { var a = Math.max(0, 1 - Math.abs(T - 760) / 420), X = W / 2 + 88 * u * z, Y = H * (S.wide ? .5 : .47) - 40 * u * z; if (a > 0) star(X, Y, 66 * u * (.6 + a * .5), a);
      var s = S.wide ? W * .088 : W * .24, pop = seg(T, 520, 640), sc = pop < 1 ? mix(1.5, 1, out(pop)) : 1; kana(c, 'キラッ', W * (S.wide ? .7 : .1), H * (S.wide ? .2 : .1), s * sc, -.1, YEL, INK); }
  }
  function star(x, y, r, a) { c.save(); c.translate(x, y); c.globalAlpha = clamp(a * 1.6); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = Math.max(1.4, r * .035); c.lineJoin = 'round'; c.beginPath(); for (var i = 0; i < 8; i++) { var q = i % 2 ? r * .15 : i % 4 ? r * .62 : r, n = i * Math.PI / 4 - Math.PI / 2; c.lineTo(Math.cos(n) * q, Math.sin(n) * q); } c.closePath(); c.stroke(); c.fill(); c.restore(); }
  function scene(t) { // 그림은 초당 12장, 카메라는 부드럽게
    var f = Math.floor(t / 83.4); if (t < 2000) sceneA(t, f); else sceneB(t, f);
    var cut = 1 - Math.abs(t - 2000) / 70; if (cut > 0) { c.globalAlpha = cut; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    c.fillStyle = c.createPattern(L.grain[Math.floor(f / 2) % 3], 'repeat'); c.fillRect(0, 0, W, H);
  }
  function draw(t) {
    c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    var fly = seg(t, 5120, 5640), f = io(fly), white = io(seg(t, 4800, 5250)), k = seg(t, 3150, 4250);
    if (white < 1) scene(t);
    if (k > 0 && P) {
      var s = Math.pow(S.z, 1 - (1 - Math.pow(1 - k, 2.6))), all = new Path2D(), pos = [];
      S.w.forEach(function (w, i) {
        var u = S.u * s, x = S.qx + (w[0] - S.qx) * s, y = S.qy + (w[1] - S.qy) * s, g = S.g && S.g[i];
        if (fly > 0 && g) { var fx = i && !S.wide ? io(clamp(fly * 1.5)) : f; x = mix(x, g[0], fx); y = mix(y, g[1], i && !S.wide ? io(clamp(fly * 1.5 - .5)) : f); u = mix(u, g[2], i && !S.wide ? io(clamp(fly * 1.35)) : f); }
        pos.push([x, y, u]); all.addPath(P, new DOMMatrix([u, 0, 0, u, x, y]));
      });
      var bg = new Path2D(all); bg.rect(-2, -2, W + 4, H + 4);
      c.globalAlpha = 1 - seg(t, 5600, END); c.fillStyle = rgb([255, 197, 49], [255, 255, 255], white); c.fill(bg, 'evenodd');
      if (white < 1) { c.save(); c.clip(bg, 'evenodd'); c.globalAlpha = (1 - white) * .5; c.drawImage(L.dot.k, 0, 0, W, H); c.restore(); c.globalAlpha = 1 - white; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineWidth = Math.max(3, S.m * .0115); c.stroke(all); c.globalAlpha = 1; }
      if (white > 0) { c.globalAlpha = white * (1 - seg(t, 5680, END - 40)); pos.forEach(function (q, i) { c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[2]); c.fillStyle = i ? S.red || '#C0101E' : '#1C1C1E'; c.fill(P, 'evenodd'); c.restore(); }); }
      c.globalAlpha = 1;
      if (fly === 0) (S.wide ? [[0, 62, 4, 4050], [1, 300, 6, 4200], [0, 262, 92, 4350], [1, 108, 60, 4450]] : [[0, 300, 4, 4050], [1, 16, 6, 4200], [1, 268, 92, 4350], [0, 100, 88, 4450]]).forEach(function (q) { var a = seg(t, q[3], q[3] + 620); if (a > 0 && a < 1) { var o = pos[q[0]]; star(o[0] + q[1] * o[2], o[1] + q[2] * o[2], S.m * .075 * Math.sin(a * Math.PI), Math.sin(a * Math.PI) * (1 - white)); } });
    }
    var dark = 1 - seg(t, 0, 450); if (dark > 0) { c.globalAlpha = dark; c.fillStyle = rgb(NIGHT, NIGHT, 0); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    var ca = out(seg(t, 3850, 4250)) * (1 - seg(t, 4750, 5000)); cap.style.opacity = ca; cap.style.transform = 'translateY(' + (1 - out(seg(t, 3850, 4250))) * 12 + 'px)';
    if (t > 4750) { skip.style.opacity = 0; skip.style.pointerEvents = 'none'; }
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
    if (t > 4600 && !S.g) goal();
    if (t >= END) { finish(); return; }
    if (t > 5660) root.classList.remove('intro-logo'); // 진짜 로고로 바뀐다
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
    API.at = function (t) { done = true; if (t > 4600 && !S.g) goal(); draw(t); }; // 검수용: 그 순간의 그림
    draw(0); root.classList.add('intro-logo'); root.classList.remove('intro-on'); requestAnimationFrame(loop);
  }
  if (API.done) return; // 너무 늦게 도착했으면 틀지 않는다
  if (document.body && document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();
