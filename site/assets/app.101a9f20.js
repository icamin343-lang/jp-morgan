var footToggle = document.getElementById('footToggle');
footToggle.addEventListener('click', function(){
  var open = document.getElementById('footMore').classList.toggle('open');
  footToggle.setAttribute('aria-expanded', String(open));
});
/* 설치 창은 브라우저가 허용한 경우에만, 사용자가 직접 눌러서 연다. */
var pwaPrompt = null, pwaDone = false, pwaLater = false;
var pwaMode = window.matchMedia('(display-mode: standalone)');
try { pwaLater = sessionStorage.getItem('jp_pwa_later') === '1'; } catch (e) {}
function pwaSync(hasItems){
  var hide = pwaDone || pwaMode.matches || navigator.standalone === true;
  var tip = document.getElementById('pwaTip');
  if (tip) {
    if (typeof hasItems === 'boolean') tip.dataset.items = hasItems ? '1' : '0';
    tip.hidden = hide || pwaLater || tip.dataset.items !== '1';
  }
  document.querySelectorAll('[data-pwa]').forEach(function(el){
    el.hidden = hide || (!!tip && !tip.hidden && el.classList.contains('pwa-link'));
  });
  var dialog = document.getElementById('pwaGuide');
  if (dialog && dialog.open) {
    if (hide) dialog.close();
    else dialog.querySelector('[data-install]').hidden = !pwaPrompt;
  }
}
window.addEventListener('beforeinstallprompt',function(e){
  if (typeof e.prompt !== 'function') return;
  e.preventDefault(); pwaPrompt = e; pwaSync();
});
window.addEventListener('appinstalled',function(){ pwaPrompt = null; pwaDone = true; pwaSync(); });
if (pwaMode.addEventListener) pwaMode.addEventListener('change',function(){ pwaSync(); });
window.addEventListener('pageshow',function(){ pwaSync(); });
pwaSync();
function pwaGuide(){
  if (document.querySelector('dialog[open]')) return;
  var ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(ua), embedded = /KAKAOTALK|Instagram|FBAN|FBAV|; wv\b|NAVER\(/i.test(ua);
  var steps = ios ? [
    'Safari에서 키라키라를 열고 <b>공유</b>를 눌러요. 안 보이면 더보기(…)를 눌러 보세요.',
    '목록을 내려 <b>홈 화면에 추가</b>를 선택해요.',
    '‘웹 앱으로 열기’가 보이면 켜고 <b>추가</b>를 눌러요.'
  ] : android ? [
    'Chrome에서 키라키라를 열고 주소창 옆 <b>더보기(⋮)</b>를 눌러요.',
    '<b>홈 화면에 추가</b> 또는 <b>설치 및 바로가기 만들기</b>를 선택해요.',
    '<b>설치</b> 또는 <b>바로가기 만들기</b>를 누르고 화면 안내에 따라요.'
  ] : [
    'Chrome이나 Edge에서 키라키라를 열어요.',
    '주소창의 <b>설치 아이콘</b>이 보이면 누르고 <b>설치</b>를 선택해요.',
    '휴대폰에 추가하려면 휴대폰에서 키라키라를 열고 <b>내 여행</b>에서 다시 확인해 주세요.'
  ];
  var d = document.createElement('dialog');
  d.className = 'pf pwa-guide'; d.id = 'pwaGuide'; d.setAttribute('aria-labelledby','pwaTitle');
  d.innerHTML = '<div class="pf-top"><img src="/icon-192.png?v=3" width="36" height="36" alt="" style="border-radius:8px"><h2 id="pwaTitle" tabindex="-1" autofocus>' +
    (ios || android ? '홈 화면에 추가' : '키라키라 설치') + '</h2><button class="pf-x" type="button" aria-label="닫기">×</button></div>' +
    (location.hostname.indexOf('kirakira-3f0c2--') === 0 ? '<p class="pwa-preview">미리보기 주소예요. 여기에 추가한 아이콘은 미리보기가 끝나면 사용할 수 없어요.</p>' : '') +
    (embedded ? '<p>지금은 앱 안에서 보고 있어요. 앱 메뉴에서 <b>외부 브라우저로 열기</b>를 먼저 선택해 주세요.</p>' : '') +
    '<ol class="hi-how">' + steps.map(function(t,i){return '<li><i aria-hidden="true">' + (i+1) + '</i><div>' + t + '</div></li>';}).join('') + '</ol>' +
    (ios ? '<p class="pwa-note">‘홈 화면에 추가’가 없다면 공유 목록 맨 아래 ‘동작 편집’을 확인해 주세요.</p>' : '') +
    '<p class="pwa-note">브라우저에만 저장한 ' + '내 여행 목록은 앱에서 보이지 않을 수 있어요.</p>' +
    '<p class="pwa-note" role="status"></p><div class="pf-a"><button type="button" class="ok" data-install hidden>키라키라 설치</button><button type="button" data-close>닫기</button></div>';
  d.querySelector('.pf-x').onclick = d.querySelector('[data-close]').onclick = function(){ d.close(); };
  d.querySelector('[data-install]').onclick = async function(){
    var event = pwaPrompt; if (!event) return;
    pwaPrompt = null; this.hidden = true;
    try {
      var result = await event.prompt();
      if (!result) result = await event.userChoice;
      if (result && result.outcome === 'accepted' && d.open) d.close();
      else if (d.open) d.querySelector('[role=status]').textContent = '설치를 취소했어요. 나중에 브라우저 메뉴에서도 추가할 수 있어요.';
    } catch(e){ d.querySelector('[role=status]').textContent = '설치 창을 열지 못했어요. 위의 방법으로 추가해 주세요.'; }
  };
  d.onclose = function(){ d.remove(); };
  document.body.appendChild(d); d.showModal(); pwaSync();
}
document.addEventListener('click',function(e){
  if (e.target.closest('[data-pwa]')) pwaGuide();
  if (e.target.closest('.pwa-later')) {
    pwaLater = true;
    try { sessionStorage.setItem('jp_pwa_later','1'); } catch (err) {}
    pwaSync(); document.querySelector('.pwa-link').focus({preventScroll:true});
  }
});
var ICONS = {
'티셔츠': ['#FCEFE9','M22 10 L14 14 L6 24 L14 30 L18 26 L18 54 L46 54 L46 26 L50 30 L58 24 L50 14 L42 10 Q32 18 22 10 Z','M24 11 Q32 16 40 11'],
'스웨트': ['#ECEFF7','M22 10 L12 14 L6 44 L13 46 L18 26 L18 53 L46 53 L46 26 L51 46 L58 44 L52 14 L42 10 Q32 17 22 10 Z','M18 48 H46','M7.5 39 L13.5 41','M56.5 39 L50.5 41','M25 11.5 Q32 15.5 39 11.5'],
'니트': ['#F3ECF6','M22 10 L12 14 L6 44 L13 46 L18 26 L18 53 L46 53 L46 26 L51 46 L58 44 L52 14 L42 10 Q32 17 22 10 Z','M18 48 H46','M21 30 L25 34 L29 30 L33 34 L37 30 L41 34 L44 31','M21 38 L25 42 L29 38 L33 42 L37 38 L41 42 L44 39'],
'셔츠': ['#E9F2F8','M22 10 L12 14 L6 44 L13 46 L18 26 L18 54 L46 54 L46 26 L51 46 L58 44 L52 14 L42 10','M22 10 L26 22 L32 18 L38 22 L42 10','M32 18 V54','M36 30 H42 V36 H36 Z'],
'재킷': ['#ECF0EA','M22 10 L12 14 L6 46 L13 48 L18 28 L18 54 L46 54 L46 28 L51 48 L58 46 L52 14 L42 10','M22 10 L27 19 L32 15 L37 19 L42 10','M32 15 V54','M21 36 H28 V43 H21 Z','M36 36 H43 V43 H36 Z','M18 49 H46'],
'코트': ['#F1EEE8','M22 8 L12 12 L6 46 L13 48 L18 24 L16 58 L48 58 L46 24 L51 48 L58 46 L52 12 L42 8','M22 8 L29 26 L32 58','M42 8 L35 26 L32 26','M17 37 H47','M37 31 V31.1','M37 45 V45.1'],
'팬츠': ['#EEF0F4','M18 8 H46 L50 58 H36 L32 24 L28 58 H14 Z','M18 14 H46','M32 14 V24','M22 18 L27 18'],
'데님': ['#E6EDF7','M18 8 H46 L50 58 H36 L32 24 L28 58 H14 Z','M18 14 H46','M20 14 Q24 22 28 14','M44 14 Q40 22 36 14','M23 8 V14','M41 8 V14','M32 14 V24'],
'가방': ['#F5EEE6','M12 24 H52 L48 56 H16 Z','M22 24 V17 Q22 9 32 9 Q42 9 42 17 V24','M20 38 H44','M20 38 V46 H44 V38'],
'모자': ['#EDF3EE','M12 40 Q12 16 32 16 Q52 16 52 40 Z','M12 40 Q32 44 58 39 Q55 47 32 47 Q16 47 12 40','M32 16 V40','M22 19 Q20 28 21 40','M42 19 Q44 28 43 40'],
'신발': ['#F0EDF6','M6 44 V30 Q6 26 10 26 L20 28 Q27 19 35 24 L46 32 Q58 34 58 42 V44 Z','M6 44 H58 V50 H6 Z','M24 26 L28 30','M29 23.5 L33 27.5','M34 25 L38 29'],
'액세서리': ['#F4F0E6','M6 26 H58 V38 H6 Z','M18 22 H30 V42 H18 Z','M24 32 H38','M44 32 V32.1','M50 32 V32.1'],
'시계': ['#EEF1F6','M25 6 H39 L37 19 H27 Z','M27 45 H37 L39 58 H25 Z','M18 32 A14 14 0 1 1 46 32 A14 14 0 1 1 18 32 Z','M32 24 V32 L37 35','M46 30 H49 V34 H46'],
'안경': ['#EAF2F2','M6 32 A10 10 0 1 0 26 32 A10 10 0 1 0 6 32 Z','M38 32 A10 10 0 1 0 58 32 A10 10 0 1 0 38 32 Z','M26 30 Q32 25 38 30','M6 30 L3 24','M58 30 L61 24'],
'지갑': ['#F3EEE7','M8 18 H52 Q56 18 56 22 V48 Q56 52 52 52 H8 Z','M8 18 V52','M40 28 H58 V42 H40 Q36 42 36 38 V32 Q36 28 40 28 Z','M44 35 V35.1'],
'주얼리': ['#F5F0F7','M14 42 A18 13 0 1 0 50 42 A18 13 0 1 0 14 42 Z','M24 27 L32 15 L40 27 Z','M28 21 H36'],
'의류': ['#EFEFEF','M32 18 Q32 12 36 12 Q40 12 40 16 Q40 20 32 24','M32 24 L8 42 H56 Z','M14 42 V50 H50 V42']
};
function iconSvg(cat, size) {
  var d = ICONS[cat] || ICONS['의류'];
  return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 64 64" fill="none" stroke="#262421" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    d.slice(1).map(function (p) { return '<path d="' + p + '"/>'; }).join('') + '</svg>';
}
function iconBg(cat) { return (ICONS[cat] || ICONS['의류'])[0]; }

var TILE_PAL = [['#141414','#FFFFFF'],['#EDEDED','#111111'],['#2B2B2B','#FFFFFF'],['#F6F6F6','#111111'],['#C0101E','#FFFFFF'],['#000000','#FFFFFF'],['#DADADA','#111111'],['#1E1E1E','#FFFFFF'],['#F0F0F0','#111111']];
// 옷걸이에 걸린 옷 SVG (브랜드 표시 없는 일반 형태). viewBox 0 0 200 380, 고리 끝 (100,0)
var GCOUNT = 0;
var GARMENT = (function(){
  function hanger(){ return '<path d="M100 2c9 0 14 6 14 13 0 6-4 10-10 12l-4 2v9" fill="none" stroke="#C9C9C9" stroke-width="3.2" stroke-linecap="round"/><path d="M100 38 22 74h156z" fill="none" stroke="#9A8F84" stroke-width="5" stroke-linejoin="round"/>'; }
  function shade(id, c1, c2){ return '<linearGradient id="' + id + '" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>'; }
  var S = {
    jacket: function(c, d){ return '<path d="M28 74 70 54l30 16 30-16 42 20 18 188-26 6-6-110 2 210H50l2-210-6 110-26-6z" fill="url(#g)"/><path d="M70 54l30 70 30-70" fill="none" stroke="' + d + '" stroke-width="3"/><path d="M100 124v198" stroke="' + d + '" stroke-width="2"/><circle cx="108" cy="160" r="3.5" fill="' + d + '"/><circle cx="108" cy="210" r="3.5" fill="' + d + '"/><circle cx="108" cy="260" r="3.5" fill="' + d + '"/><path d="M60 240h28v34H60zM112 240h28v34h-28z" fill="none" stroke="' + d + '" stroke-width="2.2"/>'; },
    shirt: function(c, d){ return '<path d="M32 74 72 56l28 12 28-12 40 18 14 170-24 4-8-100 4 196H56l4-196-8 100-24-4z" fill="url(#g)"/><path d="M72 56l28 30 28-30M100 86v240" fill="none" stroke="' + d + '" stroke-width="2.4"/><circle cx="104" cy="120" r="2.8" fill="' + d + '"/><circle cx="104" cy="165" r="2.8" fill="' + d + '"/><circle cx="104" cy="210" r="2.8" fill="' + d + '"/><circle cx="104" cy="255" r="2.8" fill="' + d + '"/><path d="M62 118h24v22H62z" fill="none" stroke="' + d + '" stroke-width="2"/>'; },
    coat: function(c, d){ return '<path d="M26 74 68 52l32 18 32-18 42 22 16 200-24 6-6-120 6 238H44l6-238-6 120-24-6z" fill="url(#g)"/><path d="M68 52l26 86M132 52l-26 86" fill="none" stroke="' + d + '" stroke-width="3"/><path d="M94 138 100 372" stroke="' + d + '" stroke-width="2"/><circle cx="86" cy="180" r="4" fill="' + d + '"/><circle cx="114" cy="180" r="4" fill="' + d + '"/><circle cx="86" cy="230" r="4" fill="' + d + '"/><circle cx="114" cy="230" r="4" fill="' + d + '"/><path d="M50 270l30-6M120 264l30 6" stroke="' + d + '" stroke-width="2.4"/>'; },
    denim: function(c, d){ return '<path d="M30 74 72 56l28 12 28-12 42 18 14 150-24 4-8-80 2 104H58l2-104-8 80-24-4z" fill="url(#g)"/><path d="M72 56l28 30 28-30M100 86v158M58 150h84M58 214h84" fill="none" stroke="' + d + '" stroke-width="2.4" stroke-dasharray="5 4"/><path d="M64 110h26v26H64zM110 110h26v26h-26z" fill="none" stroke="' + d + '" stroke-width="2.2"/><circle cx="104" cy="120" r="3" fill="#C9A86A"/><circle cx="104" cy="180" r="3" fill="#C9A86A"/><circle cx="104" cy="230" r="3" fill="#C9A86A"/>'; },
    down: function(c, d){ return '<path d="M26 74 70 54l30 14 30-14 44 20 20 180-28 6-8-100 6 182H44l6-182-8 100-28-6z" fill="url(#g)"/><path d="M48 118q52 10 104 0M47 160q53 10 106 0M46 202q54 10 108 0M45 244q55 10 110 0M45 286q55 10 110 0" fill="none" stroke="' + d + '" stroke-width="2.6" opacity=".8"/><path d="M100 68v270" stroke="' + d + '" stroke-width="2.4"/>'; },
    tee: function(c, d){ return '<path d="M30 74 74 58q26 18 52 0l44 16 20 58-30 10-8-22 4 186H60l4-186-8 22-30-10z" fill="url(#g)"/><path d="M74 58q26 18 52 0" fill="none" stroke="' + d + '" stroke-width="3"/>'; }
  };
  return function(kind, c1, c2, line, tag){
    var id = 'gm' + (GCOUNT++);
    var body = S[kind](c1, line).replace(/url\(#g\)/g, 'url(#' + id + ')');
    var tw = tag ? Math.max(46, tag.length * 7.8 + 14) : 0;
    var t = tag ? '<g transform="translate(100 88) rotate(-4)"><path d="M0 0v10" stroke="#BDBDBD" stroke-width="1.4"/><rect x="' + (-tw / 2) + '" y="10" width="' + tw + '" height="24" rx="3" fill="#F4F1EA"/><text x="0" y="26" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="12" font-weight="800" fill="#111" letter-spacing=".3">' + tag + '</text></g>' : '';
    return '<svg aria-hidden="true" viewBox="0 0 200 380" width="200" height="380" xmlns="http://www.w3.org/2000/svg"><defs>' + shade(id, c1, c2) + '</defs>' + hanger() + body + t + '</svg>';
  };
})();

var LOGOS = {};
var CATIMG = {};
function escL(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function absAsset(p){
  if (!p) return '';
  var s = String(p);
  if (/^(\/|https?:|data:)/.test(s)) return s;
  return /^https?:$/.test(location.protocol) ? '/' + s : s;
}
function brandSlug(key){ return String(key || '').toLowerCase().replace(/[^0-9a-z]+/g, '-').replace(/^-|-$/g, ''); }
function logoOf(key){ return absAsset(LOGOS[brandSlug(key)] || ''); }
function itemHref(id){ return '/p/' + id + '/'; }
function brandHref(key){ return '/b/' + brandSlug(key) + '/'; }
function brandMark(key, px){ var l = logoOf(key); return l ? '<span class="blogo bn-logo"><img src="' + l + '" alt="' + escL(key) + ' 로고" loading="lazy"></span>' : '<span class="bn" style="font-size:' + px + 'px">' + escL(key) + '</span>'; }
function tileColor(key) { var h = 0; for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0; return TILE_PAL[h % TILE_PAL.length][0]; }
function tileFg(key) { var h = 0; for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0; return TILE_PAL[h % TILE_PAL.length][1]; }
function tileSize(key) { var n = key.length; return n <= 6 ? 34 : n <= 10 ? 28 : n <= 14 ? 22 : 18; }
var ART = {
cloud: function (x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M20 60 Q0 60 0 42 Q0 24 20 24 Q24 4 46 6 Q62 -6 80 8 Q104 2 110 26 Q130 28 128 46 Q126 62 106 60 Z" fill="#F6F6F6" stroke="#262421" stroke-width="3" stroke-linejoin="round"/></g>'; },
hero: function () {
  return '<svg class="hero-art" viewBox="0 0 440 360" fill="none" aria-hidden="true">' +
  '<circle cx="300" cy="96" r="62" fill="#C0101E" stroke="#262421" stroke-width="3"/>' +
  '<circle cx="300" cy="96" r="44" stroke="#F6F6F6" stroke-width="3" opacity=".35"/>' +
  ART.cloud(18, 70, 1.2) + ART.cloud(250, 190, 1.35) +
  '<path d="M60 250 Q160 150 300 160" stroke="#262421" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>' +
  '<g transform="translate(286 132) rotate(-12)"><path d="M0 28 L96 0 L52 56 L40 36 Z" fill="#F6F6F6" stroke="#262421" stroke-width="3" stroke-linejoin="round"/><path d="M40 36 L96 0 L30 30 Z" fill="#C0101E" stroke="#262421" stroke-width="3" stroke-linejoin="round"/></g>' +
  '<g transform="translate(70 238)"><rect x="0" y="22" width="78" height="88" rx="8" fill="#C0101E" stroke="#262421" stroke-width="3"/><path d="M20 22 V12 Q20 0 39 0 Q58 0 58 12 V22" stroke="#262421" stroke-width="3"/><rect x="18" y="52" width="42" height="26" rx="13" fill="#F6F6F6" stroke="#262421" stroke-width="3"/><text x="39" y="70" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,sans-serif" font-size="15" fill="#262421">¥</text></g>' +
  '<g transform="translate(150 268)"><rect x="0" y="16" width="60" height="64" rx="8" fill="#EDEDED" stroke="#262421" stroke-width="3"/><path d="M15 16 V8 Q15 0 30 0 Q45 0 45 8 V16" stroke="#262421" stroke-width="3"/></g>' +
  '<path d="M384 238 l6 -14 6 14 14 6 -14 6 -6 14 -6 -14 -14 -6z" fill="#F6F6F6" stroke="#262421" stroke-width="2.5" stroke-linejoin="round"/>' +
  '<path d="M36 40 l4 -10 4 10 10 4 -10 4 -4 10 -4 -10 -10 -4z" fill="#C0101E" stroke="#262421" stroke-width="2.5" stroke-linejoin="round"/>' +
  '</svg>'; },
shop: function () {
  return '<svg class="band-art" viewBox="0 0 260 220" fill="none" aria-hidden="true">' + ART.cloud(150, 4, .8) +
  '<rect x="30" y="70" width="200" height="140" rx="6" fill="#F6F6F6" stroke="#262421" stroke-width="3"/>' +
  '<path d="M20 70 L130 34 L240 70 Z" fill="#262421" stroke="#262421" stroke-width="3" stroke-linejoin="round"/>' +
  '<rect x="44" y="80" width="172" height="34" fill="#EDEDED" stroke="#262421" stroke-width="3"/>' +
  '<path d="M72 80 V114 M100 80 V114 M128 80 V114 M156 80 V114 M184 80 V114" stroke="#262421" stroke-width="3"/>' +
  '<rect x="50" y="128" width="72" height="82" fill="#fff" stroke="#262421" stroke-width="3"/>' +
  '<path d="M64 140 L76 136 Q86 144 96 136 L108 140 L112 160 L104 162 L104 196 L68 196 L68 162 L60 160 Z" fill="#EDEDED" stroke="#262421" stroke-width="2.5" stroke-linejoin="round"/>' +
  '<rect x="138" y="128" width="72" height="82" fill="#fff" stroke="#262421" stroke-width="3"/>' +
  '<path d="M152 140 L164 136 Q174 144 184 136 L196 140 L200 160 L192 162 L192 196 L156 196 L156 162 L148 160 Z" fill="#C0101E" stroke="#262421" stroke-width="2.5" stroke-linejoin="round"/>' +
  '<g transform="translate(222 92)"><path d="M0 0 V8" stroke="#262421" stroke-width="3"/><rect x="-12" y="8" width="24" height="34" rx="10" fill="#C0101E" stroke="#262421" stroke-width="3"/></g>' +
  '</svg>'; },
passport: function () {
  return '<svg class="guide-art" viewBox="0 0 160 160" fill="none" aria-hidden="true">' +
  '<g transform="rotate(-10 80 80)"><rect x="34" y="20" width="84" height="116" rx="10" fill="#C0101E" stroke="#262421" stroke-width="3"/><circle cx="76" cy="66" r="18" stroke="#F6F6F6" stroke-width="3"/><path d="M58 66 h36 M76 48 v36" stroke="#F6F6F6" stroke-width="2"/><rect x="54" y="98" width="44" height="6" rx="3" fill="#F6F6F6"/></g>' +
  '<g transform="rotate(8 110 100)"><path d="M96 56 h44 v80 l-7 -5 -7 5 -7 -5 -7 5 -7 -5 -9 5 z" fill="#F6F6F6" stroke="#262421" stroke-width="3" stroke-linejoin="round"/><path d="M104 72 h28 M104 84 h20 M104 96 h28 M104 108 h16" stroke="#262421" stroke-width="3" stroke-linecap="round"/></g>' +
  '<circle cx="34" cy="128" r="14" fill="#EDEDED" stroke="#262421" stroke-width="3"/><circle cx="34" cy="128" r="5" fill="#F6F6F6" stroke="#262421" stroke-width="2"/>' +
  '</svg>'; },
suitcase: function () {
  return '<svg width="120" height="110" viewBox="0 0 120 110" fill="none" aria-hidden="true">' + ART.cloud(0, 54, .9) +
  '<rect x="30" y="20" width="60" height="62" rx="10" fill="#C0101E" stroke="#262421" stroke-width="3"/><path d="M48 20 V10 h24 v10" stroke="#262421" stroke-width="3"/><circle cx="48" cy="44" r="8" fill="#EDEDED" stroke="#262421" stroke-width="2.5"/><circle cx="72" cy="58" r="7" fill="#F6F6F6" stroke="#262421" stroke-width="2.5"/>' +
  '</svg>'; }
};

var PJ = null;
var SJ = null;
var LOGO_R = {}; /* 로고 가로세로 비율 */
/* 브랜드 카드의 작은 로고 너비. 세로로 긴 로고도 가로로 긴 로고와 넓이가 비슷하게 (높이 44, 너비 120까지) */
function logoW(key){ var q = LOGO_R[brandSlug(key)] || 4; return Math.round(Math.min(120, Math.min(44, Math.sqrt(2300 / q)) * q)); }
var SM = null; /* 매장 지도: 일본·도시 모양과 동네 위치 (data/store_map.json) */
var FX = null;
var LEGAL = null;
var POSTS = [];
var BANNERS = [];
/* Google Analytics 4 측정 ID (G-XXXXXXXXXX 입력 시 메인 + 579개 정적 SEO 페이지에 자동 적용) */
var GA_ID = 'G-29FQRFHKSS';
(function(){
  if (!GA_ID) return;
  var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID); document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){ window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, {send_page_view:false});
})();
function track(ev, params){
  try { if (GA_ID && typeof window.gtag === 'function') window.gtag('event', ev, params || {}); } catch (e) {}
}
function bootJP(){
var RATE = FX.rate, app = document.getElementById('app');
var fmt = function(n){ return Math.round(n).toLocaleString('ko-KR'); };
var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
function josa(word, pair){
  var s = String(word || '').trim();
  var parts = String(pair || '을/를').split('/');
  var withB = parts[0] || '', noB = parts[1] || withB;
  if (!s) return s + withB;
  var clean = s.replace(/[\s"'’”)\]}.,!?]+$/g, '');
  var ch = clean ? clean.charAt(clean.length - 1) : '';
  var code = ch.charCodeAt(0);
  var hasB = false;
  if (code >= 0xAC00 && code <= 0xD7A3) hasB = ((code - 0xAC00) % 28) !== 0;
  else if (/[013678]/.test(ch)) hasB = true;
  else if (/[2459]/.test(ch)) hasB = false;
  else if (/[lmnrLMNR]/.test(ch)) hasB = true;
  return s + (hasB ? withB : noB);
}
var norm = function(s){ return String(s).toLowerCase().replace(/[\s'’\-]/g, ''); };
/* 상품 검색: 사람마다 다르게 적는 한글을 한 가지로 맞춘다 (자켓 → 재킷). 상품 이름과 검색어에 똑같이 쓴다 */
var KO_SP = [[/자켓|쟈켓|자킷/g, '재킷'], [/가디건/g, '카디건'], [/옥스포드/g, '옥스퍼드'], [/긴팔/g, '긴소매'], [/반팔|숏슬리브/g, '반소매'], [/스웻|맨투맨/g, '스웨트'], [/바지/g, '팬츠'], [/데님팬츠|청팬츠/g, '데님'], [/컬러|카라/g, '칼라'], [/써멀/g, '서멀'], [/무통|무스탕/g, '무톤'], [/후리스/g, '플리스'], [/슬렉스/g, '슬랙스']];
function koSp(s){ return KO_SP.reduce(function(t, r){ return t.replace(r[0], r[1]); }, s); }
/* 화면에 쓰는 날짜는 모두 「12월 24일」(월과 일 사이에서 줄이 바뀌지 않게 붙임 빈칸). 300일이 넘은 날짜만 앞에 연도를 붙인다 */
function dt(s){
  var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return '';
  return (Date.now() - Date.parse(m[0] + 'T00:00:00+09:00') > 300 * 864e5 ? m[1] + '년 ' : '') + (+m[2]) + '월\u00a0' + (+m[3]) + '일';
}
var cleanFxSource = function(s){ return String(s || '').replace(/\s*\([^)]*기준\)\s*/g, '').trim() || '고시 매매기준율'; };
function dataDateSpan(){
  var minD = (PJ && (PJ.checkedFrom || PJ.updatedAt)) || '';
  var maxD = (PJ && PJ.updatedAt) || '';
  if (PJ && PJ.items) {
    PJ.items.forEach(function(it){
      if (it.priceCheckedAt && (!maxD || String(it.priceCheckedAt) > maxD)) maxD = String(it.priceCheckedAt);
      if (it.checkedAt && (!maxD || String(it.checkedAt) > maxD)) maxD = String(it.checkedAt);
      if (it.jpCheckedAt && (!maxD || String(it.jpCheckedAt) > maxD)) maxD = String(it.jpCheckedAt);
    });
  }
  if (minD && maxD && minD !== maxD) return dt(minD) + ' ~ ' + dt(maxD);
  return dt(maxD || minD || '');
}
function paintFxChrome(){
  document.getElementById('fxText').innerHTML = '100엔 = <strong>' + RATE.toLocaleString('ko-KR',{maximumFractionDigits:2}) + '원</strong><span class="fxd"> · ' + dt(FX.date) + ' 기준</span>';
  var span = dataDateSpan();
  var src = cleanFxSource(FX.source);
  document.getElementById('footNote').textContent = (span ? '가격 확인 ' + span + ' · ' : '') + '환율 기준 ' + dt(FX.date) + ' · ' + src;
}
paintFxChrome();
var B = {}; PJ.brands.forEach(function(b){ B[b.key] = b; });
/* 상품 검색 전용. 매장 검색·가격 비교에 쓰는 원본 표기는 바꾸지 않는다. */
function searchKey(t){
  return koSp(norm(String(t || '').normalize('NFKC').replace(/[‐‑‒–−]/g, '-')));
}
var brandWords = Object.create(null);
PJ.brands.forEach(function(b){
  var names = [b.ko, b.key].concat((b.alias || '').split(/\s+/)).map(searchKey);
  brandWords[b.key] = names.filter(function(x,i){ return x.length >= 2 && names.indexOf(x) === i; });
});
var BSLUG = {}; PJ.brands.forEach(function(b){ BSLUG[brandSlug(b.key)] = b; });
/* 일본 공식몰이 한국으로 보내 주는 값(od: p 관세·세금 포함 원화, s 예상 배송비, u 주소, d 확인일, so 품절). 배송비까지 더해 비교하고, 품절이면 쓰지 않는다 */
function odPrice(d){ var o = d && d.od; return o && o.p && !o.so ? o.p + (o.s || 0) : 0; }
function buildAll(){
  return PJ.items.map(function(d, i){
    var b = B[d.brand] || {ko:d.brand, alias:'', official:'no'};
    var jp = d.yen ? d.yen * RATE / 100 / 1.1 : null;
    var krNow = d.kr && d.krSale && d.krSale < d.kr ? d.krSale : (d.kr || 0);
    var odP = d.kr ? odPrice(d) : 0, kmLow = !!(d.kr && d.km && d.km.p && d.km.p < krNow && !(odP && odP <= d.km.p));
    var odLow = !!(odP && !kmLow && odP < krNow), krb = d.kr ? (kmLow ? d.km.p : odLow ? odP : krNow) : 0;
    var slLow = !kmLow && !odLow && !!d.kr && krNow < d.kr;
    var duty = jp ? dutyOne(jp, d.cat) : 0, jpc = jp ? jp + duty : null;
    var both = !!(d.yen && d.kr), save = both ? krb - jpc : null, pct = both ? save / krb * 100 : null;
    return Object.assign({}, d, {id:i, ko:b.ko, official:b.official, brandLine:b.ko + ' · ' + d.brand, jp:jp, krb:krb, kmLow:kmLow, odLow:odLow, slLow:slLow, duty:duty, jpc:jpc, both:both, save:save, pct:pct,
      hay: [b.ko,b.alias,d.brand,d.name,d.name_ko,d.code,d.cat].map(searchKey).join(' '),
      searchCode: searchKey(d.code), modelWords: [d.name,d.name_ko,d.code].join(' ').normalize('NFKC').toLowerCase().split(/[^a-z0-9]+/)});
  });
}
/* 순위 기준: 한국은 편집샵 판매가(할인 중이면 할인가)와 공식몰 직배송가(배송비 포함), KREAM 최저가 중 낮은 값, 일본은 환급가 + (한 상품만으로 $800 초과 시) 자진신고 예상 세금 */
function dutyOne(v, cat){
  var u = validUsd(FX.usd); if (!u || !v) return 0;
  var lim = 800 * u; if (v <= lim) return 0;
  var t = (v - lim) * effRate({v: v, cat: cat});
  return t - Math.min(t * 0.3, 200000);
}
function krbLabel(d){ return '한국가'; }
/* 한국가 출처. 목록·상품 화면·다시 계산하기가 모두 이것을 쓴다(build.py kr_source 와 같은 규칙). short: 목록의 짧은 이름, basis: 문장용, keep: 할인 없이 계산하는 단추, was: 지난 판매가인지 */
function krSource(d){
  var ks = String((d && d.ks) || '');
  if (/슬로우스테디/.test(ks)) return {short:'슬로우스테디', basis:'국내 편집샵 판매가', keep:'판매가 그대로'};
  if (/아이엠샵/.test(ks)) return {short:'아이엠샵', basis:'국내 편집샵 판매가', keep:'판매가 그대로'};
  if (/스컬프/.test(ks)) return {short:'스컬프', basis:'국내 편집샵 판매가', keep:'판매가 그대로'};
  if (/편집샵/.test(ks)) return {short:'편집샵', basis:'국내 편집샵 판매가', keep:'판매가 그대로'};
  if (/KREAM/.test(ks)) {
    if (/발매가/.test(ks)) return {short:'KREAM 발매가', basis:'KREAM에 적힌 발매가', keep:'발매가 그대로', was:true};
    if (/스토어|브랜드샵/.test(ks)) return {short:'KREAM 스토어', basis:'KREAM 브랜드 스토어 판매가', keep:'판매가 그대로'};
    if (/희망가/.test(ks)) return {short:'KREAM', basis:'KREAM 판매 희망가', keep:'이 가격 그대로'};
    if (/즉시구매가/.test(ks)) return {short:'KREAM', basis:'KREAM 즉시구매가', keep:'이 가격 그대로'};
    return {short:'KREAM', basis:'KREAM 거래 시세', keep:'시세 그대로'};
  }
  if (/코오롱몰/.test(ks)) return {short:'코오롱몰', basis:'코오롱몰 판매가', keep:'판매가 그대로'};
  if (/공식/.test(ks)) return {short:'공식몰', basis:'국내 공식 정가', keep:'정가 그대로'};
  return {short:'국내 판매처', basis:'국내 판매처 가격', keep:'판매가 그대로'};
}
function krShopName(d){ return krSource(d).short; }
function krShopShort(d){
  if (d && d.kmLow) return 'KREAM 최저가';
  if (d && d.odLow) return '공식몰 직배송';
  if (d && d.slLow) return krShopName(d) + ' 할인가';
  return krShopName(d);
}
/* 일본 매장이 세일 중이면 build.py 가 yen 을 세일가로, yenList 를 정가로 넣어 준다 */
function jpOnSale(d){ return !!(d && d.yenList && d.yenList > d.yen); }
function jpSaleTxt(s){ return '정가 ' + yen(s.yenList) + '에서 ' + Math.round((1 - s.yen / s.yenList) * 100) + '% 내린 값으로 계산했어요. <span class="ib">세일이 끝나면 정가로 바뀌어요.</span>'; }
function jpSubShort(d){
  if (d && d.duty) return '환급 후 + 관세';
  if (needsBundle(d)) return '합산 면세 시';
  return '면세 환급 후';
}
/* 견주는 금액의 이름은 어디서나 「한국가」 「일본가」. 일본가의 작은 설명은 jpSubShort */
function jpcLabel(d){ return '일본가'; }
var ALL = buildAll();
var S = {cat:'전체', pb:'전체', q:'', srN:12, srSide:'전체', srHideSo:false, srFOpen:false, mapB:null, mapI:0, mapKeys:[], stHash:'', stQ:'', stI:0, stKey:'', stF:'전체', stN:8, stAsk:null, view:'item', brand:'전체', sort:'pct', gap:false, hideSo:false, showOld:false, rkFOpen:false, brN:10, rankN:8, bGen:'전체', jpB:'전체', jpN:8, bpSlug:'', bpCat:'전체', bpSort:'pct', bpSide:'전체', bpPb:'전체', bpHideSo:false, bpFOpen:false, bpN:24, navDepth:0};
var IS_WEB = /^https?:$/.test(location.protocol);
function pathItemId(){
  var m = location.pathname.match(/^\/p\/(\d+)\/?$/);
  return m ? Number(m[1]) : null;
}
function pathBrandSlug(){
  var m = location.pathname.match(/^\/b\/([^\/]+)\/?$/);
  if (!m) return null;
  try { return decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return m[1].toLowerCase(); }
}
/* 읽을거리: 운영자가 쓴 글(data/posts.json, /read/<slug>/) */
function pathRead(){ var m = location.pathname.match(/^\/read\/([^\/]+)\/?$/); return m ? m[1] : null; }
function pathList(){ return /^\/l\/?$/.test(location.pathname); }
function routeKey(){
  var pid = pathItemId();
  if (pid != null) return '/p/' + pid + '/';
  var bsl = pathBrandSlug();
  if (bsl != null) return '/b/' + bsl + '/';
  if (pathList()) return '/l/' + location.hash;
  if (pathRead() != null) return '/read/' + pathRead() + '/';
  return location.hash || '#/';
}
function isItemKey(k){ return /^(\/p\/|#\/item\/)/.test(String(k || '')); }
function goItem(id){
  var cur = routeKey();
  if (cur && !isItemKey(cur)) saveListState();
  if (IS_WEB) {
    var target = '/p/' + id + '/';
    if (location.pathname !== target || location.hash) history.pushState(null, '', target);
    route();
  } else {
    var h = '#/item/' + id;
    if (location.hash === h) route(); else location.hash = h;
  }
}
function goBrand(keyOrSlug){
  var b = B[keyOrSlug] || BSLUG[String(keyOrSlug || '').toLowerCase()];
  var slug = b ? brandSlug(b.key) : String(keyOrSlug || '').toLowerCase();
  if (!slug) return goHash('#/brands');
  var cur = routeKey();
  if (cur && !isItemKey(cur)) saveListState(cur);
  if (IS_WEB) {
    var target = '/b/' + slug + '/';
    if (location.pathname !== target || location.hash) history.pushState(null, '', target);
    route();
  } else {
    var h = '#/b/' + slug;
    if (location.hash === h) route(); else location.hash = h;
  }
}
function goHash(h){
  var nh = (!h || h === '/' || h === '/#/' || h === '#/') ? '#/' : String(h).replace(/^\/(?=#\/)/, '');
  if (IS_WEB && location.pathname !== '/') {
    var url = nh === '#/' ? '/' : '/' + nh;
    history.pushState(null, '', url);
    route();
    return;
  }
  if ((location.hash || '#/') === nh) route();
  else location.hash = nh;
}
function goRoute(target){
  var t = String(target || '');
  var pm = t.match(/^\/p\/(\d+)\/?$/);
  if (pm) return goItem(Number(pm[1]));
  var hm = t.match(/^#\/item\/(\d+)$/);
  if (hm) return goItem(Number(hm[1]));
  var bm = t.match(/^\/b\/([^\/]+)\/?$/) || t.match(/^#\/b\/([^\/]+)\/?$/);
  if (bm) return goBrand(bm[1]);
  return goHash(t);
}
function saveListState(key){
  try {
    sessionStorage.setItem('jp_list_state', JSON.stringify({
      hash: key || routeKey(),
      y: window.scrollY || 0,
      mobileOpen: innerWidth <= 760 ? Array.from(app.querySelectorAll('#taxPlan[open],.stop-list[open],.jm.show-map'),function(el){return el.id || (el.matches('.jm') ? 'map' : 'stops');}) : [],
      cat: S.cat, pb: S.pb, brand: S.brand, sort: S.sort, view: S.view, gap: S.gap, hideSo: S.hideSo, showOld: S.showOld,
      homeSort: S.homeSort, rankN: S.rankN, brN: S.brN, bGen: S.bGen, jpB: S.jpB, jpN: S.jpN, srN: S.srN, srSide: S.srSide, srHideSo: S.srHideSo,
      bpSlug: S.bpSlug, bpCat: S.bpCat, bpSort: S.bpSort, bpSide: S.bpSide, bpPb: S.bpPb, bpHideSo: S.bpHideSo, bpN: S.bpN,
      stHash: S.stHash, stQ: S.stQ, stI: S.stI, stKey: S.stKey, stF: S.stF, stN: S.stN
    }));
  } catch (e) {}
}
function popListState(targetKey){
  try {
    var raw = sessionStorage.getItem('jp_list_state');
    if (!raw) return null;
    var st = JSON.parse(raw);
    if (st && st.hash === targetKey) {
      ['homeSort','cat','pb','brand','sort','view','gap','hideSo','showOld','rankN','brN','jpB','jpN','srN','srSide','srHideSo','bpSlug','bpCat','bpSort','bpSide','bpPb','bpHideSo','bpN','stHash','stQ','stI','stKey','stF','stN'].forEach(function(k){ if (st[k] != null) S[k] = st[k]; });
      sessionStorage.removeItem('jp_list_state');
      return st;
    }
  } catch (e) {}
  return null;
}
function hwrap(inner, cls){
  return '<div class="hscroll' + (cls ? ' ' + cls : '') + '"><button type="button" class="hs-btn l" data-hs="-1" aria-label="왼쪽으로 스크롤" hidden>‹</button>' + inner + '<button type="button" class="hs-btn r" data-hs="1" aria-label="오른쪽으로 스크롤" hidden>›</button></div>';
}
function syncHscroll(){
  app.querySelectorAll('.hscroll').forEach(function(w){
    var box = w.querySelector('.stories, .chips, .frow, .grid');
    if (!box) return;
    var lb = w.querySelector('.hs-btn.l'), rb = w.querySelector('.hs-btn.r');
    function upd(){
      var max = Math.max(0, box.scrollWidth - box.clientWidth);
      var atStart = box.scrollLeft <= 4;
      var atEnd = max <= 4 || box.scrollLeft >= max - 4;
      if (lb) lb.hidden = atStart;
      if (rb) rb.hidden = atEnd;
      w.classList.toggle('hs-end', atEnd);
    }
    if (!box.dataset.hsBound) {
      box.dataset.hsBound = '1';
      box.addEventListener('scroll', upd, {passive: true});
    }
    upd();
  });
}
window.addEventListener('resize', syncHscroll, {passive: true});
var FAV = []; try { FAV = JSON.parse(localStorage.getItem('jp_fav') || '[]'); } catch (e) { FAV = []; }
var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.4-9.3-9.2C1.5 8 3.6 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.6 0 5.7 3.5 4.5 6.8-1.8 4.8-9.3 9.2-9.3 9.2z"/></svg>';
function isFav(d){ return FAV.indexOf(ckey(d)) >= 0; }
function favTag(d){ return '<span class="fav' + (isFav(d) ? ' on' : '') + '" role="button" tabindex="0" aria-pressed="' + isFav(d) + '" aria-label="관심 상품 ' + (isFav(d) ? '해제' : '저장') + '" data-fav="' + esc(ckey(d)) + '">' + HEART + '</span>'; }
/* 관심 상품 가격 변화. jp_favp: 상품마다 저장한 날의 {j:일본 환급가(원), y:엔 정가, k:한국 최저가, t:날짜, sj·sk:마지막으로 「내 여행」에서 본 값} */
var FAVP = {}; try { FAVP = JSON.parse(localStorage.getItem('jp_favp') || '{}') || {}; } catch (e) { FAVP = {}; }
function favItem(k){ if (!favItem.m) { favItem.m = {}; ALL.forEach(function(d){ favItem.m[ckey(d)] = d; }); } return favItem.m[k]; }
function favWon(d){ return Math.round(d.jpc || d.jp || 0); }
function favDay(){ var d = new Date(), z = function(n){ return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
function favSync(){
  var ch = false;
  FAV.forEach(function(k){ var d = favItem(k), w = d && favWon(d); if (w && !FAVP[k]) { FAVP[k] = {j: w, y: d.yen || 0, k: Math.round(d.krb || 0), t: favDay(), sj: w, sk: Math.round(d.krb || 0)}; ch = true; } });
  Object.keys(FAVP).forEach(function(k){ if (FAV.indexOf(k) < 0) { delete FAVP[k]; ch = true; } });
  if (ch) favSave();
}
function favSave(){ try { localStorage.setItem('jp_favp', JSON.stringify(FAVP)); } catch (e) {} }
/* 의미 있는 변화만 센다: 1,000원 이상. 엔 정가가 그대로인 환율 변화는 매일 조금씩 움직이므로 2% 이상일 때만 */
function favDiff(now, was, sameYen){ var x = now - was; return was && now && Math.abs(x) >= Math.max(1000, sameYen ? was * .02 : 0) ? x : 0; }
function favChg(d){
  var p = FAVP[ckey(d)]; if (!p) return null;
  var w = favWon(d), k = Math.round(d.krb || 0), same = (d.yen || 0) === p.y;
  return {jp: favDiff(w, p.j, same), kr: favDiff(k, p.k), yen: (d.yen || 0) - p.y, t: p.t, fresh: favDiff(w, p.sj, same) < 0 || favDiff(k, p.sk) < 0};
}
function favNote(d){
  var c = favChg(d); if (!c) return '';
  var h = '';
  if (c.jp) h += '<b class="' + (c.jp < 0 ? 'd' : '') + '">일본가 ' + fmt(Math.abs(c.jp)) + '원 ' + (c.jp < 0 ? '내려감' : '올라감') + '</b><span>' + (c.yen * c.jp > 0 ? '판매가 ¥' + Math.abs(c.yen).toLocaleString('ja-JP') + (c.yen < 0 ? ' 인하' : ' 인상') : '환율 변화') + '</span>';
  if (c.kr) h += '<b class="' + (c.kr < 0 ? 'd' : '') + '">한국가 ' + fmt(Math.abs(c.kr)) + '원 ' + (c.kr < 0 ? '내려감' : '올라감') + '</b>';
  return '<div class="fp' + (c.jp < 0 || c.kr < 0 ? ' dn' : '') + '">' + h + '<span>' + dt(c.t) + ' 저장' + (h ? '했을 때와 비교' : ' · 가격 그대로') + '</span></div>';
}
function favDrops(fresh){ return FAV.map(favItem).filter(function(d){ var c = d && favChg(d); return c && (c.jp < 0 || c.kr < 0) && (!fresh || c.fresh); }); }
function favSeen(){ FAV.forEach(function(k){ var p = FAVP[k], d = favItem(k); if (p && d) { p.sj = favWon(d); p.sk = Math.round(d.krb || 0); } }); favSave(); favDot(); }
function favDot(){ var on = favDrops(true).length > 0; document.querySelectorAll('#tripNav, #tripTab, .tabbar a[data-tab="trip"]').forEach(function(a){ a.classList.toggle('has-new', on); }); }
function favAlert(){ var n = favDrops(true).length; return n ? '<a class="fp-al" href="/#/saved"><span>관심 상품 <em>' + n + '개</em>의 가격이 내려갔어요</span><i aria-hidden="true">→</i></a>' : ''; }
/* 기기 연동: 로그인한 회원의 관심 상품·쇼핑 리스트를 supabase user_lists 와 맞춘다.
   jp_sync = {u:회원, f:관심 상품, c:쇼핑 리스트} 는 마지막으로 맞춘 목록. 이것과 비교해 이 기기와 서버에서 각각 담고 뺀 것을 모두 살린다.
   개인정보처리방침을 바꾸면 7일 전부터 알리기로 했으므로 실제 사이트에서는 시행일부터 켠다(?pf=1 로 먼저 시험) */
var SY_FROM = Date.parse('2027-01-01T00:00:00+09:00'), SY = {ok: null, none: false, busy: false, again: false, timer: null, at: 0};
/* 현지 소식은 개인정보처리방침·이용약관을 바꾼 뒤 시행일부터 켠다(?pf=1 로 먼저 시험) */
var NW_FROM = Date.parse('2027-01-02T00:00:00+09:00'), NW = {key: '', list: [], ok: false, none: false, open: '', rep: null, flag: null, del: null, adel: null, all: false, busy: false};
function syOn(){ return (!LIVE || PF_EARLY || Date.now() >= SY_FROM) && !(LIVE && SY.none); }
function syKeys(a){ var o = {}; return (Array.isArray(a) ? a : []).filter(function(k){ return typeof k === 'string' && k && k.length < 200 && !o[k] && (o[k] = 1); }).slice(0, 500); }
function syMerge(L, R, B){ var has = function(a, k){ return a.indexOf(k) >= 0; }; return R.filter(function(k){ return has(L, k) || !has(B, k); }).concat(L.filter(function(k){ return !has(R, k) && !has(B, k); })); }
function sySame(a, b){ return a.length === b.length && a.slice().sort().join('\n') === b.slice().sort().join('\n'); }
function sySoon(){ if (!RV.uid || !syOn()) return; clearTimeout(SY.timer); SY.timer = setTimeout(syNow, 900); }
function syNow(tries){
  clearTimeout(SY.timer); SY.timer = null;
  var uid = RV.uid; tries = tries > 0 ? tries : 0;
  if (!uid || !BE || !BE.sb || !syOn()) return;
  if (SY.busy && !tries) { SY.again = true; return; }
  SY.busy = true; SY.at = Date.now();
  var tb = function(){ return BE.sb.from('user_lists'); };
  tb().select('fav,cart,rev').eq('user_id', uid).maybeSingle().then(function(x){
    if (x.error) throw x.error;
    if (RV.uid !== uid) return true;
    var b = {}; try { b = JSON.parse(localStorage.getItem('jp_sync') || '{}') || {}; } catch (e) {}
    var other = !!(b.u && b.u !== uid), row = x.data, rec = {}, seen = {}; /* 다른 회원이 쓰던 기기면 그 사람의 목록을 섞지 않는다 */
    ((row && Array.isArray(row.fav)) ? row.fav : []).forEach(function(o){ if (o && typeof o.c === 'string') rec[o.c] = o; });
    var rf = syKeys(Object.keys(rec).length ? row.fav.map(function(o){ return o && o.c; }) : []), rc = syKeys(row && row.cart);
    var lf = other ? [] : syKeys(FAV), lc = other ? [] : syKeys(CART), bf = other || !b.u ? [] : syKeys(b.f), bc = other || !b.u ? [] : syKeys(b.c);
    var mf = syMerge(lf, rf, bf), mc = syMerge(lc, rc, bc), got = mf.concat(mc).filter(function(k){ return lf.indexOf(k) < 0 && lc.indexOf(k) < 0 && !seen[k] && (seen[k] = 1); }).length;
    var chF = !sySame(mf, FAV), chC = !sySame(mc, CART);
    mf.forEach(function(k){ /* 비교 기준은 먼저 저장한 날의 가격 */
      var o = rec[k], q = other ? null : FAVP[k]; if (!o || !(o.j > 0) || !/^\d{4}-\d\d-\d\d$/.test(o.t)) return;
      if (!q || o.t < q.t) { FAVP[k] = {j: +o.j, y: +o.y || 0, k: +o.k || 0, t: o.t, sj: q ? q.sj : +o.j, sk: q ? q.sk : +o.k || 0}; chF = true; }
    });
    if (chF) { FAV = mf; try { localStorage.setItem('jp_fav', JSON.stringify(FAV)); } catch (e) {} favSync(); favSave(); }
    if (chC) { CART = mc; try { localStorage.setItem('jp_cart', JSON.stringify(CART)); } catch (e) {} }
    var out = mf.map(function(k){ var q = FAVP[k]; return q ? {c: k, j: q.j, y: q.y, k: q.k, t: q.t} : (rec[k] || {c: k}); });
    var sig = function(a){ return a.map(function(o){ return [o.c, o.j || 0, o.y || 0, o.k || 0, o.t || ''].join('|'); }); };
    var done = function(){
      try { localStorage.setItem('jp_sync', JSON.stringify({u: uid, f: mf, c: mc})); } catch (e) {}
      var was = SY.ok; SY.ok = true;
      if (chF || chC || was !== true) syPaint(chF, chC);
      if (got && (chF || chC)) toast('<b>다른 기기에서 담은 상품을 불러왔어요</b><span>' + got + '개를 이 기기에도 담았어요.</span>');
      return true;
    };
    if (row && sySame(rc, mc) && sySame(sig(rf.map(function(k){ return rec[k]; })), sig(out))) return done();
    var now = new Date().toISOString();
    return (row ? tb().update({fav: out, cart: mc, rev: (row.rev || 0) + 1, updated_at: now}).eq('user_id', uid).eq('rev', row.rev).select('rev') : tb().insert({user_id: uid, fav: out, cart: mc, rev: 1}).select('rev')).then(function(w){
      if (w.error && w.error.code !== '23505') throw w.error;
      if (w.error || !w.data || !w.data.length) { if (tries >= 3) throw new Error('sync conflict'); return false; } /* 그 사이 다른 기기가 저장함: 다시 읽고 합친다 */
      return done();
    });
  }).then(function(ok){
    if (ok === false) return syNow(tries + 1);
    SY.busy = false; if (SY.again) { SY.again = false; sySoon(); }
  }, function(err){
    SY.busy = false; SY.again = false; SY.ok = false; SY.none = /PGRST205|42P01/.test(String(err && err.code)); console.warn('JP sync', err); syPaint();
  });
}
function syPaint(f, c){
  if (f) { document.querySelectorAll('[data-fav]').forEach(function(el){ var on = FAV.indexOf(el.dataset.fav) >= 0; el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); if (el.classList.contains('favbtn')) el.lastChild.textContent = on ? ' 관심 상품에 저장됨' : ' 관심 상품 저장'; }); drawFavNav(); favDot(); }
  if (c) drawCartBtn();
  if (/^#\/(saved|trip)/.test(location.hash) && pathItemId() == null && pathBrandSlug() == null) { if (f) { var y = window.scrollY; tripPage(); window.scrollTo(0, y); } else { var l = document.getElementById('syLine'); if (l) l.outerHTML = syLine(); } }
}
function syLine(){
  if (!syOn() || (BE && BE.mode !== 'sb') || (!BE && needsAuthNow())) return '<div id="syLine" hidden></div>'; /* 로그인 확인 전에는 비워 둔다 */
  if (!RV.uid) return '<div class="sy" id="syLine"><span>카카오로 로그인하면 휴대폰과 컴퓨터에서 같은 목록이 보여요.</span><button type="button" data-login="1">로그인</button></div>';
  return '<div class="sy' + (SY.ok ? ' ok' : '') + '" id="syLine" role="status"><span>' + (SY.ok ? '카카오 계정에 저장했어요. 다른 기기에서 로그인해도 같은 목록이 보여요.' : SY.ok === false ? '지금은 이 기기에만 저장돼 있어요. 잠시 뒤 다시 맞춰 볼게요.' : '목록을 맞추고 있어요…') + '</span></div>';
}
document.addEventListener('visibilitychange', function(){
  if (document.visibilityState === 'hidden') { if (SY.timer) syNow(); }
  else if (Date.now() - SY.at > 20000) syNow();
});
function drawFavNav(){ var a = document.getElementById('favNav'); if (a) a.innerHTML = '관심 상품' + (FAV.length ? '<span class="fc">' + FAV.length + '</span>' : ''); }
function toggleFav(k){
  var i = FAV.indexOf(k); if (i >= 0) FAV.splice(i, 1); else FAV.push(k);
  try { localStorage.setItem('jp_fav', JSON.stringify(FAV)); } catch (e) {}
  var on = FAV.indexOf(k) >= 0;
  document.querySelectorAll('[data-fav]').forEach(function(el){ if (el.dataset.fav === k) { el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); if (el.classList.contains('favbtn')) el.lastChild.textContent = on ? ' 관심 상품에 저장됨' : ' 관심 상품 저장'; } });
  favSync(); sySoon(); favDot(); drawFavNav(); if (pathItemId() != null) { var fb = document.querySelector('.dact'), fo = fb && fb.nextElementSibling; if (fo && fo.classList.contains('fp')) fo.remove(); if (fb && on && favItem(k)) fb.insertAdjacentHTML('afterend', favNote(favItem(k))); }
  toast(on ? '관심 상품에 저장했어요' : '관심 상품에서 뺐어요');
  if (/^#\/(saved|trip)/.test(location.hash)) { var yF = window.scrollY; tripPage(); window.scrollTo(0, yF); }
}
document.addEventListener('click', function(e){
  var t = e.target.closest('[data-fav]'); if (!t) return;
  e.preventDefault(); e.stopPropagation(); toggleFav(t.dataset.fav);
}, true);
document.addEventListener('keydown', function(e){ var t = e.target.closest && e.target.closest('.fav[data-fav]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleFav(t.dataset.fav); } }, true);
var CG = [['전체', null], ['재킷', ['재킷']], ['코트', ['코트']], ['셔츠', ['셔츠']], ['티·스웨트·니트', ['티셔츠', '스웨트', '니트']], ['팬츠', ['팬츠']], ['데님', ['데님']], ['신발', ['신발']], ['가방·잡화', ['가방', '모자', '지갑', '액세서리', '주얼리', '안경', '시계']], ['셋업', ['셋업']], ['기타 의류', ['의류']]];
/* 큰 종류 다섯 가지: 첫 화면 단추와 순위 위쪽 줄. 고르면 그 안의 작은 종류가 한 줄 더 나온다. 새 종류(cat)를 쓰면 여기에도 넣는다 */
var KG = [
  ['아우터', ['재킷', '코트', '셋업', '의류'], '<path d="M9 4 5 6.5 3 13l3 .8V20h12v-6.2l3-.8-2-6.5L15 4"/><path d="M9 4l3 4 3-4M12 8v12"/>'],
  ['상의', ['셔츠', '티셔츠', '스웨트', '니트'], '<path d="M9 4 3 7l1.8 4L7 10v10h10V10l2.2 1L21 7l-6-3a3 3 0 0 1-6 0z"/>'],
  ['하의', ['팬츠', '데님'], '<path d="M7 4h10l1.5 16h-5L12 10l-1.5 10h-5L7 4zM6.7 7.5h10.6"/>'],
  ['신발', ['신발'], '<path d="M3 8v9h18v-2.5c0-1.5-1-2.3-2.5-2.7L14.5 10.7 11 7 9 9C7 9.500 5 9.300 3 8z"/><path d="M3 14.5h18M11.800 11.300l1.600-1.400"/>'],
  ['가방·잡화', ['가방', '모자', '지갑', '액세서리', '주얼리', '안경', '시계'], '<path d="M5 9h14l1 11H4L5 9z"/><path d="M9 11.500V7.500a3 3 0 0 1 6 0v4"/>']
];
function kgOf(n){ return KG.filter(function(g){ return g[0] === n || (g[1].length > 1 && g[1].indexOf(n) >= 0); })[0] || null; }
function catsOf(n){ var g = KG.concat(CG).filter(function(c){ return c[0] === n; })[0]; return g ? g[1] : (kgOf(n) ? [n] : null); } // 모르는 이름(예전에 저장된 필터)이면 거르지 않는다
function kindN(L, n){ var c = catsOf(n); return c ? L.filter(function(d){ return c.indexOf(d.cat) >= 0; }).length : L.length; }
/* 장르: 브랜드마다 하나(products.json 의 brands[].genre). 브랜드 화면 위쪽 줄에서 고른다 */
var GN = [
  ['아메카지·데님', '미국 빈티지 옷과 청바지가 바탕이에요.'],
  ['미니멀', '장식을 줄이고 소재와 모양을 살렸어요.'],
  ['디자이너', '무늬나 모양에 개성이 뚜렷해요.'],
  ['아웃도어·기능성', '기능성 소재로 활동하기 편해요.'],
  ['스니커즈', '편하게 신는 운동화가 중심이에요.'],
  ['가방·시계·소품', '옷보다 가방, 시계, 소품이 중심이에요.']
];
function genreIn(L){ return S.bGen === '전체' ? L : L.filter(function(b){ return b.genre === S.bGen; }); }
function genreBar(){
  var g = GN.filter(function(x){ return x[0] === S.bGen; })[0], chip = function(v, t){ return '<button type="button" class="chip' + (S.bGen === v ? ' on' : '') + '" aria-pressed="' + (S.bGen === v) + '" data-bgen="' + v + '">' + t + '</button>'; };
  return '<div class="rk-kind gn-bar">' + hwrap('<div class="frow" role="group" aria-label="장르">' + chip('전체', '전체') + GN.map(function(x){ var n = PJ.brands.filter(function(b){ return b.genre === x[0]; }).length; return n ? chip(x[0], x[0] + ' ' + n) : ''; }).join('') + '</div>') + (g ? '<p class="gn-say">' + g[1] + '</p>' : '') + '</div>';
}
/* 첫 화면: 종류 단추 다섯 개 → 그 종류의 절약률 순위 */
function kindNav(){ return '<div class="kinds" role="group" aria-label="종류로 보기">' + KG.map(function(g){ return '<button type="button" data-kind="' + g[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + g[2] + '</svg>' + g[0] + '</button>'; }).join('') + '</div>'; }
/* 순위 위쪽: 큰 종류 한 줄 + 고른 종류 안의 작은 종류 한 줄 */
function kindBar(L){
  var g = kgOf(S.cat), chip = function(on, v, t){ return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-fc="' + v + '">' + t + '</button>'; };
  var h = '<div class="rk-kind">' + hwrap('<div class="frow" role="group" aria-label="종류">' + chip(S.cat === '전체', '전체', '전체') + KG.map(function(x){ var n = kindN(L, x[0]); return n || x === g ? chip(x === g, x[0], x[0] + ' ' + n) : ''; }).join('') + '</div>');
  if (g && g[1].length > 1) h += hwrap('<div class="frow rk-sub" role="group" aria-label="' + g[0] + ' 안에서 고르기">' + chip(S.cat === g[0], g[0], g[0] + ' 전체') + g[1].map(function(c){ var n = L.filter(function(d){ return d.cat === c; }).length; return n || S.cat === c ? chip(S.cat === c, c, c + ' ' + n) : ''; }).join('') + '</div>');
  return h + '</div>';
}
var PB = [['전체', 0, 1e12], ['10만 원 이하', 0, 100000], ['10~30만 원', 100000, 300000], ['30~50만 원', 300000, 500000], ['50만 원 이상', 500000, 1e12]];
function passF(d){
  var g = S.cat === '전체' ? null : catsOf(S.cat), b = PB.filter(function(c){ return c[0] === S.pb; })[0];
  if (g && g.indexOf(d.cat) < 0) return false;
  if (b && b[0] !== '전체') { var v = d.jp || 0; if (!d.yen || v < b[1] || v >= b[2]) return false; }
  return true;
}
/* gone = 일본 판매 페이지 자체가 없어진 상품. 지금 살 수 있는지 모르므로 품절처럼 다루고 순위에서는 뺀다 */
function gone(d){ return !!(d && d.jpGone === true); }
function soldOut(d){ return !!(d && (d.jpSoldOut === true || d.jpGone === true)); }
function soLabel(d){ return gone(d) ? '일본 판매 페이지 없음' : '일본 온라인 품절'; }
function onlineName(s){ var n = String(s.urlShop || '일본 판매처'); return /공식몰$/.test(n) ? n : n + ' 온라인몰'; }
function soDate(d){ return d && d.jpCheckedAt ? dt(d.jpCheckedAt) : ''; }
function soRank(a, b){ return (soldOut(a) ? 1 : 0) - (soldOut(b) ? 1 : 0); }
function sortF(a, b){ return soRank(a, b) || sortF0(a, b); }
function sortF0(a, b, mode){ mode = mode || S.sort; return mode === 'low' ? (a.jp || 9e9) - (b.jp || 9e9) : mode === 'amt' ? (b.save || -9e9) - (a.save || -9e9) : (b.pct || -999) - (a.pct || -999); }
function filterBar(list){
  var on = S.cat !== '전체' || S.pb !== '전체';
  return '<div class="fbar">' +
    hwrap('<div class="frow" role="group" aria-label="종류"><span class="fl">종류</span>' + [['전체', null]].concat(KG).map(function(c){ var n = c[1] ? list.filter(function(d){ return c[1].indexOf(d.cat) >= 0; }).length : list.length, on1 = c[1] ? kgOf(S.cat) === c : S.cat === '전체'; return n || on1 ? '<button type="button" class="chip' + (on1 ? ' on' : '') + '" data-fc="' + c[0] + '">' + c[0] + (c[1] ? ' ' + n : '') + '</button>' : ''; }).join('') + '</div>') +
    hwrap('<div class="frow" role="group" aria-label="일본가"><span class="fl">가격</span>' + PB.map(function(c){ return '<button type="button" class="chip' + (S.pb === c[0] ? ' on' : '') + '" data-fp="' + c[0] + '">' + c[0] + '</button>'; }).join('') + '</div>') +
    (on ? '<div class="fsum"><span>필터 적용 중 · 가격은 일본가 기준</span><button type="button" data-act="freset">필터 지우기</button></div>' : '') + '</div>';
}
function sortSeg(){ return '<div class="seg"><button type="button" data-sort="pct" class="' + (S.sort==='pct'?'on':'') + '">절약률순</button><button type="button" data-sort="amt" class="' + (S.sort==='amt'?'on':'') + '">절약 금액순</button><button type="button" data-sort="low" class="' + (S.sort==='low'?'on':'') + '">낮은 가격순</button></div>'; }
function offInfo(o){
  if (o === 'jp') return {t:'일본 전용', bg:'#EDEDED', fg:'#1C1C1E', tags:[['일본 전용','#1C1C1E','#FFFFFF'],['국내 판매처 없음','#EDEDED','#3A3A3C']]};
  if (o === 'yes') return {t:'국내 공식 있음', bg:'#EFEFEF', fg:'#3A3A3C', tags:[['국내 공식 있음','#EFEFEF','#3A3A3C']]};
  if (o === 'no') return {t:'국내 공식 없음 · 편집샵', bg:'#F2F2F7', fg:'#3A3A3C', tags:[['국내 공식 없음','#F2F2F7','#3A3A3C'],['편집샵','#F2F2F7','#3A3A3C']]};
  return {t:'공식처 확인 중', bg:'#FFF4E0', fg:'#7A4700', tags:[['공식처 확인 중','#FFF4E0','#7A4700']]};
}
function offBadges(o){
  var info = offInfo(o);
  return '<span class="obadges">' + info.tags.map(function(t){ return '<span class="obadge" style="background:' + t[1] + ';color:' + t[2] + '">' + t[0] + '</span>'; }).join('') + '</span>';
}
/* 브랜드 카드에는 국내 판매 여부를 알려 주는 표시 하나만. 일본 전용 브랜드는 맨 아래 줄에 「일본 전용 가격」이 있어 「국내 판매처 없음」을 남긴다 */
function offBadge1(o){ var t = offInfo(o).tags, x = o === 'jp' ? t[1] : t[0]; return '<span class="obadges"><span class="obadge" style="background:' + x[1] + ';color:' + x[2] + '">' + x[0] + '</span></span>'; }
/* 한국 → 일본 가격. 줄이 바뀌어도 나라 이름과 금액은 갈라지지 않게 묶는다 */
function krJp(d){ return '<span class="nb">한국 ' + fmt(d.krb) + '원</span> <span class="nb">→ ' + (innerWidth <= 760 ? '면세 후 ' : '일본 ') + fmt(d.jpc) + '원</span>'; }
function miniThumb(d){
  var k = ckey(d), rk = typeof rkGet === 'function' ? rkGet(k) : null;
  var L = typeof rvList === 'function' ? rvList(k) : [];
  var rvImg = null; L.some(function(r){ if (r.photos && r.photos.length) { rvImg = r.photos[0].url; return true; } });
  var src = rvImg || (rk && rk.img) || (ALLOW_SHOP_PHOTO && d.ph ? photoUrl(d.ph, 180) : '') || absAsset(CATIMG[d.tone] || CATIMG[d.it] || '');
  if (src) {
    var example = !(rvImg || (rk && rk.img) || (ALLOW_SHOP_PHOTO && d.ph));
    return '<span class="rel-th' + (example ? ' is-example' : '') + '"><img src="' + esc(src) + '" alt="' + esc(example ? d.cat + ' 예시 그림' : nameOf(d)) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.innerHTML=iconSvg(\'' + esc(d.cat) + '\',28)"></span>';
  }
  return '<span class="mi" style="background:' + iconBg(d.cat) + '">' + iconSvg(d.cat, 30) + '</span>';
}
function badgeOf(d){
  if (d.both) return jpDeal(d) ? ['<span class="svp"><b>' + Math.round(d.pct) + '%</b><small>절약</small></span>'] : ['<span class="badge" style="background:#F6F6F6;color:var(--n-ink)">' + resultLabel(d) + '</span>'];
  if (d.yen) return ['<span class="badge" style="background:' + (d.official==='jp'?'#F4F4F4;color:var(--n-ink)':'#F6F6F6;color:var(--n-ink)') + '">일본 ' + fmt(d.jp) + '원</span>'];
  return ['<span class="badge" style="background:#F6F6F6;color:var(--n-ink)">한국 ' + fmt(d.kr) + '원</span>'];
}
function searchRes(query){
  var q = (query == null ? S.q : query).trim();
  if (!q) return null;
  var words = q.split(/\s+/).map(searchKey).filter(Boolean);
  if (!words.length) return [];
  var joined = words.slice(0,6).map(function(x,i){ return words.slice(0,i+1).join(''); });
  var modelCode = searchKey(q);
  var sizeWord = /^(?:xs|s|m|l|xl|xxl|2xl)$/;
  return ALL.filter(function(d){
    if (d.searchCode === modelCode) return true;
    return words.every(function(x,i){
      // 단독 S/M/L 등은 영문 브랜드나 별칭 속 한 글자가 아니라 상품명·품번의 독립 표기만 찾는다.
      if (sizeWord.test(x)) return d.modelWords.indexOf(x) !== -1;
      if (d.hay.indexOf(x) !== -1) return true;
      // 포터탱커, 프레시 서비스품번: 앞 단어까지 합쳐 브랜드가 끝나는 경계를 찾는다.
      return (brandWords[d.brand] || []).some(function(b){
        var part = x.indexOf(b) === 0 ? x : joined[i];
        if (!part || part.indexOf(b) !== 0 || part.length <= b.length) return false;
        var tail = part.slice(b.length);
        return tail.length < x.length && (sizeWord.test(tail) ? d.modelWords.indexOf(tail) !== -1 : d.hay.indexOf(tail) !== -1);
      });
    });
  })
    .sort(function(a,b){ return (b.both?1:0)-(a.both?1:0) || (b.pct||0)-(a.pct||0); });
}
function relatedSearch(q){
  var raw = q.trim().replace(/\s+/g,' ');
  if (raw.length > 100) return null;
  // 결과가 없을 때만 색상·사이즈를 덜어 본다. 품번의 숫자와 끝 글자는 자르지 않는다.
  var option = /^(?:black|white|navy|gray|grey|blue|green|red|brown|beige|khaki|ivory|xs|s|m|l|xl|xxl|2xl|[0-9]{2,3}(?:mm|cm|사이즈))$/i;
  var less = raw.split(' ').filter(function(x){ return !option.test(x); }).map(function(x){
    return x.replace(/(?:블랙|화이트|네이비|그레이|블루|그린|레드|브라운|베이지|카키|아이보리|검정|흰색|검은색|라지사이즈|미디엄사이즈|스몰사이즈)(?:색상|색)?$/,'');
  }).filter(Boolean).join(' ');
  var candidates = [];
  if (less && less !== raw) candidates.push(less);
  var parts = (less || raw).split(' ');
  if (parts.length > 1) candidates.push(parts.slice(0,-1).join(' '));
  var compact = searchKey(raw);
  PJ.brands.forEach(function(b){
    if ([b.ko,b.key].some(function(n){ var k = searchKey(n); return k && compact.length > k.length && compact.indexOf(k) === 0; })) candidates.push(b.ko);
  });
  for (var i=0; i<candidates.length; i++) {
    var term = candidates[i];
    if (searchKey(term).length < 2 || candidates.indexOf(term) !== i) continue;
    var list = searchRes(term);
    if (list && list.length) return {term:term,items:list};
  }
  return null;
}
function noSearchHtml(q, preview){
  var alt = relatedSearch(q);
  var h = '<div class="sr-help">' + (preview ? '' : hiArt()) + '<h2>정확히 일치하는 상품이 없어요</h2>';
  if (alt) {
    h += '<p>검색 조건을 줄인 결과예요. 색상과 사이즈는 상품 상세에서 확인해 주세요.</p>' +
      '<button type="button" class="sr-alt" data-q="' + esc(alt.term) + '">' + esc(alt.term) + ' ' + alt.items.length + '개 보기</button>';
    if (!preview) h += alt.items.slice(0,2).map(function(d){
      return '<a class="res" href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + miniThumb(d) +
        '<span><small>' + esc(d.ko) + '</small><strong>' + esc(itemTitle(d)) + '</strong></span></a>';
    }).join('');
  } else {
    h += '<p>브랜드나 품번만 입력해 보세요. 예를 들어 이렇게 검색할 수 있어요.</p><div class="sr-examples">' +
      ['오어슬로우 105','포터 탱커','풀카운트 1108'].map(function(x){
        return '<button type="button" data-q="' + esc(x) + '">' + esc(x) + '</button>';
      }).join('') + '</div>';
  }
  return h + '<button type="button" class="sr-report" data-reportq="' + esc(q) + '">찾는 상품 추가 요청하기</button></div>';
}
function resultsHtml(){
  var r = searchRes();
  if (!r) return '';
  if (!r.length) return noSearchHtml(S.q, true);
  return '<div class="fres x-m">' + frows(r.slice(0, 5)) + '<button type="button" class="fgo k" data-act="go">' + (r.length > 5 ? r.length + '개 모두 보기' : '비교 결과 보기') + HZ_ARR + '</button></div><div class="results x-p"><div style="display:flex;justify-content:space-between;align-items:center;font-size:var(--t-subhead);line-height:var(--t-subhead-lh);color:var(--n-3)"><span>' + r.length + '개 상품' + (r.length > 5 ? ' 중 5개 미리 보기' : '') + '</span><button type="button" class="chip" data-act="go" style="font-size:var(--t-subhead);line-height:var(--t-subhead-lh);padding:6px 14px">전체 비교와 매장 지도 보기 →</button></div>' + r.slice(0,5).map(function(d){
    var line = d.both ? krJp(d) : (d.yen ? (d.official==='jp' ? '국내 판매처 없음 · 일본에서만' : '한국가 확인 중') : '일본가 확인 중');
    return '<a class="res" href="' + itemHref(d.id) + '" data-item="' + d.id + '"><div style="display:flex;align-items:center;gap:12px;min-width:0">' + miniThumb(d) + '<div><small>' + esc(d.brandLine) + '</small><strong>' + esc(itemTitle(d)) + '</strong><em>' + line + '</em></div></div>' + badgeOf(d)[0] + '</a>';
  }).join('') + '</div>';
}
var KEEP_UPPER = {'S/L':1,'L/S':1,'S/S':1,'US':1,'UK':1,'JP':1,'USA':1,'GTX':1,'GORE-TEX':1,'2L':1,'3L':1,'II':1,'III':1,'IV':1,'MA-1':1,'M-65':1,'M-51':1,'A-2':1,'B-15':1,'N-1':1,'G-1':1,'L-2B':1,'XL':1,'XXL':1,'OS':1,'UT':1};
/* 단어 하나의 대소문자. 줄임말(JKT·DMGD·P/O), 품번(101X·5P)은 대문자로 두고 나머지는 첫 글자만 대문자 */
function titleWord(w){
  var up = w.toUpperCase();
  if (KEEP_UPPER[up] || up.length === 1) return up;
  if (/\d/.test(w) ? (w === up || /^\d+(l|ml|p)$/i.test(w) || /^l\d+l$/i.test(w)) : (w === up && up.length <= 5 && !/[AEIOUY]/.test(up))) return up;
  return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
}
function normEnTitle(s){
  s = String(s || '').trim();
  if (!s || /[가-힣]/.test(s)) return s;
  var letters = s.replace(/[^A-Za-z]/g, '');
  if (!letters) return s;
  if (letters === letters.toLowerCase() || (letters.length >= 6 && letters === letters.toUpperCase())) {
    return s.split(/(\s+)/).map(function(tok){
      if (!tok || /^\s+$/.test(tok)) return tok;
      if (KEEP_UPPER[tok.toUpperCase()]) return tok.toUpperCase();
      return tok.replace(/[A-Za-z0-9'’]+/g, titleWord);
    }).join('');
  }
  return s;
}
function itemTitle(d){
  if (!d) return '';
  return d.name_ko ? String(d.name_ko) : normEnTitle(d.name);
}
/* 제목·사진 설명·공유 글에 쓰는 이름 (build.py title_of 와 같은 규칙) */
function nameOf(d){ return String((d && (d.name_ko || d.name)) || ''); }
function itemOrig(d){
  if (!d) return '';
  if (d.name_original && d.name_original !== itemTitle(d)) return String(d.name_original);
  if (d.name_ko && d.name && d.name !== d.name_ko) return normEnTitle(d.name);
  return '';
}
/* 'MA-1', 'A-2'처럼 짧은 이름이 붙임표에서 끊겨 다음 줄로 가지 않게 한다 */
function titleHtml(d){
  return esc(itemTitle(d)).replace(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, function(w){ return w.length <= 10 ? '<span class="nw">' + w + '</span>' : w; });
}
function itemNameHtml(d){
  var main = titleHtml(d), orig = itemOrig(d);
  return main + (orig ? '<span class="nm-orig">' + esc(orig) + '</span>' : '');
}
function partialStock(d){
  if (!d || !Array.isArray(d.jpStock) || !d.jpStock.length || soldOut(d)) return false;
  var hasOk = false, hasOut = false;
  d.jpStock.forEach(function(x){ if (x.ok) hasOk = true; else hasOut = true; });
  return hasOk && hasOut;
}
function itemBadgesHtml(d, pick){
  var out = [];
  if (oldKr(d)) out.push('<span class="cbadge old">' + esc(dt(priceCheckMeta(d).date)) + ' 가격</span>');
  if (soldOut(d)) out.push('<span class="cbadge so">' + soLabel(d) + '</span>');
  else if (pick !== true && partialStock(d)) out.push('<span class="cbadge part">온라인 일부 재고</span>');
  if (needsBundle(d)) out.push('<span class="cbadge min">단독 면세 불가<span class="tx-pc">&nbsp;(세금 제외 5,000엔 미만)</span></span>');
  if (jpOnSale(d)) out.push('<span class="cbadge krm">일본 세일가</span>');
  if (d.duty) out.push('<span class="cbadge tax"><span class="tx-pc">관세 ' + fmt(d.duty) + '원 포함 ($800↑)</span><span class="tx-mb">관세 포함 ($800↑)</span></span>');
  else if (d.jp && LIMIT && d.jp > LIMIT) out.push('<span class="cbadge tax">관세 별도 ($800↑)</span>');
  if (d.both && d.krSoldOut && !d.kmLow && !d.odLow) out.push('<span class="cbadge so">국내 품절</span>');
  /* 판매처 줄에 「KREAM」 「할인가」가 이미 적힌 상품에는 같은 뜻의 표시를 붙이지 않는다 */
  else if (d.kmLow && !(d.both && /KREAM/.test(krShopShort(d)))) out.push('<span class="cbadge krm">KREAM 최저가 기준</span>');
  else if (d.slLow && !(d.both && /할인가/.test(krShopShort(d)))) out.push('<span class="cbadge krm">한국 할인가 기준</span>');
  return out.length ? '<div class="cbadges">' + out.join('') + '</div>' : '';
}
function cardRank(d, i){
  var rc = i === 0 && !soldOut(d) ? ' top1' : '';
  var jpSub = jpSubShort(d);
  return '<a class="card' + (soldOut(d) ? ' so' : '') + '" href="' + itemHref(d.id) + '" data-item="' + d.id + '"><div class="thumb" data-rk="' + esc(ckey(d)) + '" data-cat="' + esc(d.it || '') + '" style="background:' + tileColor(d.brand) + ';color:' + tileFg(d.brand) + '">' + favTag(d) + brandMark(d.brand, Math.round(tileSize(d.brand))) + '<span class="bk">' + esc(d.ko) + '</span><span class="ci">' + iconSvg(d.cat, 20) + '</span></div><div class="cb"><div class="rank-row"><span class="rank-pill' + rc + '">' + (i+1) + '위</span><span class="rank-br">' + esc(d.ko) + '</span></div><span class="nm">' + itemNameHtml(d) + '</span>' + itemBadgesHtml(d) + '<span class="pct">' + Math.round(d.pct) + '<span class="pct-sym">%</span><small>절약</small></span><div class="rows">' +
    '<div class="row r-kr"><span class="rl"><span class="rl-pc">' + krbLabel(d) + '</span><span class="rl-mb">한국가<small class="rl-src">' + esc(krShopShort(d)) + '</small></span></span><span class="strike rv-p">' + fmt(d.krb) + '원</span></div>' +
    '<div class="row r-jp"><span class="rl"><span class="rl-pc">' + jpcLabel(d) + '</span><span class="rl-mb">일본가' + (jpSub ? '<small class="rl-src">' + esc(jpSub) + '</small>' : '') + '</span></span><strong class="rv-p">' + fmt(d.jpc) + '원</strong></div>' +
    '<div class="row r-sv"><span class="rl red-t" style="font-weight:600"><span class="rl-pc">절약 금액</span><span class="rl-mb">절약</span></span><strong class="red-t rv-p" style="font-weight:600">' + fmt(d.save) + '원</strong></div>' +
    '</div></div></a>';
}
/* 순위 한 줄(12/29, 피그마 시안). 컴퓨터는 표처럼 칸을 맞추고, 휴대폰은 사진 옆에 글을 쌓는다 */
/* ---- 휴대폰 목록의 상품 한 줄(12/30, C안). 이름 → 답 → 일본 가격. 검색·브랜드·순위·일본에서만·한국이 싼 상품이 모두 이 모양을 쓴다 ---- */
/* 한국 가격이 품절 전 값뿐인 상품. KREAM·직배송 가격이 있으면 지금 살 수 있는 값이므로 아니다 */
function krOut(d){ return !!(d.both && d.krSoldOut && !d.kmLow && !d.odLow); }
function fAns(d){
  if (!d.both) return !d.yen ? ['g', '일본 가격 확인 중'] : d.official === 'jp' && !d.kr ? ['g', '일본에서만 팔아요'] : ['g', '한국 가격 확인 중'];
  var v = priceSide(d.krb, d.jpc);
  return v === 'near' ? ['g', '가격이 비슷해요'] : v === 'jp' ? ['', '<span class="sr-only">일본이 </span><strong>' + Math.round(d.pct) + '%</strong> <span class="ib">' + fmt(d.save) + (krOut(d) ? '원 차이' : '원 절약') + '</span>'] : krOut(d) ? ['g', '한국은 품절이에요'] : ['k', '<span class="ib">한국이 ' + fmt(d.jpc - d.krb) + '원</span> 싸요'];
}
/* 목록의 상품 이름. 품번·숫자·단위가 중간에서 갈라지지 않게 묶는다(「Lot 6044」 「DMGD-1010」). 두 줄까지만 보이고 전체 이름은 상품 화면에 있다 */
function fName(d){
  var A = itemTitle(d).replace(/\s+([-–×x+&])\s+/g, '\u00a0$1 ').replace(/\b(Lot|No\.?|Type|Ver\.?)\s+(?=\d)/gi, '$1\u00a0').split(' ');
  return A.map(function(w){ return w.split(/(?=\()/).map(function(x){ return /[A-Za-z0-9]/.test(x) && x.length <= 18 ? '<span class="nb">' + esc(x) + '</span>' : esc(x).replace(/·/g, '\u2060·<wbr>'); }).join('<wbr>'); }).join(' ');
}
/* 목록의 일본 가격. 면세를 받은 뒤 값인지, 입국 세금이 들어갔는지, 매장에서 내는 엔화는 얼마인지 함께 적는다. 계산은 바꾸지 않는다 */
function fJp(d, cart){
  if (!d.yen) return '';
  var label = cart ? (needsBundle(d) ? '세금 포함' : '면세 후') : '면세 후' + (d.duty ? ' + 입국 세금' : '');
  var price = cart ? singlePrice(d) : (d.jpc || d.jp);
  return '<small class="p"><span class="ib">' + label + '</span> <span class="ib won">' + fmt(price) + '원</span><span class="ib y">' + (jpOnSale(d) ? '세일가' : '매장') + ' ¥' + Number(d.yen).toLocaleString('ja-JP') + '</span></small>';
}
function frow(d, no, mode){
  var a = fAns(d), on = CART.indexOf(ckey(d)) >= 0, w = [gone(d) ? '온라인 판매 끝' : soldOut(d) ? '온라인 품절' : '', krOut(d) ? '국내 품절, 품절 전 판매가 기준' : '', d.both && oldKr(d) ? esc(dt(priceCheckMeta(d).date)) + ' 가격' : '', needsBundle(d) ? '5,000엔 이상 사야 면세' : '', d.both && d.kmLow ? 'KREAM 가격 기준' : d.both && d.slLow ? '한국 할인가 기준' : ''].filter(Boolean);
  var cart = mode === 'cart', fav = mode === 'fav';
  var action = cart ? '<button type="button" class="tprm" data-tprm="' + d.id + '" aria-label="' + esc(itemTitle(d)) + ' ' + myL() + '에서 빼기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>' : (d.yen ? '<button type="button" class="rt-add' + (on ? ' on' : '') + '" data-cart="' + d.id + '" data-nm="' + esc(itemTitle(d)) + '" aria-label="' + esc(itemTitle(d)) + ' ' + myL() + (on ? '에서 빼기' : '에 담기') + '">' + (on ? '✓' : '+') + '</button>' : '');
  var answer = cart && (needsBundle(d) || d.duty) ? '' : '<em class="' + a[0] + '">' + a[1] + '</em>';
  return '<li><div class="product-line"><a href="' + itemHref(d.id) + '" data-item="' + d.id + '">' +
    (no ? '<i>' + no + '</i>' : '') + miniThumb(d) + '<span><small class="brand-label">' + esc(d.ko) + '</small><b>' + fName(d) + '</b>' +
    answer + fJp(d, cart) + '</span></a>' + action + (cart ? buyCheck(d) : '') + (fav ? favTag(d) : '') + '</div>' +
    (w.length ? '<small class="w"><i>' + w.join('</i><i>') + '</i></small>' : '') + (fav ? favNote(d) : '') + '</li>';
}
function frows(L, rank, mode){ return L.length ? '<ul class="frs x-m">' + L.map(function(d, i){ return frow(d, rank ? i + 1 : 0, mode); }).join('') + '</ul>' : ''; }
/* 휴대폰 정렬: 고르는 창을 열지 않아도 세 가지가 한눈에 보인다 */
function fSort(attr, L, cur){ return '<div class="fsort x-m" role="group" aria-label="정렬">' + L.map(function(x){ return '<button type="button" ' + attr + '="' + x[0] + '" aria-pressed="' + (x[0] === cur) + '" aria-label="' + x[1] + '">' + ({pct: '절약률', amt: '절약 금액', low: '낮은 가격'})[x[0]] + '</button>'; }).join('') + '</div>'; }
function fbar(mid){ return '<div class="abar x-m"><button type="button" class="ab-b" data-back="1" aria-label="뒤로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' + (mid || '<a class="ab-l" href="/" aria-label="키라키라 홈"><img src="/img/brand/emblem.svg?v=1" width="36" height="36" alt=""></a>') + '</div>'; }
function fSide(cur, attr, L){
  var n = function(k){ return L.filter(function(d){ return passSrSide(d, k); }).length; }, J = n('jp'), K = n('kr');
  return J && K || cur !== '전체' ? '<div class="fsd x-m" role="group" aria-label="어디가 싼지로 고르기">' + [['전체', '전체'], ['jp', '일본이 싼 것 ' + J], ['kr', '한국이 싼 것 ' + K]].map(function(x){ return '<button type="button" ' + attr + '="' + x[0] + '" aria-pressed="' + (cur === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' : '';
}
function rowRank(d, i){
  var tag = (soldOut(d) ? '<span class="rr-tag so">' + soLabel(d) + '</span>' : partialStock(d) ? '<span class="rr-tag part">온라인 일부 재고</span>' : '') +
    (jpOnSale(d) ? '<span class="rr-tag">일본 세일가</span>' : '') + (needsBundle(d) ? '<span class="rr-tag tax">합산 면세 시</span>' : '') + (d.duty ? '<span class="rr-tag tax">관세 포함</span>' : '') + (oldKr(d) ? '<span class="rr-tag old">' + esc(dt(priceCheckMeta(d).date)) + ' 확인</span>' : '');
  var on = CART.indexOf(ckey(d)) >= 0;
  return '<div class="rt' + (soldOut(d) ? ' so' : '') + (i < 3 && !soldOut(d) ? ' top' : '') + '"><a class="rt-a" href="' + itemHref(d.id) + '" data-item="' + d.id + '"><span class="rt-no">' + (i < 9 ? '0' : '') + (i + 1) + '<span class="sr-only">위</span></span>' +
    '<div class="thumb rt-th" data-edge="1" data-rk="' + esc(ckey(d)) + '" data-cat="' + esc(d.it || '') + '" style="background:' + tileColor(d.brand) + ';color:' + tileFg(d.brand) + '">' + brandMark(d.brand, 22) + '</div>' +
    '<span class="rt-b"><small>' + esc(d.ko) + '</small><b>' + titleHtml(d) + '</b>' + (tag ? '<span class="rt-t">' + tag + '</span>' : '') + '</span>' +
    '<span class="rt-k"><span class="sr-only">한국 판매가 </span>' + fmt(d.krb) + '원<small>' + esc(krShopShort(d)) + '</small></span><span class="rt-j"><span class="sr-only">일본 환급가 </span>' + fmt(d.jpc) + '원</span>' +
    '<span class="rt-s">' + fmt(d.save) + '원<i> 절약</i></span><span class="rt-p">' + Math.round(d.pct) + '%<i> 절약</i></span></a>' +
    '<button type="button" class="rt-add' + (on ? ' on' : '') + '" data-cart="' + d.id + '" data-nm="' + esc(itemTitle(d)) + '" aria-label="' + esc(itemTitle(d)) + ' ' + myL() + (on ? '에서 빼기' : '에 담기') + '">' + (on ? '✓' : '+') + '</button></div>';
}
function rankList(L){
  return '<div class="rts"><div class="rt-h" aria-hidden="true"><span>순위</span><span>브랜드 · 상품</span><span>한국 판매가</span><span>일본 환급가</span><span>절약 금액</span><span>절약률</span><span>담기</span></div>' + L.map(rowRank).join('') + '</div>';
}
function cardJp(d){
  return '<a class="card jc" href="' + itemHref(d.id) + '" data-item="' + d.id + '"><div class="thumb" data-rk="' + esc(ckey(d)) + '" data-cat="' + esc(d.it || '') + '" style="background:' + tileColor(d.brand) + ';color:' + tileFg(d.brand) + '">' + favTag(d) + brandMark(d.brand, Math.round(tileSize(d.brand))) + '<span class="bk">' + esc(d.ko) + '</span><span class="ci">' + iconSvg(d.cat, 20) + '</span></div><div class="jc-b"><small>' + esc(d.ko) + '</small><b>' + itemNameHtml(d) + '</b><span class="jc-p"><strong>' + fmt(d.jp) + '원</strong><span>' + (jpOnSale(d) ? '세일가 ' : '') + '¥' + d.yen.toLocaleString('ja-JP') + '</span></span></div></a>';
}
function brandStats(){
  var out = [];
  PJ.brands.forEach(function(b){
    if (S.gap && b.official !== 'no') return;
    var c = ALL.filter(function(d){ return d.brand === b.key && fairCmp(d); });
    if (c.length < 2) return;
    var ap = c.reduce(function(s,d){ return s + d.pct; }, 0) / c.length;
    var as = c.reduce(function(s,d){ return s + d.save; }, 0) / c.length;
    var best = c.reduce(function(m,d){ return d.pct > m.pct ? d : m; }, c[0]);
    out.push({b:b, n:c.length, pct:ap, save:as, best:best, win:c.filter(jpDeal).length});
  });
  return out.sort(function(x,y){ return S.sort === 'amt' ? y.save - x.save : y.pct - x.pct; });
}
function rowBrand(r, i, max){
  var o = offInfo(r.b.official), k = r.b.key, lg = logoOf(k);
  var w = Math.max(4, Math.round((S.sort === 'amt' ? r.save / max : r.pct / max) * 100));
  var tl = lg
    ? '<span class="tl tl-logo"><span class="tl-img"><img src="' + lg + '" alt="' + esc(k) + ' 로고" loading="lazy"></span><i>' + esc(r.b.ko) + '</i></span>'
    : '<span class="tl" style="background:' + tileColor(k) + ';color:' + tileFg(k) + '"><b>' + esc(k) + '</b><i>' + esc(r.b.ko) + '</i></span>';
  var otHtml = '<span class="lb-ot-wrap">' + (o.tags || [[o.t, o.bg, o.fg]]).map(function(t){ return '<span class="lb-ot" style="background:' + t[1] + ';color:' + t[2] + '">' + esc(t[0]) + '</span>'; }).join('') + '</span>';
  return '<a class="lb" href="' + brandHref(k) + '" data-lb="' + esc(k) + '"><span class="rk">' + (i+1) + '</span>' + tl + '<span class="inf"><strong>' + esc(r.b.ko) + '</strong><small class="lb-meta"><span>비교 상품 ' + r.n + '개 중 ' + r.win + '개가 일본이 저렴</span>' + otHtml + '</small><small>가장 많이 아끼는 상품: ' + esc(itemTitle(r.best)) + ' (' + Math.round(r.best.pct) + '%)</small><span class="bar"><span style="width:' + w + '%"></span></span></span><span class="vv"><div class="p">' + Math.round(r.pct) + '<span class="pct-sym">%</span><small>평균 절약</small></div><div class="a">상품당 평균 ' + (r.save >= 0 ? fmt(r.save) + '원 절약' : fmt(-r.save) + '원 손해') + '</div></span></a>';
}
function dataCounts(){
  var total = ALL.length;
  var compared = ALL.filter(function(d){ return d.both; }).length;
  var jpOnly = ALL.filter(function(d){ return d.official === 'jp' && d.yen; }).length;
  var krChecking = ALL.filter(function(d){ return d.yen && !d.kr && d.official !== 'jp'; }).length;
  return {total: total, compared: compared, jpOnly: jpOnly, krChecking: krChecking};
}
var SALE_DAYS = 7; /* 한국 할인가는 자주 바뀌어서 확인한 지 7일이 지나면 오래된 가격으로 본다 */
function priceCheckMeta(s){
  var krD = (s && (s.priceCheckedAt || s.checkedAt)) || (PJ && PJ.updatedAt) || '';
  var jpD = (s && (s.jpCheckedAt || s.priceCheckedAt)) || krD;
  if (s && s.kr && s.km && s.km.d && (s.kmLow || s.ksrc === 'KR')) krD = String(s.km.d); /* 보여 주는 한국가가 KREAM이면 KREAM을 확인한 날 */
  if (s && s.odLow && s.od.d) krD = String(s.od.d); /* 보여 주는 한국가가 공식몰 직배송이면 그 값을 확인한 날 */
  var onSale = !!(s && s.slLow && s.krSaleAt); if (onSale) krD = String(s.krSaleAt); /* 보여 주는 한국가가 할인가면 할인가를 확인한 날 */
  if (s && !s.kr) krD = jpD; /* 한국가가 없으면 한국가 확인일을 따로 보여 주지 않는다 */
  var ts = krD ? Date.parse(krD + 'T00:00:00+09:00') : NaN;
  var days = isNaN(ts) ? null : Math.floor((Date.now() - ts) / 864e5);
  var saleOld = onSale && days !== null && days > SALE_DAYS;
  var jpTs = jpD ? Date.parse(jpD + 'T00:00:00+09:00') : NaN;
  var jpDays = isNaN(jpTs) ? null : Math.floor((Date.now() - jpTs) / 864e5);
  return {date: krD, days: days, jpDate: jpD, jpDays: jpDays, split: !!(jpD && krD && jpD !== krD), saleStale: saleOld, stale: saleOld || (days !== null && days >= 30)};
}
/* 한국 가격을 확인한 지 30일(할인가는 7일)이 지난 비교 상품. 순위와 첫 화면 추천에서는 기본으로 뺀다. 다시 확인해 날짜를 바꾸면 돌아온다 */
function oldKr(d){ return !!(d && d.both && priceCheckMeta(d).stale); }
/* 브랜드의 「최대 %」와 「평균 %」에 넣는 상품: 일본 판매 페이지가 있고 한국 가격을 최근에 확인한 것. 순위와 같은 기준 */
/* 브랜드 화면의 「가격 확인」: 한국가·일본가마다 가장 최근 확인일. 다르면 상품 화면처럼 나눠 보여 준다 */
function brandChk(list){
  var kr = '', jp = '';
  list.forEach(function(d){ var m = priceCheckMeta(d); if (d.kr && m.date > kr) kr = m.date; if (d.yen && m.jpDate > jp) jp = m.jpDate; });
  if (kr && jp && kr !== jp) return '<span class="bp-sep"> · </span><span class="bp-chk2">가격 확인 <span class="nw">한국가 ' + esc(dt(kr)) + '</span> · <span class="nw">일본가 ' + esc(dt(jp)) + '</span></span>';
  return kr || jp ? ' · <span class="nw">가격 확인 ' + esc(dt(kr || jp)) + '</span>' : '';
}
function fairCmp(d){ return !!(d && d.both && !gone(d) && !oldKr(d)); }
/* 가격 판정은 안내용이다. 세금과 쇼핑 리스트 계산은 기존 값을 쓴다. */
function priceSide(kr, jp){
  if (!kr || !jp) return '';
  var gap = Math.abs(kr - jp);
  if (gap < 5000 || gap * 100 < kr * 3) return 'near';
  return kr < jp ? 'kr' : 'jp';
}
function jpDeal(d){ return d.both && priceSide(d.krb, d.jpc) === 'jp'; }
function koreaPick(d){
  if (!d.both || priceSide(d.krb,d.jpc) !== 'kr' || soldOut(d) || d.krSoldOut || d.kmLow || d.odLow) return false;
  if (/KREAM|발매가|희망가|품절/.test(d.ks || '') || !/편집샵|공식|코오롱몰|아이엠샵|슬로우스테디/.test(d.ks || '')) return false;
  var pm = priceCheckMeta(d);
  return !!(d.slLow ? d.krSaleAt : d.priceCheckedAt || d.checkedAt) && !!(d.jpCheckedAt || d.priceCheckedAt) &&
    pm.days != null && pm.days >= 0 && !pm.stale && pm.jpDays != null && pm.jpDays >= 0 && pm.jpDays < 30;
}
function resultLabel(d){
  if (priceSide(d.krb, d.jpc) === 'near') return '가격이 비슷해요';
  if (d.odLow) return '직배송이 저렴해요';
  if (d.kmLow || (/KREAM/.test(d.ks || '') && !krSource(d).was)) return 'KREAM이 저렴해요';
  return koreaPick(d) ? '한국이 더 저렴해요' : '가격 확인 필요';
}
function koreaSection(full){
  var L = ALL.filter(koreaPick).sort(function(a,b){ return a.save - b.save; });
  if (!L.length && !full) return '';
  var title = '한국에서 더 저렴한 상품';
  var h = full ? '<div class="wrap kr-picks"><button type="button" class="back" data-back="1">← 뒤로</button>' + fbar() + '<div class="sr-top"><h1><span class="x-p">' + title + '</span><span class="x-m">한국에서 사는 게 나아요</span></h1></div>' :
    '<section class="blk kr-picks kr-preview"><div class="wrap"><div class="sh"><h2>' + title + '</h2></div>';
  if (!L.length) return h + '<p class="lead">지금은 조건에 맞는 상품이 없어요.</p><a class="morebtn" href="/#/">홈으로</a></div>';
  var picks = full ? L : L.slice().sort(function(a,b){ return Number(!!b.ph) - Number(!!a.ph) || a.save - b.save; }).slice(0,3);
  if (full) h += '<details class="home-calc"><summary>' + L.length + '개 · 가격 차이가 큰 순서<span>비교 기준</span></summary>' +
    '<p>한국가가 면세 환급 후 일본가보다 5,000원 이상, 한국가의 3% 이상 낮은 상품이에요. 예상 관세도 반영했어요.</p>' +
    '<p>두 나라에서 최근 30일 이내에 확인한 가격만 비교하고, 국내 할인가를 확인한 지 7일이 넘으면 제외해요. 품절로 확인된 상품과 KREAM·해외 직배송 가격도 뺐어요.</p></details>';
  else h += '<p class="lead">일본에서 면세를 받아도 한국에서 사는 편이 더 저렴해요.</p>';
  if (full) h += '<p class="fans g x-m">일본에서 면세를 받아도 <span class="ib">한국이 더 싼 상품 ' + L.length + '개</span></p>' + frows(picks);
  h += '<div class="grid bp-grid' + (full ? ' x-p' : '') + '">' + picks.map(function(d){return cardBrandItem(d, null, true);}).join('') + '</div>' +
    '<p class="note">할인과 환율에 따라 가격이 달라질 수 있어요. 구매 전에 색상과 사이즈, 재고를 확인해 주세요.</p>';
  return h + (full ? '</div>' : '<a class="morebtn" href="/#/korea">한국이 더 저렴한 상품 ' + L.length + '개 전체 보기</a></div></section>');
}
/* 최근 확인한 상품만 고르되, 너무 적으면 전체에서 고른다 */
function freshFirst(list, min){ var f = list.filter(function(d){ return !oldKr(d); }); return f.length >= min ? f : list; }
function oldTxt(pm, s){ if (pm.saleStale) return '할인가 <span class="nb">' + fmt(s.krb) + '원은</span> <span class="nb">' + esc(dt(pm.date)) + '에</span> 마지막으로 확인했어요. 할인이 끝났을 수 있으니 <span class="nb">한 번 더 확인해 주세요.</span>'; return '한국가는 <span class="nb">' + esc(dt(pm.date)) + '에</span> 확인했어요. 사기 전에 ' + (fromKream(s) ? 'KREAM' : '판매처') + '에서 한 번 더 확인해 주세요.'; }
function bannerById(id){
  for (var i = 0; i < (BANNERS || []).length; i++) if (BANNERS[i].id === id) return BANNERS[i];
  return null;
}
function hasBannerRakuten(){
  return (BANNERS || []).some(function(b){ return b && b.rakuten && b.rakuten.img && b.rakuten.itemUrl; });
}
function bannerVisualHtml(id, fbDef){
  var b = bannerById(id);
  var fb = (b && b.fallback) || fbDef || {kind:'jacket', c1:'#242424', c2:'#101010', line:'#444', tag:'KIRAKIRA'};
  var svg = GARMENT(fb.kind, fb.c1, fb.c2, fb.line, esc(fb.tag));
  var label = (b && b.brandKo) ? (b.brandKo + ' 대표 실루엣') : '대표 상품 실루엣';
  var fbHtml = '<div class="hb-fb">' + svg + '<span class="hb-fb-lbl">' + esc(label) + '</span></div>';
  if (b && b.photo && b.photo.src && b.photo.productUrl) {
    var ph = b.photo;
    var altText = ((ph.brandKo || ph.brand || '') + ' ' + (ph.itemName || '상품 사진')).trim();
    var shopName = ph.shop || ph.brand || '판매처';
    var bgCls = (b.id === 'spotlight' || /아마노자쿠|amanojak/i.test(shopName)) ? ' bg-gray' : '';
    return '<div class="sl-vis"><div class="hb-card hb-photo' + bgCls + '">' +
      '<img class="hb-img" src="' + esc(absAsset(ph.src)) + '" alt="' + esc(altText) + '" width="' + (ph.width || 800) + '" height="' + (ph.height || 800) + '" loading="lazy" decoding="async" onerror="this.parentNode.classList.add(\'fb-on\')">' +
      '<span class="hb-shade" aria-hidden="true"></span>' +
      '<a class="hb-src-link" href="' + esc(ph.productUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(altText + ' — ' + shopName + ' 상품 페이지 열기') + '">사진 출처: ' + esc(shopName) + ' ↗</a>' +
      fbHtml + '</div></div>';
  }
  if (b && b.rakuten && b.rakuten.img && b.rakuten.itemUrl) {
    var rk = b.rakuten;
    return '<div class="sl-vis"><a class="hb-card hb-rk" href="' + esc(rk.itemUrl) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(rk.itemName || (b.brand + ' 상품')) + ' — 楽天市場 상품 페이지 열기">' +
      '<img class="hb-img" src="' + esc(rk.img) + '" alt="' + esc(rk.itemName || (b.brand + ' 상품 이미지')) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb-on\')">' +
      '<span class="hb-shade" aria-hidden="true"></span>' +
      '<span class="hb-cap"><b>' + esc(b.brandKo || b.brand) + '</b><span>楽天市場 상품 보기 ↗</span></span>' +
      fbHtml + '</a></div>';
  }
  return '<div class="sl-vis"><div class="hb-card" aria-hidden="true">' + fbHtml + '</div></div>';
}
var STORY_STACK = {
  'KAPTAIN SUNSHINE': {cls:'st-serif', lines:['KAPTAIN','SUNSHINE']},
  'HENDER SCHEME': {cls:'st-sans', lines:['Hender','Scheme']}
};
function storyAvatar(b){
  var st = STORY_STACK[b.key];
  if (st) return '<span class="av av-stack ' + st.cls + '">' + st.lines.map(function(l){ return '<b>' + esc(l) + '</b>'; }).join('') + '</span>';
  if (logoOf(b.key)) return '<span class="av avl"><img src="' + logoOf(b.key) + '" alt="' + esc(b.key) + ' 로고" loading="lazy"></span>';
  var parts = String(b.key || b.ko).split(/\s+/).slice(0, 3);
  return '<span class="av av-stack st-sans">' + parts.map(function(l){ return '<b>' + esc(l) + '</b>'; }).join('') + '</span>';
}
function brandStoriesHtml(list, label){
  return hwrap('<div class="stories" aria-label="' + esc(label || '브랜드 바로가기') + '">' + list.map(function(b){ return '<a class="story" href="' + brandHref(b.key) + '" data-brandlink="' + esc(b.key) + '"><span class="ring">' + storyAvatar(b) + '</span><span class="sn">' + esc(b.ko) + '</span></a>'; }).join('') + '</div>');
}
/* 카드에는 보통과 다른 경우(「환급 후 + 관세」 「합산 면세」)만 적고, 「면세 환급 후」는 목록 위에 한 번만 적는다 */
function jpSubCard(d){ var t = jpSubShort(d); return t === '면세 환급 후' ? '' : t; }
function jpNote(L){ return L.some(function(d){ return d.jp && !jpSubCard(d); }) ? '<p class="jp-note">일본가는 면세 환급 후 금액이에요.</p>' : ''; }
function cardBrandItem(d, note, pick){
  var inC = CART.indexOf(ckey(d)) >= 0;
  var jpSub = jpSubCard(d);
  var body = '';
  if (jpDeal(d)) {
    body = '<span class="pct' + (d.save >= 1e6 ? ' lg' : '') + '"><span class="pct-n">' + Math.round(d.pct) + '<span class="pct-sym">%</span></span><small><span>' + fmt(d.save) + '원</span> <span>' + (needsBundle(d) ? '면세 시 절약' : '절약') + '</span></small></span><div class="rows">' +
      '<div class="row r-kr"><span class="rl"><span class="rl-pc">' + krbLabel(d) + '</span><span class="rl-mb">한국가<small class="rl-src">' + esc(krShopShort(d)) + '</small></span></span><span class="strike rv-p">' + fmt(d.krb) + '원</span></div>' +
      '<div class="row r-jp"><span class="rl"><span class="rl-pc">' + jpcLabel(d) + '</span><span class="rl-mb">일본가' + (jpSub ? '<small class="rl-src">' + esc(jpSub) + '</small>' : '') + '</span></span><strong class="rv-p">' + fmt(d.jpc) + '원</strong></div>' +
      '</div>';
  } else if (d.both) {
    var diff = Math.abs(Math.round(d.krb) - Math.round(d.jpc)), near = priceSide(d.krb, d.jpc) === 'near';
    var label = resultLabel(d), pm = priceCheckMeta(d);
    var condition = d.slLow && d.krSaleNote ? ' · ' + esc(d.krSaleNote) : '';
    body = '<div class="price-result' + (near || label === '가격 확인 필요' ? ' muted' : '') + '"><span>' + label + '</span><b>' + (diff ? fmt(diff) + '원 차이' : '같은 가격') + '</b></div><div class="rows">' +
      '<div class="row r-kr"><span class="rl"><span class="rl-pc">' + krbLabel(d) + '</span><span class="rl-mb">한국가<small class="rl-src">' + esc(krShopShort(d)) + condition + '</small></span></span><strong class="rv-p">' + fmt(d.krb) + '원</strong></div>' +
      '<div class="row r-jp"><span class="rl"><span class="rl-pc">' + jpcLabel(d) + '</span><span class="rl-mb">일본가' + (jpSub ? '<small class="rl-src">' + esc(jpSub) + '</small>' : '') + '</span></span><span class="rv-p">' + fmt(d.jpc) + '원</span></div>' +
      (pick === true ? '<span class="kr-check">' + (pm.split ? '한국가 ' + esc(dt(pm.date)) + ' · 일본가 ' + esc(dt(pm.jpDate)) : esc(dt(pm.date))) + ' 확인</span>' : '') +
      '</div>';
  } else {
    var krTxt = d.official === 'jp' ? '판매처 없음' : '확인 중';
    body = '<div class="rows">' +
      '<div class="row r-kr"><span class="rl"><span class="rl-pc">한국가</span><span class="rl-mb">한국가</span></span><strong class="rv-p" style="color:' + (d.official === 'jp' ? 'var(--n-ink)' : '#636366') + '">' + krTxt + '</strong></div>' +
      (d.yen ? '<div class="row' + (d.yen >= 1e6 ? ' r-long' : '') + '"><span class="rl"><span class="rl-pc">' + (jpOnSale(d) ? '일본 세일가' : '일본 정가') + '</span><span class="rl-mb">' + (jpOnSale(d) ? '일본 세일가' : '일본 정가') + '</span></span><span class="rv-p">¥' + d.yen.toLocaleString('ja-JP') + '</span></div>' : '') +
      (d.jp ? '<div class="row r-sv"><span class="rl" style="font-weight:600"><span class="rl-pc">' + jpcLabel(d) + '</span><span class="rl-mb">일본가' + (jpSub ? '<small class="rl-src">' + esc(jpSub) + '</small>' : '') + '</span></span><strong class="rv-p" style="font-weight:600">' + fmt(d.jp) + '원</strong></div>' : '') +
      '</div>';
  }
  var cbtn = d.yen && pick !== true ? '<button type="button" class="bp-cbtn' + (inC ? ' on' : '') + '" data-cart="' + d.id + '">' + (inC ? '✓ 내 여행에 담김' : '+ 내 여행에 담기') + '</button>' : '';
  return '<div class="bp-cell"><a class="card' + (soldOut(d) ? ' so' : '') + '" href="' + itemHref(d.id) + '" data-item="' + d.id + '"><div class="thumb"' + (d.pf ? ' data-edge="1"' : '') + ' data-rk="' + esc(ckey(d)) + '" data-cat="' + esc(d.it || '') + '" style="background:' + tileColor(d.brand) + ';color:' + tileFg(d.brand) + '">' + favTag(d) + brandMark(d.brand, Math.round(tileSize(d.brand))) + '<span class="bk">' + esc(d.ko) + '</span><span class="ci">' + iconSvg(d.cat, 20) + '</span></div><div class="cb"><span class="cbn">' + esc(d.ko) + '</span><span class="nm">' + itemNameHtml(d) + '</span>' + itemBadgesHtml(d, pick) + body + '</div></a>' + (typeof note === 'string' ? note : '') + cbtn + '</div>';
}
function brandIntroHtml(b){
  var n = b.intro; if (!n) return '';
  var cur = document.querySelector('.bi-more'), open = cur && cur.dataset.bi === b.key ? cur.open : window.innerWidth > 760; // 정렬·필터를 눌러도 펼친 상태 유지
  var st = storesOf('#' + b.key), own = st.filter(function(x){ return /직영/.test(x.name); }), etc = st.length - own.length;
  var cities = st.map(function(x){ return x.city; }).filter(function(c, i, a){ return c && a.indexOf(c) === i; }).join('·');
  var shop = [own.length ? '직영점 ' + own.length + '곳' : '', etc ? '취급 편집샵 ' + etc + '곳' : ''].filter(Boolean).join(', ');
  var rows = n.facts.map(function(f){ return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') +
    (shop ? '<div><dt>일본 매장</dt><dd><a href="#buy">' + shop + '</a> <span class="bi-city">(' + esc(cities) + ')</span></dd></div>' : '');
  return '<div class="bp-intro"><p class="bi-lead">' + esc(n.lead) + '</p><details class="bi-more" data-bi="' + esc(b.key) + '"' + (open ? ' open' : '') + '><summary>브랜드 더 알아보기</summary><p>' + esc(n.more) + '</p><dl>' + rows + '</dl><p class="bi-src">참고 ' +
    n.src.map(function(x){ return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>'; }).join(', ') + '</p></details></div>';
}
function passBrand(d){
  if (S.bpSide !== '전체' && !passSrSide(d, S.bpSide)) return false;
  if (S.bpHideSo && soldOut(d)) return false;
  if (S.bpCat !== '전체') {
    var g = catsOf(S.bpCat);
    if (g && g.indexOf(d.cat) < 0) return false;
  }
  if (S.bpPb !== '전체') {
    var pb = PB.filter(function(c){ return c[0] === S.bpPb; })[0];
    if (pb && (!d.yen || (d.jp || 0) < pb[1] || (d.jp || 0) >= pb[2])) return false;
  }
  return true;
}
function bpFilterPicks(){
  var out = [];
  if (S.bpSide !== '전체') {
    var sd = SR_SIDES.filter(function(x){ return x[0] === S.bpSide; })[0];
    out.push(['side', sd ? sd[1] : S.bpSide]);
  }
  if (S.bpCat !== '전체') out.push(['cat', S.bpCat]);
  if (S.bpPb !== '전체') out.push(['pb', S.bpPb]);
  if (S.bpHideSo) out.push(['so', '일본 온라인 품절 제외']);
  return out;
}
function bpFilterSheetHtml(b, allItems, compared, sorted){
  var chip = function(on, attr, t, muted){
    return '<button type="button" class="chip' + (on ? ' on' : '') + (muted && !on ? ' muted' : '') + '" aria-pressed="' + (!!on) + '" ' + attr + '>' + t + '</button>';
  };
  var body = '';
  if (compared.length) {
    var bpSides = [['전체', '전체'], ['jp', '일본이 저렴'], ['kr', '한국이 저렴'], ['near', '가격이 비슷']];
    var sideHtml = bpSides.map(function(x){
      var n = x[0] === '전체' ? allItems.length : allItems.filter(function(d){ return passSrSide(d, x[0]); }).length;
      return chip(S.bpSide === x[0], 'data-bpside="' + x[0] + '"', x[1] + (x[0] === '전체' ? '' : ' ' + n), n === 0);
    }).join('');
    body += '<div class="srf-sec"><h4>가격 비교</h4><div class="srf-chips" role="group" aria-label="가격 비교">' + sideHtml + '</div></div>';
  }
  var presentKG = KG.filter(function(g){ return kindN(allItems, g[0]) > 0; });
  var distinctCats = [];
  allItems.forEach(function(d){ if (d.cat && distinctCats.indexOf(d.cat) < 0) distinctCats.push(d.cat); });
  if (presentKG.length > 1) {
    var kgCur = kgOf(S.bpCat);
    var catHtml = chip(S.bpCat === '전체', 'data-bpcat="전체"', '전체', false) + KG.map(function(g){
      var n = kindN(allItems, g[0]);
      if (!n && g !== kgCur) return '';
      return chip(g === kgCur, 'data-bpcat="' + esc(g[0]) + '"', esc(g[0]) + ' ' + n, false);
    }).join('');
    var subHtml = '';
    if (kgCur && kgCur[1].length > 1) {
      var subs = kgCur[1].map(function(c){
        var n = allItems.filter(function(d){ return d.cat === c; }).length;
        return n || S.bpCat === c ? chip(S.bpCat === c, 'data-bpcat="' + esc(c) + '"', esc(c) + ' ' + n, false) : '';
      }).join('');
      if (subs) subHtml = '<div class="srf-chips srf-sub" role="group" aria-label="' + esc(kgCur[0]) + ' 세부 종류">' + chip(S.bpCat === kgCur[0], 'data-bpcat="' + esc(kgCur[0]) + '"', esc(kgCur[0]) + ' 전체', false) + subs + '</div>';
    }
    body += '<div class="srf-sec"><h4>상품 종류</h4><div class="srf-chips" role="group" aria-label="상품 종류">' + catHtml + '</div>' + subHtml + '</div>';
  } else if (distinctCats.length > 1) {
    var dCatHtml = chip(S.bpCat === '전체', 'data-bpcat="전체"', '전체', false) + distinctCats.map(function(c){
      var n = allItems.filter(function(d){ return d.cat === c; }).length;
      return chip(S.bpCat === c, 'data-bpcat="' + esc(c) + '"', esc(c) + ' ' + n, false);
    }).join('');
    body += '<div class="srf-sec"><h4>상품 종류</h4><div class="srf-chips" role="group" aria-label="상품 종류">' + dCatHtml + '</div></div>';
  }
  var pbHtml = PB.map(function(c){
    return chip(S.bpPb === c[0], 'data-bppb="' + esc(c[0]) + '"', esc(c[0]), false);
  }).join('');
  body += '<div class="srf-sec"><h4>일본가 <small>면세 환급 후 기준</small></h4><div class="srf-chips" role="group" aria-label="일본가">' + pbHtml + '</div></div>';
  body += '<div class="srf-sec"><h4>온라인 판매 상태</h4><label class="srf-chk"><input type="checkbox" data-bpso="1"' + (S.bpHideSo ? ' checked' : '') + '><span class="srf-cbox" aria-hidden="true">✓</span><span><b>일본 온라인 품절 제외</b><small>오프라인 매장 재고는 다를 수 있어요</small></span></label></div>';
  var applyTxt = sorted.length ? '상품 ' + sorted.length + '개 보기' : '조건에 맞는 상품 없음';
  return '<div class="srf-dim" data-act="bpFilter" aria-hidden="true"></div>' +
    '<div class="srf-sheet" id="bpFPanel" role="dialog" aria-modal="true" aria-label="' + esc(b.ko) + ' 상품 필터">' +
      '<div class="srf-handle" aria-hidden="true"></div>' +
      '<div class="srf-hrow"><strong>필터</strong><button type="button" class="srf-x" data-act="bpFilter" aria-label="필터 닫기">닫기 ×</button></div>' +
      '<div class="srf-body">' + body + '</div>' +
      '<div class="srf-foot"><button type="button" class="srf-reset" data-act="bpReset">초기화</button><button type="button" class="srf-apply" data-act="bpFilter">' + applyTxt + '</button></div>' +
    '</div>';
}
function brandPage(b, keepScroll){
  var prevSrfY = (app.querySelector('.srf-body') || {}).scrollTop || 0;
  var bkey = b.key, bslug = brandSlug(bkey);
  var allItems = ALL.filter(function(d){ return d.brand === bkey; });
  var compared = allItems.filter(function(d){ return d.both; });
  var fair = compared.filter(fairCmp), validPcts = fair.map(function(d){ return d.pct; });
  var avgPct = validPcts.length ? Math.round(validPcts.reduce(function(a, x){ return a + x; }, 0) / validPcts.length) : null;
  var isJpOnly = b.official === 'jp';
  var isJpGuide = !compared.length && !isJpOnly;
  var chk = brandChk(allItems);
  var lg = logoOf(bkey);
  var banHtml = '';
  if (avgPct !== null && avgPct > 0) {
    banHtml = '<div class="bp-ban win"><b>일본 면세 환급 시 평균 <em>' + avgPct + '%</em> 절약</b><span>' + (fair.length < compared.length ? '최근에 가격을 확인한 상품 ' : '한국가와 비교한 상품 ') + validPcts.length + '개 기준</span></div>';
  } else if (isJpGuide) {
    banHtml = '<div class="bp-ban"><b>일본가와 매장만 먼저 안내해요</b><span>한국가 확인 중</span></div>';
  } else if (isJpOnly) {
    banHtml = '<div class="bp-ban"><b>국내 판매처가 없는 일본 전용 브랜드예요</b><span>일본에서만</span></div>';
  } else if (!validPcts.length) {
    banHtml = '<div class="bp-ban"><b>한국가를 다시 확인하고 있어요</b><span>아래 절약률은 지난번에 확인한 가격 기준이에요</span></div>';
  } else {
    var jpWin = fair.filter(jpDeal).length, krWin = validPcts.length - jpWin;
    banHtml = '<div class="bp-ban"><b>' + (jpWin ? '비교한 ' + validPcts.length + '개 중 ' + jpWin + '개만 일본이 더 저렴해요' : '한국가가 더 낮거나 비슷해요') + '</b><span>' + (jpWin ? '나머지 ' + krWin + '개는 한국가가 더 낮거나 비슷해요' : '비교한 상품 ' + validPcts.length + '개 기준') + '</span></div>';
  }
  if (!compared.length && S.bpSide !== '전체') S.bpSide = '전체';
  var filtered = allItems.filter(passBrand);
  function bpGroup(d){
    if (d.both && !jpDeal(d)) return 4; // 한국이 저렴은 맨 뒤
    if (d.both) return soldOut(d) ? 1 : 0;
    return soldOut(d) ? 3 : 2;
  }
  function bpCmp(a, b2){
    var ga = bpGroup(a), gb = bpGroup(b2);
    if (ga !== gb) return ga - gb;
    if (ga === 4) return (b2.save || -9e9) - (a.save || -9e9);
    if (S.bpSort === 'low') return (a.jp || 9e9) - (b2.jp || 9e9);
    if (S.bpSort === 'amt') return (b2.save || -9e9) - (a.save || -9e9) || (a.jp || 9e9) - (b2.jp || 9e9);
    return (b2.pct || -999) - (a.pct || -999) || (a.jp || 9e9) - (b2.jp || 9e9);
  }
  var sorted = filtered.slice().sort(bpCmp);
  var picks = bpFilterPicks();
  var h = '<div class="wrap"><button type="button" class="back" data-back="1">← 뒤로</button>' + fbar(), fjw = fair.filter(jpDeal).length;
  h += '<div class="fbh x-m">' + (lg ? '<img src="' + lg + '" alt="' + esc(bkey) + ' 로고">' : '') + '<h1>' + esc(b.ko) + ', <span class="ib">어디가 쌀까요?</span></h1><p class="fans">' + (avgPct !== null && avgPct > 0 ? '일본이 평균 <b>' + avgPct + '%</b> 싸요' : isJpGuide ? '한국 가격은 아직 확인 중이에요' : isJpOnly ? '일본에서만 파는 브랜드예요' : !validPcts.length ? '한국 가격을 다시 확인하고 있어요' : fjw ? '비교한 ' + validPcts.length + '개 중 ' + fjw + '개만 일본이 더 싸요' : '한국이 더 싸거나 비슷해요') + '</p></div>';
  h += '<header class="bp-head' + (b.intro ? ' has-intro' : '') + '"><div class="bp-main"><div class="bp-top">' +
    (lg ? '<span class="bp-logo"><img src="' + lg + '" alt="' + esc(bkey) + ' 로고" loading="eager"></span>' : '') +
    '<div class="bp-titles"><h1>' + esc(b.ko) + ' <span class="bp-en">' + esc(bkey) + '</span></h1><div class="bp-badges">' + offBadges(b.official) + '</div></div></div>' +
    banHtml +
    '<p class="bp-meta">등록 상품 ' + allItems.length + '개' + chk + '<span class="bp-fx"> · 환율 기준 ' + esc(dt(FX.date)) + ' (100엔 = ' + RATE.toLocaleString('ko-KR',{maximumFractionDigits:2}) + '원)</span></p></div>' + brandIntroHtml(b) + '</header>';
  h += '<section class="bp-sec">' + fSide(S.bpSide, 'data-bpside', allItems);
  if (picks.length) {
    var bpWinN = sorted.filter(jpDeal).length;
    h += '<p class="bp-fline">전체 ' + allItems.length + '개 중 <b>' + sorted.length + '개</b>' + (sorted.length && bpWinN ? ' · 일본이 저렴 ' + bpWinN + '개' : '') + '</p>';
  }
  var bpSorts = [['pct', '절약률순'], ['amt', '절약 금액순'], ['low', '낮은 가격순']];
  var bpCur = bpSorts.some(function(x){ return x[0] === S.bpSort; }) ? S.bpSort : 'pct';
  var bpCurT = bpSorts.filter(function(x){ return x[0] === bpCur; })[0][1];
  var fIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
  /* 상품이 3개 이하면 한눈에 보이므로 정렬·필터 줄을 두지 않는다 */
  if (allItems.length > 3 || picks.length) h += '<div class="rk-bar sr-bar">' +
    (compared.length
      ? '<div class="seg rk-sseg" role="group" aria-label="정렬">' + bpSorts.map(function(x){ return '<button type="button" data-bpsort="' + x[0] + '" aria-pressed="' + (x[0] === bpCur) + '" class="' + (x[0] === bpCur ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        fSort('data-bpsort', bpSorts, bpCur) + '<label class="rk-sort"><span aria-hidden="true">' + bpCurT + '</span><select data-bpsort-sel="1" aria-label="정렬">' + bpSorts.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === bpCur ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'
      : '<span class="bp-sort-lbl">낮은 가격순</span>') +
    '<button type="button" class="rk-fbtn' + (S.bpFOpen ? ' open' : '') + '" data-act="bpFilter" aria-expanded="' + (!!S.bpFOpen) + '" aria-controls="bpFPanel">' + fIcon + '<span class="fbt-t">필터</span>' + (picks.length ? ' <span class="rk-fcnt">' + picks.length + '</span>' : '') + '</button></div>';
  if (picks.length) {
    h += '<div class="rk-picks sr-picks" role="group" aria-label="고른 필터">' +
      picks.map(function(x){ return '<button type="button" class="rk-pick" data-bpx="' + x[0] + '" aria-label="' + esc(x[1]) + ' 필터 지우기">' + esc(x[1]) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>'; }).join('') +
      '<button type="button" class="rk-clear" data-act="bpReset">초기화</button></div>';
  }
  if (S.bpFOpen) h += bpFilterSheetHtml(b, allItems, compared, sorted);
  document.body.classList.toggle('srf-lock', !!S.bpFOpen);
  h += sorted.length
    ? jpNote(sorted.slice(0, S.bpN)) + '<div class="grid bp-grid x-p">' + sorted.slice(0, S.bpN).map(cardBrandItem).join('') + '</div>' + frows(sorted.slice(0, S.bpN)) + '<div class="count">' + Math.min(S.bpN, sorted.length) + ' / ' + sorted.length + '개 상품</div>' + (sorted.length > S.bpN ? '<button type="button" class="more" data-act="bpMore">상품 더 보기</button>' : '')
    : '<div class="sr-fempty"><h2>선택한 조건에 맞는 상품이 없어요.</h2><p>' + esc(b.ko) + ' 등록 상품은 <b>' + allItems.length + '개</b>가 있어요. 가격 비교나 상품 종류를 바꿔 보세요.</p><div class="sr-fempty-acts"><button type="button" class="srf-apply" data-act="bpFilterOpen">필터 수정하기</button><button type="button" class="srf-reset" data-act="bpReset">전체 ' + allItems.length + '개 보기</button></div></div>';
  h += '</section>';
  var stKey = '#' + bkey, bStores = storesOf(stKey);
  if (bStores.length) {
    S.mapB = stKey;
    h += '<section class="blk fst" id="buy"><button type="button" class="aq x-m" data-aq="store" aria-expanded="false"><b>일본 어디서 사요?</b><em>매장 ' + bStores.length + '곳</em></button><div class="sh"><span class="no">STORE MAP</span><h2>일본 취급 매장</h2></div><p class="lead">' + esc(b.ko) + ' 취급 매장 ' + bStores.length + '곳이에요. 찾는 상품이 있는지 가기 전에 매장에 물어보세요.</p><div id="mapsec">' + mapSection([stKey]) + '</div></section>';
  }
  if (b.intro) h += '<section class="fst fbt x-m"><button type="button" class="aq x-m" data-aq="about" aria-expanded="false"><b>어떤 브랜드예요?</b></button><div class="fbt-b"><p><b>' + esc(b.intro.lead) + '</b></p><p>' + esc(b.intro.more) + '</p><dl>' + b.intro.facts.map(function(f){ return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl><p class="s">참고 ' + b.intro.src.map(function(x){ return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>'; }).join(', ') + '</p></div></section>';
  var otherBrands = PJ.brands.filter(function(x){ return x.key !== bkey && (x.official === 'jp' || ALL.some(function(d){ return d.brand === x.key && d.both; })); });
  h += '<section class="blk bp-others"><div class="sh"><span class="no">OTHER BRANDS</span><h2>다른 브랜드 바로가기</h2></div>' + brandStoriesHtml(otherBrands, '다른 브랜드 바로가기') + '</section>';
  h += '</div>';
  app.innerHTML = h;
  var sbBp = app.querySelector('.srf-body'); if (sbBp && prevSrfY) sbBp.scrollTop = prevSrfY;
  if (!keepScroll) window.scrollTo(0, 0);
}
var LB_N = 30, LB_MS = 4000;
/* 후보: 한국·일본 가격을 최근에 확인했고 사진이 있으며 품절이 아닌 상품을 절약률순으로, 브랜드마다 2개까지 최대 30개 */
function lbPool(){
  var seen = {};
  return freshFirst(ALL.filter(function(d){ return jpDeal(d) && d.ph && !soldOut(d) && !gone(d); }), 20).sort(function(a, b){ return b.pct - a.pct; }).filter(function(d){ seen[d.brand] = (seen[d.brand] || 0) + 1; return seen[d.brand] <= 2; }).slice(0, LB_N);
}
/* 후보를 섞어 놓고 차례로 꺼내므로 모든 상품이 고르게 나온다. 지금 보이는 상품·브랜드는 건너뛴다. at 은 바꿀 칸 */
var lbDeck = [];
function lbNext(at){
  var on = (S.lb || []).filter(function(id, i){ return i !== at; }).map(function(id){ return ALL[id].brand; });
  for (var k = 0; k < 2; k++) {
    for (var i = 0; i < lbDeck.length; i++) if (S.lb.indexOf(lbDeck[i]) < 0 && on.indexOf(ALL[lbDeck[i]].brand) < 0) return ALL[lbDeck.splice(i, 1)[0]];
    lbDeck = lbDeck.concat(lbPool().map(function(d){ return d.id; }).filter(function(id){ return lbDeck.indexOf(id) < 0; }).map(function(id){ return [Math.random(), id]; }).sort(function(a, b){ return a[0] - b[0]; }).map(function(x){ return x[1]; }));
  }
  return null;
}
/* 들어올 때마다 다른 상품 5개로 시작한다 */
function lbNow(){
  if (!S.lb) { S.lb = []; for (var i = 0; i < 5; i++) { var d = lbNext(-1); if (d) S.lb.push(d.id); } }
  return S.lb.map(function(id){ return ALL[id]; }).filter(Boolean);
}
function lbInner(d, i){ return '<span class="lbk-ph"><img class="pimg" src="' + esc(photoUrl(d.ph, i === 0 ? 900 : 500)) + '" alt="' + esc(d.ko + ' ' + itemTitle(d)) + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" decoding="async" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'"></span><span class="lbk-cap"><small>' + esc(d.ko) + '</small><b>' + esc(itemTitle(d)) + '</b><span class="lbk-pct"><em>' + Math.round(d.pct) + '%</em></span><span class="lbk-money">' + fmt(d.save) + '원' + (needsBundle(d) ? ' (면세 시)' : ' 절약') + '</span></span>'; }
function lbTile(d, i){ return '<a class="lbk-t' + (i === 0 ? ' big' : '') + '" href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + lbInner(d, i) + '</a>'; }
/* 옷이 잘리지 않게 사진 전체를 보여 주고, 남는 칸은 사진의 가장자리 색으로 채운다 */
function lbEdge(el){
  [].forEach.call(el.querySelectorAll('.lbk-ph > img'), function(im){
    var box = im.parentNode, d = ALL[+box.closest('[data-item]').dataset.item];
    edgeWrap(box, im, im.src);
    watchPhoto(box, im, function(){
      clearPhoto(box);
      showExample(box, d, true);
    });
  });
}
var lbTimer = null, lbTouch = 0, lbStep = 0;
/* 휴대폰은 검색창 바로 아래, 넓은 화면은 소개 글 옆. 화면을 돌리거나 창 크기를 바꾸면 자리를 옮긴다 */
function lbPlace(){
  var g = app.querySelector('.lbk-grid'), to = g && app.querySelector(window.innerWidth <= 760 ? '.lbk-slot' : '.lbk-in');
  if (to && g.parentNode !== to) to.appendChild(g);
}
window.addEventListener('resize', lbPlace);
function lbSync(){
  [].forEach.call(app.querySelectorAll('.hz'), function(x){ if (!x.dataset.on) { x.dataset.on = '1'; lbEdge(x); } });
  var g = app.querySelector('.lbk-grid'); clearInterval(lbTimer); lbTimer = null;
  if (g) lbEdge(g);
  if (!g || RM) return;
  if (!g.dataset.on) { g.dataset.on = '1'; ['touchstart', 'touchmove', 'scroll'].forEach(function(ev){ g.addEventListener(ev, function(){ lbTouch = Date.now(); }, {passive: true}); }); }
  lbTimer = setInterval(lbSwap, LB_MS);
}
/* 한 번에 한 칸만 바꾼다. 가리키거나 만지는 중, 화면 밖, 다른 창이 떠 있을 때는 쉰다 */
function lbSwap(){
  var g = app.querySelector('.lbk-grid'); if (!g || document.visibilityState !== 'visible' || document.querySelector('dialog[open]')) return;
  var bx = g.getBoundingClientRect(); if (bx.bottom < 80 || bx.top > window.innerHeight - 80) return;
  if ((window.matchMedia('(hover:hover)').matches && g.matches(':hover')) || g.contains(document.activeElement) || Date.now() - lbTouch < 6000) return;
  /* 큰 칸부터 차례로. 휴대폰에서는 지금 보이는 칸만 */
  var T = g.children, i = -1;
  for (var n = 0; n < 5; n++) { var c = [0, 3, 1, 4, 2][lbStep++ % 5], q = T[c] && T[c].getBoundingClientRect(); if (q && Math.min(q.right, window.innerWidth) - Math.max(q.left, 0) > q.width / 2) { i = c; break; } }
  if (i >= 0) lbPut(T[i], i, 3);
}
function lbPut(el, i, tries){
  var d = lbNext(i), im = new Image(); if (!d) return;
  im.onerror = function(){ if (tries > 1) lbPut(el, i, tries - 1); }; /* 사진이 안 열리면 다음 상품으로 */
  im.onload = function(){
    if (!el.isConnected || Date.now() - lbTouch < 1500) return;
    el.classList.add('sw');
    setTimeout(function(){
      if (!el.isConnected) return;
      S.lb[i] = d.id; el.href = itemHref(d.id); el.dataset.item = d.id; el.innerHTML = lbInner(d, i); lbEdge(el);
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.classList.remove('sw'); }); });
    }, 360);
  };
  im.src = photoUrl(d.ph, i === 0 ? 900 : 500);
}
var homeOrders = [['pct','절약률순'],['amt','절약 금액순'],['low','낮은 가격순']];
/* ---- 첫 화면(12/29, 피그마 시안): 검은 첫 칸 → 브랜드 → 일본이 저렴한 상품 → 매장 찾기 ---- */
var HZ_ARR = '<svg class="hz-ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>', HZ_UP = '<svg class="hz-ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>',
    HZ_PIN = '<svg class="hz-pin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.500 14.800 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    HZ_FIND = '<svg class="hz-fi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>';
var HZ_BR = ['orSlow', 'PORTER', 'AURALEE', 'FULLCOUNT', 'NEEDLES', 'Hender Scheme'];
/* 첫 칸의 사진: 일본 전용 상품 가운데 지금 살 수 있고 사진이 있는 것. 들어올 때마다 바뀐다 */
function hzPick(){
  if (S.hzId == null) {
    var L = ALL.filter(function(d){ return d.official === 'jp' && d.yen && d.ph && !soldOut(d) && !gone(d); });
    if (!L.length) L = lbPool();
    S.hzId = L.length ? L[Math.floor(Math.random() * L.length)].id : -1;
  }
  return ALL[S.hzId];
}
function hzPh(d, w, eager){ return '<span class="hz-ph lbk-ph"><img class="pimg" src="' + esc(photoUrl(d.ph, w)) + '" alt="' + esc(d.ko + ' ' + itemTitle(d)) + '" loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async" referrerpolicy="no-referrer"></span>'; }
/* 많이 아끼는 상품: 브랜드가 겹치지 않게 절약률 순서로 */
function hzList(){ var seen = {}; return lbPool().filter(function(d){ if (seen[d.brand]) return false; return seen[d.brand] = 1; }).slice(0, 3); }
function homeTop(ct){
  var d = hzPick(), jpItem = d && d.official === 'jp';
  var h = '<section class="hz-hero hz"><div class="hz-in"><div class="hz-tx"><span class="hz-k">일본 편집샵 가격 비교</span><h1><span class="x-p">일본에서 사면<br><em>얼마나 아낄까?</em></span><span class="x-m">일본 쇼핑 가격 비교</span></h1><p class="x-p"><span class="ib">' + PJ.brands.length + '개 브랜드 · ' + ct.total + '개 상품</span><br><span class="ib">한국가와 일본 면세 환급가 비교</span></p></div>';
  if (d) h += '<a class="hz-pick" href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + (jpItem ? '<span class="hz-tag">일본에서만</span>' : '') + hzPh(d, 900, true) + '<span class="hz-pc"><small>' + esc(d.ko) + '</small><b>' + esc(itemTitle(d)) + '</b><span><small>' + jpSubShort(d) + '</small><b>' + fmt(d.jpc || d.jp) + '원</b></span></span></a>';
  h += '<div class="hz-sr"><label class="hz-search">' + HZ_FIND + '<span class="sr-only">브랜드, 상품명, 품번 검색</span><input id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="' + (innerWidth < 360 ? '브랜드, 품번' : innerWidth <= 760 ? '브랜드, 이름, 품번' : '브랜드, 상품명, 품번 검색') + '" value="' + esc(S.q) + '"><button type="button" data-act="go">검색</button></label>' +
    '<div class="hz-hints"><span>많이 찾는 검색어</span>' + ['오어슬로우 105', '포터 탱커', '오라리 셔츠'].map(function(x){ return '<button type="button" data-q="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div></div></div></section>';
  h += '<div class="wrap hz-res"><div id="res">' + resultsHtml() + '</div>' + favAlert() + '</div>';
  h += '<div class="fh x-m"><div class="fh-title"><h2>브랜드로 찾기</h2><a href="#/brands">전체 ' + PJ.brands.length + '개' + HZ_ARR + '</a></div><div class="fbg">' + HZ_BR.map(function(k){ return B[k] ? k : k.toUpperCase(); }).filter(function(k){ return B[k]; }).map(function(k){ var lg = logoOf(k); return '<a href="' + brandHref(k) + '">' + (lg ? '<img src="' + lg + '" alt="" loading="lazy">' : '<i>' + esc(k) + '</i>') + '<span>' + esc(B[k].ko) + '</span></a>'; }).join('') + '</div>' +
    '<a class="fgo k" href="/#/ranking">많이 아끼는 상품 보기' + HZ_ARR + '</a>' + (ALL.some(koreaPick) ? '<a class="fgo" href="/#/korea">한국이 더 싼 상품도 있어요' + HZ_ARR + '</a>' : '') + (POSTS[0] ? '<a class="fgo" href="/read/' + esc(POSTS[0].slug) + '/"><span><small>읽을거리</small>' + esc(POSTS[0].title) + '</span>' + HZ_ARR + '</a>' : '') + '</div>';
  h += '<nav class="hz-brs x-p" aria-label="브랜드 바로가기"><div class="wrap">' + HZ_BR.filter(function(k){ return B[k]; }).map(function(k){ var lg = logoOf(k); return '<a href="' + brandHref(k) + '">' + (lg ? '<img src="' + lg + '" alt="" loading="lazy">' : '<i>' + esc(k) + '</i>') + '<span>' + esc(B[k].ko) + '</span></a>'; }).join('') + '<a class="all" href="/#/brands">브랜드 전체' + HZ_ARR + '</a></div></nav>';
  var L = hzList();
  h += '<section class="hz-deal hz x-p"><div class="wrap"><div class="hz-h"><h2>일본에서 더 저렴해요</h2><a href="/#/ranking"><span class="hz-w">절약률 </span>순위 보기' + HZ_ARR + '</a></div><p class="hz-lead">일본가는 면세 환급 후 예상 금액이에요.</p><div class="hz-list">' +
    L.map(function(x, i){
      return '<a class="hz-it" href="' + itemHref(x.id) + '" data-item="' + x.id + '"><span class="hz-no">0' + (i + 1) + '</span>' + hzPh(x, 700, false) +
        '<span class="hz-b"><small>' + esc(x.ko) + (codeOf(x) ? '<i> / ' + esc(codeOf(x).toUpperCase()) + '</i>' : '') + '</small><b>' + esc(itemTitle(x)) + '</b><span class="hz-p"><span><i>한국 </i>' + fmt(x.krb) + '원</span> → <strong><i>일본 </i>' + fmt(x.jpc) + '원</strong></span></span>' +
        '<span class="hz-s"><em>' + Math.round(x.pct) + '%<i> 절약</i></em><b>' + fmt(x.save) + '원 절약</b></span>' + HZ_ARR + '</a>';
    }).join('') + '</div><div class="hz-foot"><span>' + dt(FX.date) + ' 하나은행 고시 환율 기준 · <span class="ib">매장 사정에 따라 가격이 달라질 수 있어요.</span></span><a href="/#/guide">면세·계산 기준 보기' + HZ_ARR + '</a></div></div></section>';
  var C = ['tokyo', 'osaka', 'kyoto'].filter(function(k){ return SM.cities[k]; });
  h += '<section class="hz-map x-p"><div class="wrap"><div class="hz-h"><h2>여행지에서 매장 찾기</h2><a href="/#/stores">전체 지도 보기' + HZ_ARR + '</a></div><div class="hz-cs">' + C.map(function(k){
      var c = SM.cities[k]; return '<a href="/#/stores/' + k + '">' + HZ_PIN + '<span><b>' + esc(c.ko) + '</b><small>매장 ' + stCount(k) + '곳</small></span>' + HZ_UP + '<em>' + esc(c.zones.filter(function(z){ return !z.out; }).slice(0, 2).map(function(z){ return z.n; }).join(', ')) + '</em></a>';
    }).join('') + '</div><a class="hz-m1" href="/#/stores"><i>' + HZ_PIN + '</i><span><b>여행지에서 매장 찾기</b><small>도쿄 · 오사카 · 교토 등 ' + allStores().length + '곳</small></span>' + HZ_UP + '</a></div></section>';
  var more = dropHtml() + recentHtml(2, false);
  return h + (more ? '<div class="wrap hz-more">' + more + '</div>' : '');
}
function home(scrollTo){
  var prevSrfY = (app.querySelector('.srf-body') || {}).scrollTop || 0;
  if (scrollTo == null) { var hs0 = (location.hash.match(/^#\/(ranking|jponly|brands|guide)$/) || [])[1]; if (hs0) scrollTo = hs0; }
  var ct = dataCounts();
  var SO_N = ALL.filter(function(d){ return jpDeal(d) && soldOut(d) && !gone(d); }).length;
  var GONE_N = ALL.filter(function(d){ return jpDeal(d) && gone(d); }).length;
  var KR_LOSE = ALL.filter(function(d){ return d.both && !jpDeal(d); }).length;
  var rankBase = ALL.filter(function(d){ return jpDeal(d) && !gone(d) && (S.brand === '전체' || d.brand === S.brand) && (!S.gap || d.official === 'no') && (!S.hideSo || !soldOut(d)); });
  var OLD_N = ALL.filter(function(d){ return jpDeal(d) && !gone(d) && oldKr(d); }).length;
  var oldHidden = !S.showOld && S.brand === '전체', oldHere = rankBase.filter(function(d){ return passF(d) && oldKr(d); }).length;
  var ranked = rankBase.filter(function(d){ return passF(d) && !(oldHidden && oldKr(d)); }).sort(sortF);
  var rbrands = PJ.brands.filter(function(b){ return b.official !== 'jp' && ALL.some(function(d){ return d.brand === b.key && d.both; }); });
  var jpBrands = PJ.brands.filter(function(b){ return b.official === 'jp'; });
  var jp = ALL.filter(function(d){ return d.official === 'jp' && d.yen && (S.jpB === '전체' || d.brand === S.jpB); });
  if (S.jpB === '전체') { var jc = {}, jo = {}; jp.forEach(function(d){ jo[d.id] = jc[d.brand] = (jc[d.brand] || 0) + 1; }); jp = jp.slice().sort(function(a, b){ return soldOut(a) - soldOut(b) || jo[a.id] - jo[b.id]; }); } // 브랜드가 번갈아 나오게
  var gapCount = ALL.filter(function(d){ return d.both && d.save > 0 && d.official === 'no'; });
  var avg = gapCount.reduce(function(s,d){ return s + d.pct; }, 0) / (gapCount.length || 1);
  var h = '';
  var spot = freshFirst(ALL.filter(function(d){ return d.both && d.save > 0 && !gone(d); }), 1).sort(function(a,b){ return b.pct - a.pct; })[0];
  var jpCount = ct.jpOnly;
  var panelKeys = PJ.brands.map(function(b){ return b.key; }).filter(function(k){ return k.length <= 12; });
  var SL = [
    {id:'main', k:'일본 편집샵 가격 비교', t:'일본에서 사면<br><em>얼마나 아낄까?</em>', s:'일본 편집샵 브랜드 ' + PJ.brands.length + '곳, 전체 ' + ct.total + '개 상품(가격 비교 ' + ct.compared + '개 · 일본 전용 ' + ct.jpOnly + '개)을 비교해요.', b:'<a class="hbtn" href="#/ranking">절약률 순위 보기</a>', fb:{kind:'denim',c1:'#2E4466',c2:'#1B2A42',line:'#7C93B4',tag:'ORSLOW'}},
    {id:'spotlight', k:'BRAND SPOTLIGHT', t:esc(spot.ko) + ' ' + esc(itemTitle(spot)) + '<br><em>' + Math.round(spot.pct) + '% 절약</em>', s:'한국 ' + fmt(spot.krb) + '원 → 일본 ' + fmt(spot.jpc) + '원 (' + (spot.duty ? '환급 후 + 관세' : '면세 환급 후') + ')', b:'<button type="button" class="hbtn" data-q="' + esc(spot.ko) + '">' + esc(spot.ko) + ' 전체 비교</button>', fb:{kind:'jacket',c1:'#C0101E',c2:'#8A050C',line:'#5E0308',tag:spot.brand.toUpperCase()}},
    {id:'jponly', k:'JAPAN ONLY', t:'한국엔 없는<br><em>' + jpCount + '개 상품</em>', s:'국내 판매처가 없는 브랜드는 일본 매장에서만 새 상품을 살 수 있어요.', b:'<a class="hbtn" href="#/jponly">일본에서만 보기</a>', fb:{kind:'shirt',c1:'#EDE9E1',c2:'#CFC8BB',line:'#B5AC9C',tag:'SUN SURF'}},
    {id:'taxfree', k:'TAX FREE', t:'소비세 10%까지<br><em>빼고 계산</em>', s:'엔화 정가 × 오늘 환율 ÷ 1.1 — 면세 환급 후 실제로 내는 금액이에요.', b:'<a class="hbtn" href="#/guide">계산 방법 보기</a>', fb:{kind:'coat',c1:'#242424',c2:'#101010',line:'#444444',tag:'PORTER'}},
    {id:'saved', k:'TOGETHER WE SAVED', t:'사용자들이 지금까지<br><em><span class="totSave">' + fmt(totalSaved().sum) + '</span>원</em> 아꼈어요', s:'<span class="totN">' + totalSaved().n + '</span>개의 실구매 후기가 모였어요. 후기를 남기면 내가 아낀 금액도 함께 저장돼요.', b:'<a class="hbtn" href="#/me">내 절약 금액 보기</a>', fb:{kind:'tee',c1:'#F4F1EA',c2:'#D8D2C6',line:'#BDB5A6',tag:'KIRAKIRA'}}
  ];
  if (totalSaved().n < 1) SL = SL.filter(function(x){ return x.k !== 'TOGETHER WE SAVED'; });
  var cur = (S.slide || 0) % SL.length;
  var rkFoot = hasBannerRakuten() ? '<div class="hero-rk-credit"><a href="https://developers.rakuten.com/" target="_blank" rel="noopener noreferrer">Supported by Rakuten Developers</a></div>' : '';
  // 사진 중심 첫 화면 (룩북): 많이 아끼는 상품 5개. 들어온 시각마다 다른 묶음으로 시작하고, 보는 동안 하나씩 바뀐다
  h += homeTop(ct);
  var topH = h; h = '';
  // ranking
  var rankNotes = '<p class="rank-note">※ 한국가는 국내 판매가(편집샵·공식몰, 할인 중이면 할인가)와 일본 공식몰의 한국 배송가(배송비 포함), KREAM 최저 구매가 중 더 싼 쪽, 일본가는 소비세 전액 환급(÷1.1)·트래블카드(수수료 0%) 기준이에요. 한 상품만으로 입국 면세 <span class="nb">한도($800)를</span> 넘으면 자진신고 시 예상 세금을 더해 계산했어요.</p>' +
    (KR_LOSE ? '<p class="rank-note">※ 한국가가 더 낮거나 두 가격이 비슷한 상품 ' + KR_LOSE + '개는 뺐어요. 차이가 5,000원 미만이거나 한국가의 3% 미만이면 비슷한 가격으로 봐요.</p>' : '') +
    (OLD_N ? '<p class="rank-note">※ 한국가를 확인한 지 30일, 할인가는 7일이 지난 상품은 순위에서 빼 둬요. 「함께 보기」를 누르면 볼 수 있어요.</p>' : '') +
    (SO_N ? '<p class="rank-note">※ 일본 온라인 품절 상품은 순위 뒤쪽에 둬요. 그래서 브랜드의 「최대 %」가 순위 위쪽에 안 보일 수 있어요.</p>' : '') +
    (SO_N ? '<p class="rank-note so-note">※ 온라인 품절이어도 일본 매장에는 있을 수 있어요. 상품 상세의 일본어 재고 문의 문구로 확인해 보세요.</p>' : '') +
    '<p class="rank-note">※ 상품 사진은 각 판매처의 사진이며, 출처는 상품 상세에 적어 둬요.</p>';
  var rkFCount = (S.gap ? 1 : 0) + (S.view !== 'brand' && S.hideSo ? 1 : 0) + (S.view !== 'brand' && S.brand !== '전체' ? 1 : 0) + (S.view !== 'brand' && S.pb !== '전체' ? 1 : 0);
  var isBr = S.view === 'brand', rkSorts = isBr ? [['pct','절약률순'],['amt','절약 금액순']] : homeOrders;
  var rkCur = rkSorts.some(function(x){ return x[0] === S.sort; }) ? S.sort : 'pct';
  // 제목 → 한 줄 설명(누르면 계산 기준) → 한 줄 도구 → 고른 필터 → 한 줄 안내 → 목록
  h += '<section class="blk" id="ranking"><div class="wrap">' + pgHead('<span class="x-p">절약률 순위</span><span class="x-m">뭘 사면 <span class="ib">많이 아낄까요?</span></span>', '<div class="seg pg-seg' + (isBr ? '' : ' x-p') + '" role="group" aria-label="보기 방식"><button type="button" data-view="item" aria-pressed="' + !isBr + '" class="' + (isBr ? '' : 'on') + '">상품별</button><button type="button" data-view="brand" aria-pressed="' + isBr + '" class="' + (isBr ? 'on' : '') + '">브랜드별</button></div>', '') + '<details class="rk-why"><summary><span>한국·일본 가격을 확인한 <b>' + ct.compared + '개</b> 비교</span><em>계산 기준</em></summary><div class="rk-whyb"><p>환율은 ' + esc(dt(FX.date)) + ' 기준 <span class="nb">100엔 = ' + RATE.toLocaleString('ko-KR',{maximumFractionDigits:2}) + '원이에요.</span></p>' + rankNotes.replace(/※ /g, '') + '</div></details>';
  if (!isBr) h += kindBar(rankBase);
  var rkFIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
  h += '<div class="rk-bar"><div class="rk-sorts" role="group" aria-label="정렬">' + rkSorts.map(function(x){ return '<button type="button" data-sort="' + x[0] + '" aria-pressed="' + (x[0] === rkCur) + '" class="' + (x[0] === rkCur ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' + fSort('data-sort', rkSorts, rkCur) +
    '<button type="button" class="rk-fbtn' + (S.rkFOpen ? ' open' : '') + '" data-act="rkFilter" aria-expanded="' + (!!S.rkFOpen) + '" aria-controls="rkPanel">' + rkFIcon + '<span class="fbt-t">필터</span>' + (rkFCount ? ' <span class="rk-fcnt">' + rkFCount + '</span>' : '') + '</button></div>';
  var rkPick = [];
  if (!isBr && S.pb !== '전체') rkPick.push(['pb', S.pb]);
  if (!isBr && S.brand !== '전체') rkPick.push(['brand', (B[S.brand] || {}).ko || S.brand]);
  if (S.gap) rkPick.push(['gap', '국내 공식 없음']);
  if (!isBr && S.hideSo) rkPick.push(['hideSo', '일본 온라인 품절 제외']);
  if (rkPick.length) h += '<div class="rk-picks sr-picks" role="group" aria-label="고른 필터">' + rkPick.map(function(x){ return '<button type="button" class="rk-pick" data-rkx="' + x[0] + '" aria-label="' + esc(x[1]) + ' 필터 지우기">' + esc(x[1]) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>'; }).join('') + '<button type="button" class="rk-clear" data-act="rkClear">초기화</button></div>';
  var bs = isBr ? brandStats() : null;
  if (S.rkFOpen) {
    var rkChip = function(on, attr, t){ return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" ' + attr + '>' + t + '</button>'; };
    var rkBody = '';
    if (!isBr) {
      rkBody += '<div class="srf-sec"><h4>일본가 <small>면세 환급 후 기준</small></h4><div class="srf-chips" role="group" aria-label="일본가">' + PB.map(function(c){ return rkChip(S.pb === c[0], 'data-fp="' + c[0] + '"', c[0]); }).join('') + '</div></div>';
    }
    rkBody += '<div class="srf-sec"><h4>조건</h4><div class="srf-chks">' +
      '<label class="srf-chk"><input type="checkbox" data-rkgap="1"' + (S.gap ? ' checked' : '') + '><span class="srf-cbox" aria-hidden="true">✓</span><span><b>국내 공식 판매처 없는 브랜드만</b><small>편집샵·일본 현지 구매 브랜드 위주로 봐요</small></span></label>' +
      (isBr ? '' : '<label class="srf-chk"><input type="checkbox" data-rkso="1"' + (S.hideSo ? ' checked' : '') + '><span class="srf-cbox" aria-hidden="true">✓</span><span><b>일본 온라인 품절 제외</b><small>오프라인 매장 재고는 다를 수 있어요</small></span></label>') +
      '</div></div>';
    if (!isBr) {
      rkBody += '<div class="srf-sec"><h4>브랜드</h4><div class="srf-chips srf-brands" role="group" aria-label="브랜드">' + ['전체'].concat(rbrands.map(function(b){ return b.key; })).map(function(k){ return rkChip(S.brand === k, 'data-brand="' + esc(k) + '"', esc(k === '전체' ? '전체' : B[k].ko)); }).join('') + '</div></div>';
    }
    var rkApplyTxt = isBr ? (bs.length ? '브랜드 ' + bs.length + '곳 보기' : '조건에 맞는 브랜드 없음') : (ranked.length ? '상품 ' + ranked.length + '개 보기' : '조건에 맞는 상품 없음');
    h += '<div class="srf-dim" data-act="rkFilter" aria-hidden="true"></div>' +
      '<div class="srf-sheet" id="rkPanel" role="dialog" aria-modal="true" aria-label="절약률 순위 필터">' +
        '<div class="srf-handle" aria-hidden="true"></div>' +
        '<div class="srf-hrow"><strong>필터</strong><button type="button" class="srf-x" data-act="rkFilter" aria-label="필터 닫기">닫기 ×</button></div>' +
        '<div class="srf-body">' + rkBody + '</div>' +
        '<div class="srf-foot"><button type="button" class="srf-reset" data-act="rkClear">초기화</button><button type="button" class="srf-apply" data-act="rkFilter">' + rkApplyTxt + '</button></div>' +
      '</div>';
  }
  if (S.view === 'brand') {
    var mx = bs.reduce(function(m,r){ return Math.max(m, S.sort === 'amt' ? r.save : r.pct); }, 1);
    h += '<p class="rk-say"><span>비교 상품이 2개 이상인 브랜드의 평균이에요</span></p>';
    h += bs.length ? '<div class="lb-list">' + bs.slice(0, S.brN).map(function(r, i){ return rowBrand(r, i, mx); }).join('') + '</div><div class="count">' + Math.min(S.brN, bs.length) + ' / ' + bs.length + '개 브랜드</div>' + (bs.length > S.brN ? '<button type="button" class="more" data-act="brMore">브랜드 더 보기</button>' : '') : '<div class="sr-fempty"><h2>조건에 맞는 브랜드가 없어요.</h2><p>필터 조건을 바꾸거나 초기화해 보세요.</p><div class="sr-fempty-acts"><button type="button" class="srf-apply" data-act="rkFilterOpen">필터 수정하기</button><button type="button" class="srf-reset" data-act="rkClear">필터 지우기</button></div></div>';
  } else {
    var rkN = S.rankN;
    var rankCountLabel = ranked.length + '개 중 ' + Math.min(rkN, ranked.length) + '개를 보고 있어요' + (ranked.length === ct.compared - KR_LOSE - GONE_N - (oldHidden ? OLD_N : 0) && KR_LOSE + GONE_N ? ' · ' + [KR_LOSE ? '한국이 더 싸거나 비슷한 ' + KR_LOSE + '개' : '', GONE_N ? '판매 페이지가 없어진 ' + GONE_N + '개' : ''].filter(Boolean).join(', ') + '는 순위에서 뺌' : (ranked.length < ct.compared ? ' · 필터 적용 중' : ''));
    var rkSay = [], rkOldOn = oldHere && S.brand === '전체';
    if (S.cat !== '전체' || rkPick.some(function(x){ return x[0] !== 'hideSo'; })) rkSay.push('상품 <b>' + ranked.length + '개</b>');
    if (rkOldOn) rkSay.push('확인한 지 오래된 가격 <b>' + oldHere + '개</b>' + (oldHidden ? '는 뺐어요' : '도 보여요'));
    if (!S.hideSo && ranked.some(soldOut)) rkSay.push('품절은 뒤쪽');
    if (rkSay.length) h += '<p class="rk-say"><span>' + rkSay.join(' · ') + '</span>' + (rkOldOn ? '<button type="button" data-act="showOld" aria-pressed="' + S.showOld + '">' + (oldHidden ? '함께 보기' : '빼고 보기') + '</button>' : '') + '</p>';
    h += ranked.length ? frows(ranked.slice(0, rkN), true) + '<div class="x-p">' + rankList(ranked.slice(0, rkN)) + '</div>' + '<div class="count x-p">' + rankCountLabel + '</div>' + (ranked.length > rkN ? '<button type="button" class="more" data-act="rankMore">순위 더 보기</button>' : '') : '<div class="sr-fempty"><h2>선택한 조건에 맞는 상품이 없어요.</h2><p>가격이나 브랜드, 종류 조건을 바꿔 보세요.</p><div class="sr-fempty-acts"><button type="button" class="srf-apply" data-act="rkFilterOpen">필터 수정하기</button><button type="button" class="srf-reset" data-act="rkClearAll">필터 지우기</button></div></div>';
  }
  h += '</div></section>';
  var rankH = h; h = '';
  var cmpBrands = PJ.brands.filter(function(b){ return b.official !== 'jp' && ALL.some(function(d){ return d.brand === b.key && d.both; }); });
  var jpGuideBrands = PJ.brands.filter(function(b){ return b.official !== 'jp' && !ALL.some(function(d){ return d.brand === b.key && d.both; }); });
  var mainBrands = PJ.brands.filter(function(b){ return b.official === 'jp' || ALL.some(function(d){ return d.brand === b.key && d.both; }); });
  // jp only
  if (scrollTo === 'jponly') {
    var jf = S.jpB === '전체' ? hzPick() : jp.filter(function(d){ return d.ph && !gone(d); }).sort(function(a, b){ return soldOut(a) - soldOut(b); })[0], jAll = S.jpB === '전체';
    h += '<section class="blk jp-pg" id="jponly"><div class="wrap"><div class="fbh x-m"><h1>한국에서는 <span class="ib">못 사는 상품이에요</span></h1><p class="fans g">' + jp.length + '개 상품, 면세 환급 후 가격이에요</p></div><div class="jh hz"><div class="jh-t"><span>JAPAN ONLY</span><h1>일본에서만</h1><p>국내 공식 판매처가 없는 ' + jpBrands.length + '개 브랜드의 상품을 모았어요. <span class="ib">매장 결제액과 면세 환급 후 가격을 미리 확인하세요.</span></p>' +
      (jf ? '<button type="button" data-jpb="' + esc(jAll ? jf.brand : '전체') + '">' + (jAll ? esc(jf.ko) + ' 상품 보기' : '전체 브랜드 보기') + HZ_UP + '</button>' : '') + '</div>' +
      (jf ? '<a class="jh-p" href="' + itemHref(jf.id) + '" data-item="' + jf.id + '">' + hzPh(jf, 900, true) + '<b>' + esc(jf.ko) + ' / ' + esc(itemTitle(jf)) + '</b></a>' : '') + '</div>' +
      '<div class="pg-h jp-h"><div class="pg-t"><h2>일본 전용 상품 <em>' + jp.length + '</em></h2><p class="pg-d">원화는 면세 환급 후 예상 금액이에요.</p></div>' + miniSearch() + '</div>' +
      hwrap('<div class="chips">' + ['전체'].concat(jpBrands.map(function(b){ return b.key; })).map(function(k){ return '<button type="button" class="chip blue' + (S.jpB===k?' on':'') + '" aria-pressed="' + (S.jpB===k) + '" data-jpb="' + esc(k) + '">' + esc(k==='전체'?'전체':B[k].ko) + '</button>'; }).join('') + '</div>') +
      frows(jp.slice(0, S.jpN)) + '<div class="grid jp-grid x-p">' + jp.slice(0, S.jpN).map(cardJp).join('') + '</div>' + (jp.length > S.jpN ? '<button type="button" class="more" data-act="jpMore">일본 전용 상품 ' + jp.length + '개 모두 보기</button>' : '') + '</div></section>';
  }
  var jpH = h; h = '';
  // brands
  function brandCardHtml(b){
    var mine = ALL.filter(function(d){ return d.brand === b.key; });
    var logo = logoOf(b.key), cmp = mine.filter(function(d){ return d.both; }), fair = cmp.filter(fairCmp); // 평균은 브랜드 화면과 같은 기준
    var avg = fair.length ? Math.round(fair.reduce(function(a, d){ return a + d.pct; }, 0) / fair.length) : 0;
    var say = avg > 0 ? '평균 ' + avg + '% 절약' : b.official === 'jp' ? '일본에서만' : fair.length ? (mine.some(koreaPick) ? '한국이 저렴' : '가격 비슷') : cmp.length ? '가격 확인 중' : '일본가 안내';
    return '<a class="bc" href="' + brandHref(b.key) + '" data-bt="' + esc(b.key) + '" data-nm="' + esc((b.ko + ' ' + b.key).toLowerCase().replace(/\s/g, '')) + '"><span class="bc-l">' + (logo ? '<img src="' + logo + '" alt="' + esc(b.key) + ' 로고" loading="lazy" style="--w:' + logoW(b.key) + 'px">' : '<span>' + esc(b.key) + '</span>') + '</span>' +
      '<span class="bc-n"><b>' + esc(b.ko) + '</b>' + HZ_ARR + '</span><span class="bc-m"><small>상품 ' + mine.length + '개</small><em' + (avg > 0 || b.official === 'jp' ? '' : ' class="g"') + '>' + say + '</em></span></a>';
  }
  if (scrollTo === 'brands') h += '<section class="blk" id="brands"><div class="wrap">' + pgHead('브랜드', '', PJ.brands.length + '개 브랜드의 상품 가격과 <span class="ib">일본 취급 매장을 확인하세요.</span>', '한글 또는 영문 브랜드명 검색') + genreBar() + '<div class="bcs">' + genreIn(mainBrands).map(brandCardHtml).join('') + '</div>' +
    (genreIn(jpGuideBrands).length ? '<div class="brands-sub"><h3>일본가만 안내 중인 브랜드 (' + genreIn(jpGuideBrands).length + '곳)</h3><p class="lead">국내 판매가 확인 전이라 일본가와 매장 위치만 먼저 안내해요. 한국가를 아시면 <a href="/#/report">제보하기</a>로 알려 주세요.</p><div class="bcs">' + genreIn(jpGuideBrands).map(brandCardHtml).join('') + '</div></div>' : '') +
    '<p class="bc-no" id="bcNo" hidden>맞는 브랜드가 없어요. <span class="ib">키보드의 검색을 누르면 상품까지 찾아 드려요.</span></p>' +
    '<p class="bc-note">평균 절약률은 최근에 한국과 일본 가격을 모두 확인한 상품의 <span class="ib">면세 환급 후 가격으로 계산했어요.</span></p></div></section>';
  var brH = h; h = '';
  // guide
  var gdArr = '<div class="gd-arr" aria-hidden="true"><span class="arr-h">→</span><span class="arr-v">↓</span></div>';
  h += '<section class="guide-wrap" id="guide">' + ART.passport() + '<div class="wrap"><div class="sh"><span class="no">04 · TAX FREE GUIDE</span><h2><span class="x-p">면세 안내</span><span class="x-m">공항에서 면세 <span class="ib">어떻게 받아요?</span></span></h2></div><div class="guide">' +
    '<div class="gd"><div class="gd-top"><span class="gd-step">STEP 01</span></div><span class="gd-num">5,000엔</span><span class="gd-sub">같은 매장 · 같은 날 · 세금 제외</span><h3>매장에서는 세금 포함 결제</h3><p class="gd-sum">소비세 10% 포함 가격을 먼저 내고, 여권을 보여 주어 면세 기록을 남겨요.</p><details class="gd-more"><summary>자세히</summary><p>2026년 11월 1일부터 일본 매장에서는 소비세 10%가 포함된 가격을 그대로 내요. 같은 매장에서 하루 5,000엔 이상(세금 제외) 사면 여권을 보여 주고 면세 구매 기록을 남겨요.</p></details></div>' +
    gdArr +
    '<div class="gd"><div class="gd-top"><span class="gd-step">STEP 02</span></div><span class="gd-num">90일</span><span class="gd-sub">산 날부터 · 짐 부치기 전 세관 확인</span><h3>출국 때 세관 확인</h3><p class="gd-sum">보안 검색 전 출국장 단말기에서 여권으로 확인받아요. 짐을 부치기 전에 들르세요.</p><details class="gd-more"><summary>자세히</summary><p>산 날부터 90일 안에 물건을 직접 가지고 출국해야 해요. 세관 확인은 보안 검색 전 출국장 일반 구역의 전용 단말기에서 여권으로 해요. 물건을 보여 달라고 할 수 있으니 짐을 부치기 전에 받고, 공항에 여유 있게 가세요. 한 영수증에 든 물건 중 하나라도 확인을 못 받으면 그 영수증 전체가 환급되지 않아요.</p></details></div>' +
    gdArr +
    '<div class="gd"><div class="gd-top"><span class="gd-step">STEP 03</span></div><span class="gd-num">10%</span><span class="gd-sub">소비세 환급 · 수수료는 매장마다</span><h3>소비세 돌려받기</h3><p class="gd-sum">세관 확인이 끝나면 매장이나 환급 업체가 소비세를 돌려줘요.</p><details class="gd-more"><summary>자세히</summary><p>세관 확인이 끝나면 매장(환급 업체)이 소비세를 돌려줘요. 현금·카드·앱·계좌 등 받는 방법은 매장마다 다르고, 수수료를 떼는 곳도 있어요.</p></details></div>' +
    '</div>' + (scrollTo === 'guide' ? checklistHtml(false) : '<a class="txt-link" href="/#/trip">출국·귀국 체크리스트는 <span class="nb">내 여행에서 볼 수 있어요 →</span></a>') + '<p class="gfoot">이 사이트의 일본가는 소비세 전액을 <span class="nb">돌려받았을 때(÷1.1)</span> 기준이에요. 환율은 100엔 = ' + RATE.toLocaleString('ko-KR',{maximumFractionDigits:2}) + '원(' + dt(FX.date) + ')이며, 모든 가격에 출처와 확인 날짜를 적어요. 한국이 더 싸면 그대로 알려 드려요.</p><div>' +
    '</div></div></section>';
  var gdH = h;
  var secH = {ranking: rankH, jponly: jpH, brands: brH, guide: gdH}[scrollTo];
  if (secH) h = '<div class="wrap">' + (scrollTo === 'guide' ? miniSearch() : secTabs(scrollTo)) + '</div>' + secH;
  else {
    h = topH + '<div class="x-p">' + koreaSection(false) + readHome() + '</div>';
  }
  // 필터 줄을 옆으로 밀어 고른 뒤에도 그 위치를 지킨다
  var fsx = [].map.call(app.querySelectorAll('#ranking .frow'), function(x){ return x.scrollLeft; });
  app.innerHTML = h;
  document.body.classList.toggle('srf-lock', !!(scrollTo === 'ranking' && S.rkFOpen));
  var sbRk = app.querySelector('.srf-body'); if (sbRk && prevSrfY) sbRk.scrollTop = prevSrfY;
  if (fsx.length) [].forEach.call(app.querySelectorAll('#ranking .frow'), function(x, i){ if (fsx[i]) x.scrollLeft = fsx[i]; });
  [].forEach.call(app.querySelectorAll('.rk-kind .frow'), function(f){ var o = f.querySelector('.on'); if (o) { var a = o.getBoundingClientRect(), b = f.getBoundingClientRect(); if (a.right > b.right - 28 || a.left < b.left) f.scrollLeft += a.left - b.left - 60; } });
  if (scrollTo) window.scrollTo(0, 0);
}
/* 순위·브랜드 화면의 머리: 제목 왼쪽, 검색 오른쪽(휴대폰은 아래) */
function pgHead(t, side, desc, ph){ return '<div class="pg-h"><div class="pg-t"><h1>' + t + '</h1>' + side + (desc ? '<p class="pg-d">' + desc + '</p>' : '') + '</div>' + miniSearch(ph) + '</div>'; }
/* 브랜드 화면: 적는 대로 카드를 거른다. 검색을 누르면 상품까지 찾는다 */
function brandFind(v){
  var q = v.toLowerCase().replace(/\s/g, ''), n = 0;
  [].forEach.call(app.querySelectorAll('.bc'), function(a){ a.hidden = !!q && a.dataset.nm.indexOf(q) < 0; if (!a.hidden) n++; });
  var sub = app.querySelector('.brands-sub'); if (sub) sub.hidden = !sub.querySelector('.bc:not([hidden])');
  var no = document.getElementById('bcNo'); if (no) no.hidden = n > 0;
}
function miniSearch(ph){
  ph = ph || '브랜드나 품번 검색';
  return '<form class="msearch" role="search" data-msearch="1"><label><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#666" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M16.5 16.5 L21 21"></path></svg><span class="sr-only">' + ph + '</span><input id="q2" type="search" autocomplete="off" enterkeyhint="search" placeholder="' + ph + '"></label><button type="submit">검색</button></form>';
}
/* 쇼핑 리스트와 관심 상품이 모두 비었을 때 두 칸 대신 보이는 첫 안내 */
function tripNone(){ return !cartSummary().its.length && !FAV.some(favItem); }
function tripStart(){
  var ud = undoRow('div');
  var ST = [['쇼핑 리스트', '$800 면세 한도와 관세까지 계산해 드려요.'], ['관심 상품', '하트를 누르면 내려간 가격을 보여 드려요.']];
  var pk = '<div class="x-m" id="tpPick">' + ud + frows(hzList()) + '<a class="tp-go" href="#/ranking">순위에서 더 고르기</a></div>';
  return '<section class="tp-start x-p" id="tpStart"><div class="tps-p"><img src="' + hiPic() + '" alt="" width="260" height="295"></div><div class="tps-b"><h2>첫 상품을 담아 볼까요?</h2><ul>' +
    ST.map(function(x){ return '<li><b>' + x[0] + '</b><span>' + x[1] + '</span></li>'; }).join('') +
    '</ul><div class="tps-a"><a class="tps-go" href="#/ranking">순위에서 고르기</a><a class="tps-2" href="#/brands">브랜드 보기</a></div></div></section>' + pk;
}
/* 내 여행(12/29, 피그마 시안): 검은 요약 → 왼쪽 쇼핑 리스트·관심 상품, 오른쪽 체크리스트 */
function tripPage(){
  var L = FAV.map(function(k){ return ALL.filter(function(d){ return ckey(d) === k; })[0]; }).filter(Boolean);
  var none = tripNone(), cn = cartSummary().its.length;
  var h = '<div class="wrap trippg' + (none ? ' tp0' : '') + '">' + (none ? '' : '<div class="x-m" id="tpAns">' + tripAns() + '</div>') + '<div class="pg-h' + (none ? '' : ' x-p') + '"><div class="pg-t">' + (none ? '<h1>내 여행</h1><p class="pg-d x-m">상품 옆 <b>+</b>를 눌러 담아 보세요.<br>예상 지출과 들를 매장을 알려 드려요.</p>' : '<h1>내 여행</h1>') + '<p class="pg-d x-p">담아 둔 상품의 예상 지출과 <span class="ib">여행 준비를 한곳에서 관리하세요.</span></p></div><div class="tp-act"><button type="button" class="pwa-link" data-pwa hidden>홈 화면에 추가</button><button type="button" class="tp-share" id="tpShare" data-sharecart="1"' + (cartSummary().its.length ? '' : ' hidden') + '>리스트 공유 ↗</button></div></div>';
  h += '<div id="tripSum">' + tripSumInner() + '</div>' + '<div class="tp-g"><div class="tp-m">';
  if (none) h += tripStart(); else {
  h += '<section class="tp-sec" id="tpCart"><div id="homeCartBox">' + homeCartInner() + '</div></section>';
  h += '<section class="tp-sec' + (cn ? ' fst' + (L.length ? '' : ' x-p') + (S.fvOpen ? ' on' : '') : '') + '" id="tpFav">' + (cn ? '<button type="button" class="aq x-m" data-aq="fav" aria-expanded="' + !!S.fvOpen + '"><b>관심 상품</b><em>' + L.length + '개</em></button>' : '') + '<div class="tp-h"><h2>관심 상품 <em>' + L.length + '</em></h2>' + (L.length ? '<button type="button" class="tp-lk' + (L.some(function(d){ return d.yen && CART.indexOf(ckey(d)) < 0; }) ? '' : ' x-p') + '" data-act="favAll">모두 담기</button>' : '') + '</div>';
  var dr = favDrops(), jd = dr.reduce(function(a, d){ return a - Math.min(0, favChg(d).jp); }, 0);
  L = dr.concat(L.filter(function(d){ return dr.indexOf(d) < 0; })); /* 내려간 상품을 앞에 */
  if (dr.length) h += '<p class="fp-sum">저장한 뒤 <em>' + dr.length + '개</em>의 가격이 내려갔어요.' + (jd ? ' 내려간 일본가를 모두 더하면 <em>' + fmt(jd) + '원</em>이에요.' : '') + '</p>';
  h += L.length ? frows(L, false, 'fav') + '<div class="fvs x-p">' + L.map(favRow).join('') + '</div><p class="note">' + (L.some(function(d){ return d.jp && !jpSubCard(d); }) ? '일본가는 면세 환급 후 금액이에요. ' : '') + (RV.uid && SY.ok ? '' : '관심 상품은 이 기기의 브라우저에 저장돼요. ') + '가격을 다시 확인할 때마다 저장한 날과 비교해 보여 드려요. 환율만 바뀐 때는 2% 이상 움직였을 때 알려 드려요.</p>'
    : '<div class="tp-empty"><p>아직 저장한 상품이 없어요. 상품 사진 오른쪽 위의 하트를 누르면 여기에 모여요.</p><a href="#/brands">브랜드에서 찾아보기 →</a></div>';
  h += '</section>';
  }
  var rcH = recentHtml(1, true); if (rcH) h += '<div class="tp-sec tp-rc' + (none ? ' x-p' : '') + '">' + rcH + '</div>';
  h += '</div><aside class="tp-r"><section class="ss" id="tpSt">' + tripStores() + '</section><section id="tpChk">' + checklistHtml(false, true) + '</section><a class="tp-tax x-m" href="#/guide">공항에서 면세 받는 방법' + HZ_ARR + '</a>' + syLine() +
    '<div class="pwa-tip" id="pwaTip" hidden><img src="/icon-192.png?v=3" width="40" height="40" alt=""><button type="button" data-pwa>홈 화면에 추가하기 ›<small>여행 중에 키라키라를 바로 열어 보세요.</small></button><button class="pwa-later" type="button">나중에</button></div></aside></div>';
  h += '<div class="savebar" id="saveBar">' + saveBarInner() + '</div></div>';
  app.innerHTML = h; pwaSync(cartSummary().its.length > 0); favSeen();
}
/* 휴대폰 「내 쇼핑」의 답(12/30, C안): N개 사면 얼마 아껴요. 계산은 컴퓨터의 검은 요약 칸과 같은 값을 쓴다 */
function tripAns(){
  var s = cartSummary(), c = s.c, n = s.its.length, ib = function(t){ return '<span class="ib">' + t + '</span>'; };
  if (!n) return '<h1>관심 상품 ' + FAV.filter(favItem).length + '개</h1><p class="fans g">+를 눌러 담으면 ' + ib('총금액을 계산해 드려요.') + '</p>';
  var total = c.total + s.fee + c.self, pending = s.its.filter(notBought), done = n - pending.length;
  var amount = function(k,v){return '<p class="amount">' + k + '<b>' + fmt(v) + '원</b></p>';};
  var tax = c.noUsd ? '입국 세금 계산 불가' : c.over ? '예상 입국 세금 ' + fmt(c.self) + '원' : '입국 면세 한도 이내';
  var gain = !s.nKr ? '한국 가격 비교 불가' : '한국보다 ' + ib(fmt(Math.abs(s.real)) + (s.real < 0 ? '원 더 비싸요' : '원 절약')) + (n !== s.nKr ? ' (' + s.nKr + '개 기준)' : '');
  return '<div class="plan"><h1>내 여행<span role="status">구매 완료 ' + done + ' / ' + n + '</span></h1>' +
    '<div class="budget">전체 예상 지출<strong>' + fmt(total) + '원</strong><div class="gain">' + gain + '</div>' +
    '<details id="taxPlan"><summary>' + tax + '</summary>' +
    amount('일본 구매 예상액',c.total) + (s.fee ? amount('카드 수수료',s.fee) : '') +
    (c.noUsd ? '<p>달러 환율이 없어 입국 세금은 제외했어요.</p>' : '<p>입국 면세 한도 · 약 $' + Math.round(c.usd).toLocaleString('en-US') + ' / $800</p>' + amount('자진 신고 예상 세금',c.self)) +
    '<p>' + (s.hasSmall ? '단독 면세가 안 되는 상품은 세금 포함 가격으로 계산했어요.' : '일본 소비세를 환급받는 기준이에요.') + '</p>' +
    (s.its.some(krOut) ? '<p>국내 품절 상품은 품절 전 가격을 썼어요.</p>' : '') + '</details></div>' +
    commonStops(pending) + '<span class="progress-track" aria-hidden="true"><i style="width:' + done*100/n + '%"></i></span>' +
    '<div class="filters" role="group" aria-label="쇼핑 목록 보기"><button type="button" data-plan="all" aria-pressed="' + !S.onlyLeft + '">전체 ' + n + '</button><button type="button" data-plan="left" aria-pressed="' + !!S.onlyLeft + '">살 것 ' + pending.length + '</button></div>' +
    (S.onlyLeft && pending.length ? '<div class="remaining" role="status">남은 매장가 합계<strong>' + yen(pending.reduce(function(sum,d){return sum+d.yen;},0)) + '</strong></div>' : '') + '</div>';
}
function commonStops(items){
  var map = new Map();
  items.forEach(function(d){
    storesOf('@'+d.id).forEach(function(x){
      var key = stKeyOf(x);
      if (!map.has(key)) map.set(key,{st:x,items:new Set()});
      map.get(key).items.add(d);
    });
  });
  var hits = Array.from(map.values()).filter(function(g){return g.items.size>1;}).sort(function(a,b){return b.items.size-a.items.size;});
  if (!hits.length) return '';
  return '<details class="stop-list"><summary>함께 볼 수 있는 매장 ' + hits.length + '곳</summary><p>살 것 기준이에요. 방문 전 재고를 확인하세요.</p>' +
    hits.map(function(g){return '<a href="' + rUrl(g.st) + '" target="_blank" rel="noopener"><b>' + esc(g.st.city + ' · ' + (stKo(g.st)||stOrg(g.st))) + '</b> · ' + g.items.size + '개 ↗<span>' + Array.from(g.items).map(function(d){return esc(itemTitle(d));}).join(' · ') + '</span>구글 지도 길찾기</a>';}).join('') + '</details>';
}
var BOUGHT = new Set();
try { var savedBuy = JSON.parse(localStorage.getItem('jp_bought')||'[]'); if (Array.isArray(savedBuy)) BOUGHT = new Set(savedBuy); } catch(e){}
function notBought(d){return !BOUGHT.has(ckey(d));}
function saveBought(){
  BOUGHT.forEach(function(k){if (CART.indexOf(k)<0) BOUGHT.delete(k);});
  try { localStorage.setItem('jp_bought',JSON.stringify(Array.from(BOUGHT))); } catch(e){}
}
function buyCheck(d){
  var on = !notBought(d);
  return '<button type="button" class="mark-buy" data-bought="' + d.id + '" aria-pressed="' + on + '" aria-label="' + esc(itemTitle(d)) + ' 구매 완료">' + (on ? '완료' : '샀어요') + '</button>';
}
document.addEventListener('click',function(e){
  var t = e.target.closest('[data-bought],[data-plan]'); if (!t) return;
  var old = t.getBoundingClientRect().top, key = t.dataset.bought, next;
  if (key != null) {
    var d = ALL[+key]; if (!d || CART.indexOf(ckey(d))<0) return;
    if (notBought(d)) BOUGHT.add(ckey(d)); else BOUGHT.delete(ckey(d));
    saveBought();
    var last = t.closest('li').nextElementSibling || t.closest('li').previousElementSibling;
    next = last && last.querySelector('[data-bought]');
  } else S.onlyLeft = t.dataset.plan === 'left';
  var box = document.getElementById('tpAns'), tax = box.querySelector('#taxPlan[open]'), stops = box.querySelector('.stop-list[open]');
  box.innerHTML = tripAns();
  if (tax) box.querySelector('#taxPlan').open = true;
  if (stops && box.querySelector('.stop-list')) box.querySelector('.stop-list').open = true;
  document.getElementById('homeCartBox').innerHTML = homeCartInner();
  var focus = key != null && app.querySelector('[data-bought="'+key+'"]');
  if (!focus && next) focus = app.querySelector('[data-bought="'+next.dataset.bought+'"]');
  if (!focus) focus = box.querySelector('[data-plan][aria-pressed=true]');
  focus.focus({preventScroll:true});
  if (key != null && focus.hasAttribute('data-bought')) window.scrollBy(0,focus.getBoundingClientRect().top-old);
  else if (key != null) focus.scrollIntoView({block:'center'});
});
/* 담은 상품 한 줄. × 를 누르면 뺀다 */
function tripRow(d){ return frow(d, 0, 'cart'); }
/* 뺀 상품 되돌리기(휴대폰). 알림을 띄우지 않고 뺀 자리에 「되돌리기」를 남겨 다른 단추를 가리지 않는다. 다른 화면으로 가거나 새로 담으면 사라진다 */
var UNDO = null;
function cartOut(d){ var k = ckey(d), i = CART.indexOf(k); if (i < 0) return; if (innerWidth <= 760) UNDO = {k: k, i: i, nm: itemTitle(d), bought:BOUGHT.has(k)}; CART.splice(i, 1); saveCart(); }
function undoRow(tag){ return UNDO ? '<' + tag + ' class="und x-m"><span role="status"><b>' + esc(UNDO.nm) + '</b> 뺐어요</span><button type="button" data-undo="1" aria-label="' + esc(UNDO.nm) + ' 되돌리기">되돌리기</button></' + tag + '>' : ''; }
function tripRows(its){
  var R = its.filter(function(d){return !S.onlyLeft || notBought(d);}).map(tripRow);
  if (!R.length && its.length) R.push('<li class="trip-empty">모두 구매했어요. 전체에서 다시 확인할 수 있어요.</li>');
  if (UNDO) R.splice(its.filter(function(d){ return CART.indexOf(ckey(d)) < UNDO.i; }).length, 0, undoRow('li'));
  return R.join('');
}
document.addEventListener('click', function(e){
  if (!e.target.closest('[data-undo]') || !UNDO) return;
  var u = UNDO, inD = !!e.target.closest('#cartDrawer'); UNDO = null;
  if (CART.indexOf(u.k) < 0) CART.splice(Math.min(u.i, CART.length), 0, u.k);
  if (u.bought) BOUGHT.add(u.k);
  saveCart(); if (inD) drawDrawer();
  var d = ALL.filter(function(x){ return ckey(x) === u.k; })[0], f = d && document.querySelector(inD ? '#cartDrawer .rm[data-k="' + CSS.escape(u.k) + '"]' : '[data-tprm="' + d.id + '"]'); if (f) f.focus({preventScroll: true});
});
document.addEventListener('click', function(e){ var b = e.target.closest('[data-tprm]'); if (!b) return; cartOut(ALL[+b.dataset.tprm]); var u = app.querySelector('[data-undo]'); if (u) u.focus({preventScroll: true}); });
/* 관심 상품 한 줄. 하트로 빼고, + 로 쇼핑 리스트에 담는다 */
function favRow(d){
  var on = CART.indexOf(ckey(d)) >= 0, won = d.both ? d.jpc : d.jp, say = jpDeal(d) ? Math.round(d.pct) + '% 절약' : d.both ? resultLabel(d) : '';
  return '<div class="fv"><a href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + miniThumb(d) + '<span class="fv-b"><small>' + esc(d.ko) + '</small><b>' + titleHtml(d) + '</b><span class="fv-p"><small class="x-m">면세 후 </small><strong>' + (won ? fmt(won) + '원' : '일본가 확인 중') + '</strong>' + (say ? '<i>' + say + '</i>' : '') + '</span></span></a>' +
    '<div class="fv-a">' + favTag(d) + (d.yen ? '<button type="button" class="rt-add' + (on ? ' on' : '') + '" data-cart="' + d.id + '" data-nm="' + esc(itemTitle(d)) + '" aria-label="' + esc(itemTitle(d)) + ' ' + myL() + (on ? '에서 빼기' : '에 담기') + '">' + (on ? '✓' : '+') + '</button>' : '') + '</div>' + favNote(d) + '</div>';
}
/* 맨 위 검은 칸: 예상 지출 · 아끼는 금액 · 입국 면세 한도. 계산은 쇼핑 리스트 창과 같은 값을 쓴다 */
function tripSumInner(){
  var s = cartSummary(), c = s.c; if (!s.its.length) return '';
  var tax = c.over && !c.noUsd ? c.self : 0, yen = s.its.reduce(function(a, d){ return a + d.yen; }, 0), no = s.its.length - s.nKr;
  var a = '<div><h2>예상 지출</h2><b>' + fmt(c.total + s.fee + tax) + '원</b><small><span class="ib x-p">일본 매장 결제액 ¥' + yen.toLocaleString('ja-JP') + '</span>' + (tax ? ' <span class="ib"><span class="x-p">· </span>예상 관세 ' + fmt(tax) + '원 포함</span>' : '') + (s.fee ? ' <span class="ib"><span class="x-p">· </span>카드 수수료 ' + fmt(s.fee) + '원 포함</span>' : '') + '</small></div>';
  var b = '<div' + (s.nKr && s.real >= 0 ? ' class="r"' : '') + '>' + (s.nKr ? '<h2>' + (s.real >= 0 ? '한국보다 아끼는 금액' : '한국보다 더 드는 금액') + '</h2><b>' + fmt(Math.abs(s.real)) + '원</b><small><span class="ib x-p">한국 판매가 합계 ' + fmt(s.kr) + '원</span>' + (no ? ' <span class="ib"><span class="x-p">· </span>한국가가 없는 ' + no + '개 제외</span>' : '') + '</small>' : '<h2>한국보다 아끼는 금액</h2><b class="q">비교할 한국가가 없어요</b>') + '</div>';
  var l = '<div class="ts-l"><h2 class="x-p">입국 면세 한도<em>' + (c.noUsd ? '환율 확인 불가' : '약 $' + Math.round(c.usd).toLocaleString('en-US') + ' / $800') + '</em></h2>' + (c.noUsd ? '<small>달러 환율을 불러오지 못해 관세 계산을 잠시 중단했어요.</small>' : '<span class="ts-b"><i style="width:' + Math.min(100, LIMIT ? c.total / LIMIT * 100 : 0) + '%"></i></span><small>' + (c.over ? '<span class="x-m">면세 </span>한도를 넘었어요. <span class="ib">넘은 금액에 세금이 붙어요.</span>' : '<span class="x-p">약 $' + Math.max(0, Math.round(800 - c.usd)) + ' 더 사도 세금이 없어요.</span><span class="x-m">면세 한도까지 약 $' + Math.max(0, Math.round(800 - c.usd)) + ' 남았어요</span>') + '</small>') + '</div>';
  return '<section class="ts" aria-label="쇼핑 리스트 요약">' + a + b + l + '</section>';
}
function realLink(s){
  if (!s.url || gone(s)) return '';
  return '<a class="reallink" href="' + esc(s.url) + '" target="_blank" rel="noopener"><span>실제 제품 사진 보기<small class="x-p">' + esc(s.urlShop || '일본 판매처') + ' 상품 페이지에서 색상·디테일을 확인하세요</small></span><span aria-hidden="true">↗</span></a>';
}
function simOf(s){ return ALL.filter(function(d){ return d.cat === s.cat && d.brand !== s.brand && jpDeal(d) && !oldKr(d) && !gone(d); }).sort(function(a, b){ return soRank(a, b) || b.pct - a.pct; }).reduce(function(o, d){ (o[0].length < 4 && !o[0].some(function(x){ return x.brand === d.brand; }) ? o[0] : o[1]).push(d); return o; }, [[], []]).reduce(function(a, x){ return a.concat(x); }, []).slice(0, 4); } /* 브랜드마다 하나씩 먼저, 모자라면 채운다 */
document.addEventListener('click', function(e){
  var t = e.target.closest('[data-jump]'); if (!t) return;
  e.preventDefault();
  var el = document.getElementById(t.dataset.jump); if (!el) return;
  var dt = el.tagName === 'DETAILS' ? el : el.closest('details');
  while (dt) { dt.open = true; dt = dt.parentElement && dt.parentElement.closest('details'); }
  requestAnimationFrame(function(){ el.scrollIntoView({behavior:'smooth', block:'start'}); });
});
var KRSZ = {XXS:'80', XS:'85', S:'90', M:'95', L:'100', XL:'105', XXL:'110', '2XL':'110', XXXL:'115', '3XL':'115'};
function sizeHelp(s){
  var z = (s.sz || []).map(function(x){ return String(x).trim().toUpperCase(); });
  if (!z.length) return '';
  var lt = z.filter(function(x){ return KRSZ[x]; });
  if (lt.length && lt.length === z.length && /재킷|코트|셔츠|티셔츠|스웨트|니트|의류/.test(s.cat)) return '<div class="szh"><b>한국 사이즈로 보면</b> (일반적인 환산, 브랜드마다 다름)<div class="zz">' + lt.map(function(x){ return '<i>' + x + ' ≈ ' + KRSZ[x] + '</i>'; }).join('') + '</div>일본 브랜드는 같은 표기라도 품이 작게 나오는 경우가 많아요. 실측표와 평소 입는 옷 길이를 비교해 보세요.</div>';
  var wn = z.filter(function(x){ return /^\d{2}$/.test(x) && +x >= 24 && +x <= 44; });
  if (wn.length && wn.length === z.length && /데님|팬츠/.test(s.cat)) return '<div class="szh"><b>허리 인치 → cm</b> (표기 기준, 실측과 다를 수 있음)<div class="zz">' + wn.map(function(x){ return '<i>' + x + '인치 ≈ ' + Math.round(+x * 2.54) + 'cm</i>'; }).join('') + '</div></div>';
  return '';
}
var NO_SZ_CATS = {'시계':1,'가방':1,'지갑':1,'안경':1,'주얼리':1,'액세서리':1,'모자':1};
function sizeGuideHtml(s){
  var cat = String(s.cat || '');
  if (NO_SZ_CATS[cat]) return '';
  var z = (s.sz || []).map(function(x){ return String(x).trim(); }).filter(Boolean);
  var hasMs = !!(s.ms && s.ms.length);
  var isShoe = cat === '신발' || z.some(function(x){ return /^\d+(?:\.\d+)?\s*cm$/i.test(x); });
  var isBottom = !isShoe && (cat === '팬츠' || cat === '데님' || z.some(function(x){ return /^W\d{2}/i.test(x); }) || (hasMs && s.ms.some(function(r){ return String(r[1] || '').indexOf('허리') >= 0; })));
  var tip = '';
  if (isShoe) {
    tip = '일본 사이즈(cm) = 한국 사이즈(mm) ÷ 10이에요. 브랜드마다 다르니 신어 보고 사세요.';
  } else if (z.length && z.some(function(x){ return /^W\d{2}/i.test(x); })) {
    tip = '허리 인치(W) 표기예요. 생지(논워시)는 세탁하면 줄어들 수 있으니 판매처 설명을 확인하세요.';
  } else if (z.length && z.every(function(x){ return /^[0-6]$/.test(x); })) {
    tip = '일본 브랜드 자체 사이즈예요. 한국 S/M/L과 1:1로 맞지 않으니 실측표(cm)를 확인하세요.';
  } else if (z.length && z.every(function(x){ return /^(XXS|XS|S|M|L|XL|XXL|2XL|3XL|XXXL)$/i.test(x); })) {
    tip = '일본 브랜드는 같은 표기라도 작게 나오는 경우가 많아요. 실측으로 비교하세요.';
  }
  var cmnHtml = '';
  if (!isShoe) {
    var parts = isBottom ? '허리, 총길이, 밑위, 허벅지' : '어깨 너비, 가슴 단면(겨드랑이 아래 가로), 총장, 소매 길이';
    cmnHtml = hasMs
      ? '<p class="szg-cmn"><button type="button" class="szg-msbtn" data-openms="1">위의 「실측 사이즈 보기 (cm)」</button>를 집에 있는 잘 맞는 옷과 비교하세요: ' + parts + '</p>'
      : '<p class="szg-cmn">집에 있는 잘 맞는 옷을 재서 비교하세요: ' + parts + '</p>';
  }
  var linkHtml = (!hasMs && s.url && !gone(s)) ? '<a class="szg-link" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">판매처 페이지에서 실측표 보기 ↗</a>' : '';
  return '<details class="szg"><summary>사이즈 고르는 법</summary><div class="szg-body">' + (sizeHelp(s) ? '<div class="x-m">' + sizeHelp(s) + '</div>' : '') +
    (tip ? '<p class="szg-tip' + (sizeHelp(s) ? ' x-p' : '') + '">' + esc(tip) + '</p>' : '') +
    cmnHtml +
    linkHtml +
    '<ul class="szg-jp">' +
      '<li><strong lang="ja">試着してもいいですか?</strong> (시챠쿠 시테모 이이데스카?) — 입어 봐도 되나요?</li>' +
      '<li><strong lang="ja">サイズ違いはありますか?</strong> (사이즈 치가이와 아리마스카?) — 다른 사이즈 있나요?</li>' +
    '</ul>' +
  '</div></details>';
}
/* 사이즈 재고. '색상 / 사이즈'가 여러 색이면 색상별로 한 줄씩 묶는다 */
function stockChips(L){
  function chip(t, ok){ return '<i class="' + (ok ? 'st-ok' : 'st-out') + '" title="' + (ok ? '온라인 재고 있음' : '온라인 품절') + '">' + esc(t) + '</i>'; }
  var g = [], by = {}, sz = {}, two = L.every(function(x){
    var p = String(x.s).split(' / ');
    if (p.length !== 2) return false;
    if (!by['$' + p[0]]) { by['$' + p[0]] = []; sz['$' + p[0]] = []; g.push(p[0]); }
    sz['$' + p[0]].push(esc(p[1]));
    by['$' + p[0]].push(chip(p[1], x.ok));
    return true;
  });
  if (!two || g.length < 2) return '<div class="szc">' + L.map(function(x){ return chip(x.s, x.ok); }).join('') + '</div>';
  var rows = g.map(function(c){ var out = by['$' + c].every(function(h){ return h.indexOf('st-out') > 0; });
    return '<div class="stg' + (out ? ' out' : '') + '"><small>' + esc(c) + (out ? ' · 전부 품절 (' + sz['$' + c].join(', ') + ')' : '') + '</small>' + (out ? '' : '<div class="szc">' + by['$' + c].join('') + '</div>') + '</div>'; });
  // 색이 많으면(타이온 등) 다섯 가지만 먼저 보이고 나머지는 접어 둔다
  var gone0 = g.filter(function(c, i){ return rows[i].indexOf('stg out') > 0; }); if (gone0.length) rows.push('<p class="stg-x x-m">' + (gone0.length === g.length ? '모든 색이 온라인 품절이에요' : '온라인 품절: ' + gone0.map(function(c, i){ return '<span class="ib">' + esc(c) + (i < gone0.length - 1 ? ',' : '') + '</span>'; }).join(' ')) + '</p>');
  if (g.length > 7) return rows.slice(0, 5).join('') + '<details class="stmore"><summary>색상 ' + (g.length - 5) + '개 더 보기</summary>' + rows.slice(5).join('') + '</details>';
  return rows.join('');
}
/* 한국 사이즈 환산: 컴퓨터는 사이즈 아래, 휴대폰은 「사이즈 고르는 법」 안 */
function szhP(s){ var h = sizeHelp(s); return h ? '<div class="x-p">' + h + '</div>' : ''; }
function specHtml(s){
  var hasStock = !gone(s) && Array.isArray(s.jpStock) && s.jpStock.length > 0;
  if (!s.mat && !s.sz && !s.ms && !hasStock) return '<div class="spec"><small>소재·사이즈 정보는 아직 확인 중이에요.</small></div>';
  var h = '<div class="spec">';
  if (s.mat) h += '<div class="sr"><span>소재</span><b>' + esc(s.mat).replace(/ (\d+(\.\d+)?%)/g, '\u00a0$1').replace(/ · /g, '\u00a0· ') + '</b></div>';
  if (hasStock) {
    var stDt = dt(s.jpStockAt || s.jpCheckedAt);
    h += '<div class="sr"><span>사이즈</span><div>' + stockChips(s.jpStock) + '<p class="sz-stock-note x-p"><span class="ib">일본 온라인 재고예요.' + (stDt ? ' (' + esc(stDt) + ' 확인)' : '') + '</span> <span class="ib">매장 재고는 따로 확인해 주세요.</span></p><p class="sz-stock-note x-m"><span class="ib">' + (stDt ? esc(stDt) + ' ' : '') + '온라인 재고예요.</span> <span class="ib">매장은 다를 수 있어요.</span></p></div></div>' + szhP(s);
  } else if (s.sz && s.sz.length) {
    h += '<div class="sr"><span>사이즈</span><div class="szc">' + s.sz.map(function(z){ return '<i>' + esc(z) + '</i>'; }).join('') + '</div></div>' + szhP(s);
  }
  if (s.ms && s.ms.length) {
    var cols = [], rows = s.ms.map(function(r){
      var m = {};
      r[1].split(' · ').forEach(function(c){ var x = c.match(/^(.*?)\s*([0-9][0-9.~\/]*~?)$/); if (x) { var k = x[1].trim(); m[k] = x[2]; if (cols.indexOf(k) < 0) cols.push(k); } });
      return [r[0], m];
    });
    h += '<details id="msDet"><summary>실측 사이즈 보기 (cm)</summary><div class="mt"><table><thead><tr><th>사이즈</th>' + cols.map(function(c){ return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function(r){ return '<tr><td>' + esc(r[0]) + '</td>' + cols.map(function(c){ return '<td>' + esc(r[1][c] || '-') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></details>';
  }
  h += '<small class="x-p">출처: ' + esc(String(s.spSrc || '판매처').replace(/\s*상품 설명$/, '')) + ' 상품 설명을 번역해 정리했어요. 실측은 판매처 기준이며 개체마다 1~2cm 차이가 날 수 있어요.</small></div>';
  return h;
}
var KRD = 0; try { KRD = +localStorage.getItem('jp_krd') || 0; } catch (e) {}
var CARDFEE = 0; try { CARDFEE = +localStorage.getItem('jp_card') || 0; } catch (e) {}
var TRIP = 0; try { TRIP = +localStorage.getItem('jp_trip') || 0; } catch (e) {}
function isMkt(d){ return /시세|희망가/.test(d.ks || ''); }
function krLabel(d){ if (KRD === -1 && d.km && d.km.p) return '한국가 (KREAM 최저가)'; if (KRD > 0) return '한국가 (할인 가정)'; return '한국가'; }
function krOf(d){ if (!d.kr) return 0; if (KRD === -1) return d.km && d.km.p ? d.km.p : d.kr; if (KRD === -2) return d.kr; if (!KRD) return d.krb || d.kr; return Math.round(d.kr * (1 - KRD / 100)); }
/* 한국 매장 가격은 색상 하나를 정해 확인한다. 색상마다 할인율이 다를 수 있어 어느 색상인지 적는다 */
function krColor(d){ var t = String((d && d.krTitle) || '').replace(/\s+-\s+[^|()]*\|.*$/, ''), m = t.match(/\(([^()]*)\)\s*$/); return m ? m[1] : ''; }
function krColorTxt(d){ var c = krColor(d); return c && d.krUrl && KRD !== -1 && !(KRD === 0 && (d.kmLow || d.odLow)) ? ' · ' + esc(c) + ' 색상 기준' : ''; }
/* 작은 설명을 「 · 」 단위로 묶어, 줄이 바뀔 때 다음 줄이 「·」로 시작하거나 괄호 안에서 끊기지 않게 한다 */
function dotSegs(h){ return h.split(/\s·\s/).map(function(x, i, a){ return '<span class="ib">' + x.replace(/(^|[\s(])([A-Z0-9]+(?:-[A-Z0-9]+)+)(?=[\s),]|$)/g, '$1<span class="nb">$2</span>') + (i < a.length - 1 ? '<i class="sd"> ·</i>' : '') + '</span>'; }).join(' '); } // 품번은 줄 끝에서 끊지 않는다
/* 휴대폰 가격 칸의 한국가 설명 한 줄(12/30). 할인·KREAM·품절처럼 가격의 뜻이 달라지는 말은 빼지 않는다. 자세한 출처는 「가격 계산과 출처」 안에 */
function krShort(d){
  var k = krSource(d), t = KRD === -1 ? (d.km && d.km.p ? 'KREAM 최저가' : 'KREAM 가격이 없어 정가') : KRD === -2 ? '정가' : KRD ? '정가에서 ' + KRD + '% 할인 가정' : d.kmLow ? 'KREAM 최저가' : d.odLow ? '일본 공식몰 직배송 · 배송비 포함' : d.slLow ? k.short + (priceCheckMeta(d).saleStale ? ' 지난 할인가' : ' 할인가') + (d.krSaleNote ? ' · ' + esc(d.krSaleNote) : '') : /KREAM|공식|판매가|정가/.test(k.short) ? k.basis : k.short + ' 판매가';
  return '<span class="ib">' + t + '</span>' + (!KRD && !d.kmLow && !d.odLow && !d.slLow && /일시품절/.test(d.ks || '') ? ' <span class="ib">· 일시품절</span>' : '') + (d.krSoldOut && KRD !== -1 && !(KRD === 0 && (d.kmLow || d.odLow)) ? ' <span class="ib">· 국내 품절</span>' : '');
}
function krSub(d){ return dotSegs(krSub0(d) + krColorTxt(d) + (d.krSoldOut && KRD !== -1 && !(KRD === 0 && (d.kmLow || d.odLow)) ? ' · 국내 품절' : '')); }
function krSub0(d){ if (KRD === -1) return d.km && d.km.p ? 'KREAM 최저 구매가 (' + dt(d.km.d) + ') · 정가 ' + fmt(d.kr) + '원' : 'KREAM 가격이 없어 정가로 계산 · ' + esc(d.ks); if (KRD === -2) return '정가 그대로 · ' + esc(d.ks); if (!KRD && d.kmLow) return 'KREAM 최저 구매가 (' + dt(d.km.d) + ') · 정가 ' + fmt(d.kr) + '원보다 쌈'; if (!KRD && d.odLow) return '일본 공식몰 한국 배송가 · 배송비 약 ' + fmt(d.od.s) + '원 포함 · <span class="nb">' + krShopName(d) + ' ' + fmt(d.krSale && d.krSale < d.kr ? d.krSale : d.kr) + '원보다 쌈</span>'; if (!KRD && d.slLow) return krShopName(d) + (priceCheckMeta(d).saleStale ? ' 할인가' : ' 할인 중') + (d.krSaleAt ? ' (' + dt(d.krSaleAt) + ' 확인)' : '') + ' · <span class="nb">정가 ' + fmt(d.kr) + '원</span>' + (d.krSaleNote ? ' · <span class="nb">' + esc(d.krSaleNote) + '</span>' : ''); return KRD ? '정가 ' + fmt(d.kr) + '원에서 ' + KRD + '% 할인 가정 · ' + esc(d.ks) : esc(d.ks) + (krSource(d).was ? ' · 지금 파는 가격과 다를 수 있어요' : ''); }
function odRow(s){
  var o = s.od; if (!o || !o.p) return '';
  return '<div class="kr2"><span class="k1">일본 공식몰 한국 배송<small>' + (o.so ? '지금은 품절이에요' : '관세·세금 포함 ' + fmt(o.p) + '원 + 배송비 약 ' + fmt(o.s) + '원부터') + '</small></span><span class="k2">' + (o.so ? '품절' : fmt(odPrice(s)) + '원') + '<small>' + dt(o.d) + ' 확인</small></span><a href="' + esc(o.u) + '" target="_blank" rel="noopener">보기 ↗</a></div>';
}
function kreamRow(s){
  if (s.km && s.km.p) { var lo = s.kr && s.km.p < s.kr; return '<div class="kr2"><span class="k1">KREAM 최저 구매가<small>' + esc(s.km.n) + (s.km.s ? ' · 스토어 할인가' : '') + '</small></span><span class="k2">' + fmt(s.km.p) + '원<small>' + (lo ? '정가보다 ' + fmt(s.kr - s.km.p) + '원 쌈 · ' : '') + dt(s.km.d) + ' 확인</small></span><a href="https://kream.co.kr/products/' + s.km.id + '" target="_blank" rel="noopener">보기 ↗</a></div>'; }
  if (s.km && s.km.id) return '<div class="kr2"><span class="k1">KREAM · 지금은 판매 입찰 없음<small>' + esc(s.km.n) + ' · ' + dt(s.km.d) + ' 확인</small></span><a href="https://kream.co.kr/products/' + s.km.id + '" target="_blank" rel="noopener">보기 ↗</a></div>';
  return '<div class="kr2"><span class="k1">KREAM<small>같은 상품을 찾지 못했어요</small></span><span class="k2 dn">직접 검색</span><a href="https://kream.co.kr/search?keyword=' + qOf(s) + '" target="_blank" rel="noopener">검색 ↗</a></div>';
}
/* 원본 jp·jpc와 순위는 환급 기준 그대로. 구매 안내에서만 단독 결제와 합산 면세를 구별한다. */
function needsBundle(d){ return !!(d && d.yen && d.yen < 5500); }
function singlePrice(d){ return needsBundle(d) ? d.yen * RATE / 100 : d.jp; }
function savingLabel(value){
  var n = Math.round(value);
  return n > 0 ? fmt(n) + '원 절약' : n < 0 ? '한국이 ' + fmt(-n) + '원 저렴' : '같은 가격';
}
function bundleInfo(d){
  var diff = d.both ? ' · <span class="nb">' + savingLabel(krOf(d) - d.jp) + '</span>' : '';
  return '<div class="bundle-info"><b>다른 상품과 함께 면세를 받으면</b><span><span class="nb">이 상품은 ' + fmt(d.jp) + '원</span>' + diff + '</span>' +
    '<small>같은 매장에서 같은 날 세금 제외 5,000엔 이상 구매할 때예요.</small></div>';
}
function qsumHtml(s, jpOnly){
  if (s.both) { var v = discVals(s); return '<a class="qsum' + (v.cheap ? '' : ' lose') + '" id="dQs" href="#dBn" data-jump="dBn"><span>한국 ' + fmt(v.k) + '원 → 일본 ' + fmt(v.jv) + '원</span><b>' + (v.cheap ? Math.round(v.pct) + '% 절약' : v.side === 'near' ? '가격이 비슷해요' : fmt(v.diff) + '원 차이') + '</b></a>'; }
  if (jpOnly && s.yen) return '<a class="qsum jo" id="dQs" href="#dBn" data-jump="dBn"><span>일본 ' + fmt(s.jp) + '원</span><b>국내 판매처 없음</b></a>';
  return '';
}
function discVals(s){
  var k = krOf(s), jv = singlePrice(s) + (s.duty || 0), sv = k - jv, side = priceSide(k, jv);
  return {k:k, jv:jv, sv:sv, pct:k ? sv / k * 100 : 0, cheap:side === 'jp', side:side, diff:Math.abs(Math.round(k) - Math.round(jv))};
}
function priceHint(s){
  var v = discVals(s);
  if (v.cheap) return '';
  if (v.side === 'near') return '<span class="x-p">차이가 5,000원 미만이거나 한국가의 3% 미만이에요. </span><span class="x-m">가격 차이가 작아요. </span>원하는 색상과 사이즈가 있는 곳을 골라보세요.';
  if (KRD) return '직접 선택한 한국가 기준이에요. 구매 전에 실제 판매가를 확인해 주세요.';
  if (s.odLow) return '국내 매장 가격이 아니라 해외 공식몰에서 한국으로 배송받는 가격이에요.';
  if (s.kmLow || /KREAM/.test(s.ks || '')) return krSource(s).was && !s.kmLow ? '발매가는 지금 살 수 있는 가격과 다를 수 있어요.' : 'KREAM 기준이에요. 사이즈별 가격과 수수료를 확인해 주세요.';
  if (!koreaPick(s)) return '품절 여부와 현재 가격을 확인한 뒤 비교해 주세요.';
  return (s.slLow ? '국내 할인가' : '국내 판매가') + ' 기준이에요. 할인과 환율에 따라 달라질 수 있어요.';
}
function bannerInner(s){
  var v = discVals(s);
  if (!v.cheap) {
    if (needsBundle(s)) return '<div class="dec-h">이 상품만 사면<br>' + (v.side === 'near' ? '가격이 비슷해요' + (v.diff ? '<small>' + savingLabel(v.sv) + '</small>' : '') : savingLabel(v.sv)) + '</div>';
    var title = v.side === 'near' ? '가격이 비슷해요' : KRD ? '선택한 가격 기준' : resultLabel(s);
    var value = v.diff ? fmt(v.diff) + '원' : '같은 가격';
    if (!KRD && koreaPick(s)) return '<div class="dec-h">한국에서 사면<br><em>' + value + '</em> 아껴요</div>';
    return '<div class="dec-h">' + title + '<br><em>' + value + '</em>' + (v.diff ? ' 차이' : '') + '</div>';
  }
  return '<div class="dec-h">' + (needsBundle(s) ? '이 상품만 사면' : '일본에서 사면') + '<br><em>' + fmt(v.sv) + '원</em> 아껴요' + (s.duty ? '<small>관세까지 넣은 금액이에요</small>' : '') + '</div><div class="dec-p">' + Math.round(v.pct) + '%<small>절약</small></div>';
}
function yen(v){ return '¥' + Math.round(v).toLocaleString('ja-JP'); }
function decBarsInner(s){
  var v = discVals(s), jv = v.jv, nb = needsBundle(s);
  var row = function(cls, l, sub, val){ return '<div class="dv ' + cls + '"><div><b>' + l + '</b><small>' + sub + '</small></div>' + val + '</div>'; };
  return row('', '<span id="dKl">' + krLabel(s) + '</span>', '<span id="dKrS" class="dsg x-p">' + krSub(s) + '</span><span class="x-m">' + krShort(s) + '</span>', '<strong id="dKr">' + fmt(v.k) + '원</strong>') +
    row('dv-y', jpOnSale(s) ? '일본 매장 세일가' : '일본 매장 결제액', '<span class="dsg">' + (s.js ? dotSegs(esc(s.js)) + ' ' : '') + '<span class="ib dv-w">' + fmt(s.yen * RATE / 100) + '원</span></span>', '<strong>' + yen(s.yen) + '</strong>') +
    row('dv-j', '일본가<span class="x-p"> · ' + (nb ? '세금 포함' : jpSubShort(s)) + '</span>', '<span class="x-p">' + (nb ? '이 상품만 사면 면세가 안 돼요' : s.duty ? '환급을 받고 예상 관세를 더한 금액이에요' : '환급을 받았을 때의 예상 금액이에요') + '</span><span class="x-m">' + (nb ? '세금 포함 ' + yen(s.yen) + ' · <span class="ib">이것만 사면 면세가 안 돼요</span>' : '<span class="ib">매장 결제 ' + yen(s.yen) + '</span> <span class="ib">→ ' + (s.duty ? '환급 후 + 관세' : '면세 환급 후') + '</span>') + '</span>', '<strong>' + fmt(jv) + '원</strong>') +
    (nb ? '<div class="dv-b">' + bundleInfo(s) + '</div>' : '');
}
/* 안내 상자: warn = 헛걸음·손해를 막는 주의(호박색), info = 참고(무채색). 버튼은 하나만 */
function alertSvg(){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.2M12 17v.1"/></svg>'; }
function infoSvg(){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.1"/></svg>'; }
function noteBox(kind, title, body, act){ return '<div class="nbx ' + kind + '" role="note">' + (kind === 'warn' ? alertSvg() : infoSvg()) + '<div><b>' + title + '</b><p>' + body + '</p>' + (act || '') + '</div></div>'; }
function chkSvg(){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>'; }
/* 보여 주는 한국가가 KREAM에서 온 값인지. 할인가로 계산 중이면 아니다 */
function fromKream(s){ return !!(s && s.kr && (s.kmLow || (!s.slLow && /KREAM/.test(s.ks || '')))); }
/* 오래된 가격 옆 단추: KREAM 가격이면 방문자가 바로 확인하게 KREAM으로, 아니면 제보로 */
function staleBtn(s){
  if (!fromKream(s)) return '<a class="pbadge" href="#/report" data-reportitem="' + s.id + '">바뀐 가격 알려 주기</a>';
  var id = s.km && s.km.id;
  return '<a class="pbadge" href="https://kream.co.kr/' + (id ? 'products/' + id : 'search?keyword=' + qOf(s)) + '" target="_blank" rel="noopener">' + (id ? 'KREAM에서 지금 가격 보기 ↗' : 'KREAM에서 찾아보기 ↗') + '</a>';
}
function decCard(s, pmTxt, pm){
  var v = discVals(s);
  return '<div class="dec' + (v.cheap ? '' : ' lose') + '" id="dDec"><div class="dec-top" id="dBn">' + bannerInner(s) + '</div><div class="dec-bars" id="dBars">' + decBarsInner(s) + '</div>' +
    '<div class="dec-chk' + (pm.stale ? ' stale' : '') + '">' + (pm.stale ? alertSvg() : chkSvg()) + '<span>' + pmTxt + '<span class="cs">&nbsp;· </span><i class="nw">환율 ' + esc(dt(FX.date)) + ' (100엔 ' + RATE.toLocaleString('ko-KR',{maximumFractionDigits:2}) + '원)</i></span>' + (pm.stale ? staleBtn(s) : '') + '</div><p class="price-hint" id="dPriceHint">' + priceHint(s) + '</p></div>';
}
function realInner(s){ var c1 = customs([{v: s.jp, cat: s.cat}]), r = krOf(s) - s.jp - c1.self; return '<span class="' + (r >= 0 ? 'red-dk' : '') + '" style="color:' + (r >= 0 ? 'var(--red-txt)' : 'var(--n-ink)') + '">' + (r >= 0 ? fmt(r) + '원' : fmt(-r) + '원 손해') + '</span>'; }
/* 화면에 보여 줄 품번. 'CC-상품-이름' 꼴은 품번을 몰라 상품 이름으로 만든 값(후기·관심 상품의 열쇠로만 쓴다)이라 비운다. build.py code_of 와 같은 규칙 */
function codeOf(d){ var c = String((d && d.code) || '').trim(); return /^CC-/.test(c) ? '' : c; }
function qOf(d){
  var br = String((d && d.brand) || '').trim();
  var cd = codeOf(d) || String((d && d.name) || '').trim();
  if (!cd) return encodeURIComponent(br);
  if (br && cd.toLowerCase().indexOf(br.toLowerCase()) === 0) return encodeURIComponent(cd);
  return encodeURIComponent((br ? br + ' ' : '') + cd);
}
function kCheck(s, jpOnly){
  var h = '<div class="kchk">';
  var baseLbl = krSource(s).keep;
  if (s.both) h += '<div class="kt">한국에서 더 싸게 산다면?</div><div class="kh">' + (s.kmLow ? '한국가는 정가보다 싼 KREAM 최저 구매가로 계산했어요. ' : s.odLow ? '한국가는 국내 매장보다 싼 일본 공식몰의 한국 배송가로 계산했어요. 배송비는 무게에 따라 더 나올 수 있어요. ' : s.slLow ? (priceCheckMeta(s).saleStale ? '한국가는 ' + dt(s.krSaleAt) + '에 마지막으로 본 ' + krShopName(s) + ' 할인가로 계산했어요. 지금은 할인이 끝났을 수 있어요. ' : '한국가는 지금 ' + krShopName(s) + ' 할인가로 계산했어요. 할인이 끝나면 값이 달라져요. ') : '한국가는 ' + krSource(s).basis + ' 기준이에요. ' + (krSource(s).was ? '발매가라서 지금 파는 가격과 다를 수 있어요. ' : '')) + '세일가나 다른 가격으로 바꿔 다시 계산해 볼 수 있어요.</div><div class="chips2" role="group" aria-label="한국 할인율 가정">' + (s.kmLow || s.odLow ? [0, -2, 10, 20, 30] : s.slLow ? [0, -2].concat(s.km && s.km.p ? [-1] : []) : [0, 10, 20, 30].concat(s.km && s.km.p ? [-1] : [])).map(function(v){ return '<button type="button" data-krd="' + v + '" data-sid="' + s.id + '" class="' + (KRD === v ? 'on' : '') + '" aria-pressed="' + (KRD === v) + '">' + (v === -1 ? 'KREAM 가격으로' : v === -2 ? (s.slLow ? '정가로' : baseLbl) : v ? v + '% 할인' : (s.kmLow ? '가장 싼 값 (KREAM)' : s.odLow ? '가장 싼 값 (공식몰 직배송)' : s.slLow ? (priceCheckMeta(s).saleStale ? '마지막으로 본 할인가' : '지금 할인가') : baseLbl)) + '</button>'; }).join('') + '</div>';
  else h += '<div class="kt">' + (jpOnly ? '국내 중고·병행수입 가격 찾아보기' : '한국 현재가 찾아보기') + '</div><div class="kh">' + (jpOnly ? '국내에 새 상품 판매처는 없지만, 리셀·중고 가격은 있을 수 있어요.' : '국내 판매가를 확인하는 동안 아래에서 직접 찾아볼 수 있어요.') + '</div>';
  h += '<div class="kp">' + odRow(s) + kreamRow(s) + '<div class="kr2"><span class="k1">네이버쇼핑 최저가<small>여러 판매처 가격을 한 번에 비교해요</small></span><span class="k2 dn">네이버에서 확인</span><a href="https://search.shopping.naver.com/search/all?query=' + qOf(s) + '" target="_blank" rel="noopener">비교 ↗</a></div><div class="kr2"><span class="k1">무신사<small>국내 정식 판매가·세일가</small></span><span class="k2 dn">무신사에서 확인</span><a href="https://www.musinsa.com/search/goods?keyword=' + qOf(s) + '" target="_blank" rel="noopener">검색 ↗</a></div></div></div>';
  return h;
}
function paintDisc(){
  var b = app.querySelector('[data-sid]'); if (!b) return; var s = ALL[+b.dataset.sid]; if (!s) return;
  var qs = document.getElementById('dQs'); if (qs) qs.outerHTML = qsumHtml(s, false);
  var bn = document.getElementById('dBn'); if (bn) bn.innerHTML = bannerInner(s);
  var dc = document.getElementById('dDec'); if (dc) dc.classList.toggle('lose', !discVals(s).cheap);
  var hint = document.getElementById('dPriceHint'); if (hint) hint.innerHTML = priceHint(s);
  var db = document.getElementById('dBars'); if (db) db.innerHTML = decBarsInner(s);
  var k = document.getElementById('dKr'); if (k) k.textContent = fmt(krOf(s)) + '원';
  var kl = document.getElementById('dKl'); if (kl) kl.textContent = krLabel(s);
  var ks = document.getElementById('dKrS'); if (ks) ks.innerHTML = krSub(s);
  var aa = document.getElementById('apAns'); if (aa) aa.innerHTML = apAns(s); var ap = document.getElementById('apPrice'); if (ap) ap.innerHTML = apPrice(s); var aw = document.getElementById('apWarn'); if (aw) aw.innerHTML = apWarn(s, priceCheckMeta(s), s.yen ? customs([{v: s.jp, cat: s.cat}]) : null);
  var detailRoot = app.querySelector('.dtop2');
  if (detailRoot) detailRoot.classList.toggle('ks', apSide(s) === 'kr' && !krOutNow(s));
  var r = document.getElementById('dReal'); if (r) r.innerHTML = realInner(s);
  app.querySelectorAll('[data-krd]').forEach(function(x){ var on = +x.dataset.krd === KRD; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
}
document.addEventListener('click', function(e){
  var t = e.target.closest('[data-krd]'); if (!t) return;
  KRD = +t.dataset.krd; try { localStorage.setItem('jp_krd', KRD); } catch (x) {}
  paintDisc(); drawCartBtn();
});
function notFoundPage(kind, info){
  var isItem = kind === 'item';
  var title = isItem ? '상품을 찾을 수 없어요' : '페이지를 찾을 수 없어요';
  var msg = isItem
    ? '요청하신 상품(#' + esc(info) + ')이 삭제되었거나 잘못된 주소예요. 검색이나 절약률 순위에서 다시 찾아 보세요.'
    : '요청하신 주소(' + esc(info) + ')가 존재하지 않아요. 홈이나 순위에서 다시 찾아 보세요.';
  app.innerHTML = '<div class="wrap"><div class="nf-wrap"><div class="nf-code">404</div><h1>' + title + '</h1><p>' + msg + '</p><div class="nf-acts"><a class="pri" href="#/">홈으로 가기</a><a href="#/ranking">순위</a><a href="#/stores">매장 지도</a><a href="#/report">없는 상품 제보</a></div></div></div>';
  window.scrollTo(0, 0);
}
function openFoldNames(){
  var out = [];
  app.querySelectorAll('details.dfold[data-fold]').forEach(function(d){ if (d.open) out.push(d.dataset.fold); });
  return out;
}
function rvFoldMeta(s){
  if (!RV.ready) return {n: 0, sub: '후기를 불러오는 중이에요…'};
  if (RV.offline) return {n: 0, sub: '후기 서버에 연결하지 못했어요'};
  var L = rvList(ckey(s)), n = L.length;
  if (!n) return {n: 0, sub: '아직 후기가 없어요'};
  var avg = L.reduce(function(a, r){ return a + (r.rating || 0); }, 0) / n;
  return {n: n, sub: '평점 ' + avg.toFixed(1) + ' · 실구매 후기 ' + n + '개'};
}
function syncRvFold(s){
  var m = rvFoldMeta(s);
  var cnt = document.getElementById('rvCntTag'); if (cnt) cnt.textContent = m.n ? String(m.n) : '';
  var sub = document.getElementById('rvSub'); if (sub) sub.textContent = m.sub;
}
function simMerged(s){
  var seen = {}, out = [];
  seen[s.id] = 1;
  var add = function(d){ if (d && !seen[d.id] && out.length < 8) { seen[d.id] = 1; out.push(d); } };
  simOf(s).forEach(add);
  ALL.filter(function(d){ return d.brand === s.brand && d.id !== s.id && d.yen; }).sort(function(a, b){ return oldKr(a) - oldKr(b) || (b.pct || 0) - (a.pct || 0); }).slice(0, 6).forEach(add);
  return out;
}
function simStripCard(d){
  var won = d.both ? d.jpc : d.jp;
  var tag = jpDeal(d) ? '<em>' + (needsBundle(d) ? '면세 시 ' : '') + Math.round(d.pct) + '% 절약</em>'
    : d.both ? '<em class="g">' + (priceSide(d.krb, d.jpc) === 'near' ? '가격이 비슷해요' : '한국이 저렴') + '</em>'
    : '<em class="g">' + (d.official === 'jp' ? '일본에서만' : '일본가 안내') + '</em>';
  return '<a class="rc" href="' + itemHref(d.id) + '" data-item="' + d.id + '"><span class="rc-p">' + miniThumb(d) + '</span><small>' + esc(d.ko) + '</small><b>' + esc(itemTitle(d)) + '</b>' + tag + (won ? '<span class="rc-pr">' + (innerWidth <= 760 ? '면세 후 ' : '일본가 ') + fmt(won) + '원</span>' : '') + '</a>';
}
/* ---- 휴대폰 상품 화면(12/30, 운영자가 고른 C안 「물어보고 답 듣기」). 컴퓨터 화면은 그대로다 ---- */
function apSide(s){ return s.both ? discVals(s).side : ''; }
/* 지금 보고 있는 한국 가격이 품절 전 판매가인지. KREAM 가격을 골라 볼 때는 아니다 */
function krOutNow(s){ return !!(s.both && s.krSoldOut && KRD !== -1 && !(KRD === 0 && (s.kmLow || s.odLow))); }
function apAns(s){
  var card = function(c, t, big, sub){ return '<div class="aa ' + c + '" role="status"><p>' + t + '</p>' + (big ? '<strong>' + big + '</strong>' : '') + (sub ? '<p>' + sub + '</p>' : '') + '</div>'; };
  if (!s.yen) return card('g', '일본 가격을 확인하고 있어요', '', '');
  if (!s.both) return '';
  var v = discVals(s), my = KRD ? '고른 한국 가격보다 ' : '';
  if (v.side === 'near') return card('w', my ? '고른 가격과 비슷해요' : '가격이 비슷해요', v.diff ? fmt(v.diff) + '원' : '같은 가격', v.diff ? '차이예요' : '');
  if (v.cheap && krOutNow(s)) return card('', '국내 품절 전 가격과 비교', fmt(v.sv) + '원 차이', '일본이 ' + Math.round(v.pct) + '% 저렴해요');
  if (v.cheap) return card('', my + '일본이 ' + Math.round(v.pct) + '% 저렴해요', fmt(v.sv) + '원 절약', '');
  if (krOutNow(s)) return card('g', '한국은 품절이에요', fmt(v.diff) + '원', '품절 전에는 한국이 더 쌌어요');
  return card('k', '한국이 더 저렴해요', fmt(v.diff) + '원 차이', '');
}
/* 답 바로 아래의 주의. 가격의 뜻이 달라지는 것만 적고, 여기 있는 말은 줄이거나 숨기지 않는다 */
function apWarn(s, pm, c1){
  var L = [], ask = s.code ? ' <a href="#jpAsk" data-jump="jpAsk">매장에 묻기 ›</a>' : '', v = s.both ? discVals(s) : null;
  if (gone(s)) L.push('일본 온라인 판매가 끝났을 수 있어요.' + ask);
  else if (soldOut(s)) L.push('온라인은 품절이에요. <span class="ib">매장에는 있을 수 있어요.</span>' + ask);
  if (krOutNow(s)) L.push('국내 품절로 지금은 이 가격에 살 수 없어요.');
  if (jpOnSale(s)) L.push('일본 매장이 세일 중이에요. ' + jpSaleTxt(s));
  if (needsBundle(s)) L.push('단품은 면세 대상이 아니에요. 같은 매장에서 세금 제외 5,000엔 이상 구매하면 이 상품은 <span class="nb">' + fmt(s.jp) + '원</span>이에요.');
  if (c1 && c1.noUsd) L.push('달러 환율을 불러오지 못해 <span class="ib">입국 관세를 계산하지 못했어요.</span>');
  else if (c1 && c1.over) L.push('면세 한도 800달러를 넘어요. <span class="ib">한국에 들어올 때 낼 예상 세금 ' + fmt(c1.self) + '원을 ' + (s.both ? '더했어요.' : '더 내요.') + '</span>');
  if (s.both && pm.stale) L.push((pm.saleStale ? '한국 할인가는 ' : '한국 가격은 ') + esc(dt(pm.date)) + '에 본 값이에요. <span class="ib">지금은 다를 수 있어요.</span>' + (fromKream(s) ? ' <a href="https://kream.co.kr/' + (s.km && s.km.id ? 'products/' + s.km.id : 'search?keyword=' + qOf(s)) + '" target="_blank" rel="noopener">KREAM 보기 ↗</a>' : ' <a href="#/report" data-reportitem="' + s.id + '">바뀐 가격 알리기 ›</a>'));
  if (!s.both && s.jp && s.km && s.km.p && s.km.p < s.jp) L.push('KREAM이 ' + fmt(s.jp - s.km.p) + '원 더 싸요. <span class="ib">(최저가 ' + fmt(s.km.p) + '원)</span>');
  if (v && v.side === 'kr' && !KRD && !koreaPick(s) && !pm.stale) L.push(priceHint(s));
  return L.length ? '<ul class="aw">' + L.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>' : '';
}
function apPrice(s){
  var v = s.both ? discVals(s) : null, row = function(n, sub, val, win){ return '<div class="ar"><span>' + n + '</span><b' + (win ? ' class="w"' : '') + '>' + val + '</b><small>' + sub + '</small></div>'; };
  var korea = row('한국', s.kr ? krShort(s).replace('· 국내 품절', '(품절 전 가격)') : '', s.kr ? fmt(krOf(s)) + '원' : s.official === 'jp' ? '일본 전용' : '확인 중', v && v.side === 'kr' && !krOutNow(s));
  var japan = (s.yen ? row('일본', '<span class="ib">' + (jpOnSale(s) ? '세일가 ' : '매장 ') + yen(s.yen) + '</span> <span class="ib">→ ' + (needsBundle(s) ? '세금 포함' : s.duty ? (v ? '입국 세금 포함' : '입국 세금 별도') : '면세 후') + '</span>', fmt(v ? v.jv : singlePrice(s)) + '원', !v || v.side === 'jp') : '');
  return v && v.side === 'kr' && !krOutNow(s) ? korea + japan : japan + korea;
}
function apTop(s){
  return '<div class="abar"><button type="button" class="ab-b" data-back="1" aria-label="뒤로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><a class="ab-l" href="/" aria-label="키라키라 홈"><img src="/img/brand/emblem.svg?v=1" width="36" height="36" alt=""></a><span class="ab-s"></span>' +
    '<button type="button" class="ab-f' + (isFav(s) ? ' on' : '') + '" data-fav="' + esc(ckey(s)) + '" aria-pressed="' + isFav(s) + '" aria-label="관심 상품 저장">' + HEART + '</button><button type="button" class="ab-b" data-shareitem="' + s.id + '" aria-label="공유하기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.500 12 3.500l4 4M6 11H5v9h14v-9h-1"/></svg></button></div>' +
    '<a class="an-b" href="' + brandHref(s.brand) + '" data-brandgo="' + esc(s.brand) + '">' + esc(s.ko) + '</a><div class="an" role="heading" aria-level="1">' + titleHtml(s) + '</div>';
}
/* 사이즈 줄 오른쪽의 짧은 답: 온라인에 남은 사이즈 */
function apSize(s){
  var st = !gone(s) && Array.isArray(s.jpStock) ? s.jpStock : [], z = [], front = false;
  if (st.length) {
    // 색이 여러 개면 색을 섞어 사이즈만 적지 않는다. 'W30 / L32'처럼 앞이 사이즈면 앞을 적는다
    var by = {}, g = [], two = st.every(function(x){ var p = String(x.s).split(' / '); if (p.length !== 2) return false; if (!('$' + p[0] in by)) { by['$' + p[0]] = false; g.push(p[0]); } if (x.ok) by['$' + p[0]] = true; return true; });
    front = two && g.every(function(c){ return /^(W?\d+|X{0,3}S|M|X{0,4}L)$/i.test(c.trim()); });
    if (two && !front && g.length > 1) {
      var on = g.filter(function(c){ return by['$' + c]; }).length, w = g.every(function(c){ return /wash/i.test(c); }) ? '종' : '색';
      return !on ? '온라인 품절' : g.length + w + (on < g.length ? ' 중 ' + on + w : ' 모두') + ' 있음';
    }
    st.forEach(function(x){ var q = String(x.s).split(' / '), t = (front ? q[0] : q.pop()).trim(); if (x.ok && z.indexOf(t) < 0) z.push(t); });
    if (!z.length) return '온라인 품절';
  }
  else z = (s.sz || []).map(String);
  var n = 4, t = z.slice(0, n).join(', ');
  if (front) while (n > 1 && t.length > 14) t = z.slice(0, --n).join(', ');
  return !z.length || t.length > 14 ? '' : esc(t) + (z.length > n ? ' …' : st.length ? ' 있음' : '');
}
document.addEventListener('click', function(e){
  var q = e.target.closest('[data-aq]'), x = e.target.closest('[data-phx]');
  if (q) { var on = q.parentNode.classList.toggle('on'); q.setAttribute('aria-expanded', on); if (q.dataset.aq === 'fav') S.fvOpen = on; if (q.dataset.aq === 'spec') S.aqOpen = on ? S.detailId : null; }
  if (x) { var a = x.closest('.dl-a'), b = a.classList.toggle('big'); x.setAttribute('aria-label', b ? '사진 작게 보기' : '사진 크게 보기'); }
});
function detail(id){
  var s = ALL[id];
  if (!s) { setSeo('상품을 찾을 수 없어요'); return notFoundPage('item', id); }
  var sameItem = S.detailId === id && !!app.querySelector('details.dfold[data-fold]');
  var keepOpen = sameItem ? openFoldNames() : [];
  if (S.restoreFolds && (S.restoreFolds.k === '/p/' + id + '/' || S.restoreFolds.k === '#/item/' + id)) {
    var rsF = S.restoreFolds;
    S.restoreFolds.f.forEach(function(nm){ if (keepOpen.indexOf(nm) < 0) keepOpen.push(nm); });
    S.restoreFolds = null;
  }
  S.detailId = id;
  sawItem(s);
  var o = offInfo(s.official), jpOnly = s.official === 'jp' && !s.kr;
  var won = s.yen ? s.yen * RATE / 100 : null;
  var nSt = storesOf('@' + s.id).length;
  var c1 = s.yen ? customs([{v: s.jp, cat: s.cat}]) : null;
  var inC = CART.indexOf(ckey(s)) >= 0;
  var pm = priceCheckMeta(s);
  var oneDate = pm.date || pm.jpDate;
  var pmTxt = pm.stale && s.kr
    ? oldTxt(pm, s) + '<br><span class="nb">일본가 ' + esc(dt(pm.jpDate)) + ' 확인</span>'
    : pm.split
    ? '<span class="nb">한국가 ' + esc(dt(pm.date)) + '</span> · <span class="nb">일본가 ' + esc(dt(pm.jpDate)) + ' 확인</span>'
    : (oneDate ? '<span class="nb">가격 확인일 ' + esc(dt(oneDate)) + '</span>' + (s.jpFrom && (s.krFrom || !s.kr) && daysAgo(oneDate) <= 3 ? ' <span class="ib">(매일 확인)</span>' : '') : '가격 확인일 미기록');

  /* 왼쪽(PC) / 맨 위(모바일): 사진·이름 */
  var dlA = '<div class="panel dl-a"><div class="dimg" data-rk="' + esc(ckey(s)) + '" data-cat="' + esc(s.it || '') + '" style="background:' + tileColor(s.brand) + ';color:' + tileFg(s.brand) + '">' + brandMark(s.brand, Math.round(tileSize(s.brand) * 1.5)) + '<span class="bk">' + esc(s.ko) + '</span><span class="ci">' + iconSvg(s.cat, 26) + '</span></div><button type="button" class="ph-x x-m" data-phx aria-label="사진 크게 보기"></button><div class="ap-p x-m" id="apPrice">' + apPrice(s) + '</div><p class="nph">' + (s.rkt ? NPH_R : NPH) + '</p>' +
    '<div class="ap-result x-m"><div id="apAns">' + apAns(s) + '</div><div id="apWarn">' + apWarn(s, pm, c1) + '</div></div>' +
    (s.code ? '<div class="item-ask x-m" style="grid-column:1/-1">' + (codeOf(s) ? '<span>품번 ' + esc(codeOf(s).toUpperCase()) + '</span>' : '') + '<a href="#jpAsk" data-jump="jpAsk">일본어로 재고 묻기</a></div>' : '') +
    '<div class="dbrand"><a class="dsrc" target="_blank" rel="noopener" hidden></a><a class="meta dbrand-link" href="' + brandHref(s.brand) + '" data-brandgo="' + esc(s.brand) + '">' + esc(s.brandLine) + '</a></div>' +
    '<h1 class="dname">' + titleHtml(s) + '</h1>' + (itemOrig(s) ? '<div class="meta" style="margin-bottom:2px">' + esc(itemOrig(s)) + '</div>' : '') + '<div class="meta dcode"><span>' + (codeOf(s) ? '품번 ' + esc(codeOf(s).toUpperCase()) + ' · ' : '') + esc(s.cat) + '</span>' + offBadges(s.official) + '</div><div class="dact"><button type="button" class="favbtn' + (isFav(s) ? ' on' : '') + '" data-fav="' + esc(ckey(s)) + '" aria-pressed="' + isFav(s) + '">' + HEART + '<span>' + (isFav(s) ? ' 관심 상품에 저장됨' : ' 관심 상품 저장') + '</span></button><button type="button" class="sharebtn" data-shareitem="' + s.id + '"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg><span>공유하기</span></button></div>' + (isFav(s) ? favNote(s) : '') + '</div>';

  /* 왼쪽 아래(PC) / 주의 안내 아래(모바일): 소재·사이즈 */
  var dlB = '<div class="panel dl-b' + (S.aqOpen === s.id ? ' on' : '') + '" id="dSpec"><h2>소재·사이즈</h2><button type="button" class="aq x-m" data-aq="spec" aria-expanded="' + (S.aqOpen === s.id) + '"><b>사이즈·소재</b><em>' + apSize(s) + '</em></button>' + specHtml(s) + sizeGuideHtml(s) + realLink(s) + '</div>';

  /* 오른쪽 위(PC) / 사진 아래(모바일): 가격 칸 + 접으면 안 되는 주의 안내 + $800 초과 관세 + PC 쇼핑 리스트 담기 단추 */
  var dp = '<div class="panel dpanel">';
  if (s.both) {
    dp += decCard(s, pmTxt, pm);
  } else if (jpOnly) {
    dp += '<div class="banner" id="dBn" style="background:var(--blue)"><b>국내에는 공식 판매처가 없어요</b><span style="color:var(--n-ink)">일본에서만</span></div>';
  } else if (s.yen) {
    dp += '<div class="banner" id="dBn" style="background:#3A3A3C"><b>일본가만 먼저 안내해요</b><span style="color:var(--n-2)">한국가 확인 중</span></div>';
  } else {
    dp += '<div class="banner" style="background:#3A3A3C"><b>일본가를 확인하는 중이에요</b></div>';
  }
  if (!s.both) {
    dp += '<div class="cmp' + (s.kr ? '' : ' jp1') + '"><div class="box"><div class="klb" id="dKl">' + (s.kr ? krLabel(s) : '한국가') + '</div><div class="vl" id="dKr" style="color:' + (s.kr ? 'var(--ink)' : (jpOnly ? 'var(--n-ink)' : '#636366')) + '">' + (s.kr ? fmt(krOf(s)) + '원' : (jpOnly ? '판매처 없음' : '미등록')) + '</div><div class="src" id="dKrS">' + (s.kr ? krSub(s) : esc(jpOnly ? '국내 공식 매장·편집샵에서 새 상품을 팔지 않아요' : '국내 정가·판매가 확인 전이에요 · 아래에서 현재가를 찾거나 제보할 수 있어요')) + '</div></div>';
    dp += '<div class="box"><div class="klb">일본가 · ' + (needsBundle(s) ? '세금 포함' : '면세 환급 후') + '</div><div class="vl" style="color:' + (s.yen ? 'var(--ink)' : '#636366') + '">' + (s.yen ? fmt(singlePrice(s)) + '원' : '확인 중') + '</div><div class="src">' + (s.yen ? needsBundle(s) ? '매장 결제 ' + yen(s.yen) + '<br>' + esc(s.js) : dotSegs('매장 결제 ' + yen(s.yen) + ' (' + fmt(s.yen * RATE / 100) + '원) · 환급 후 ' + yen(s.yen / 1.1)) + '<br>' + esc(s.js) : '일본가를 확인하고 있어요') + '</div></div></div>';
    dp += '<div class="pchk' + (pm.stale ? ' stale' : '') + '"><span>' + pmTxt + ' <span class="ib">· 환율 기준 ' + esc(dt(FX.date)) + '</span></span>' + (pm.stale ? staleBtn(s) : '') + '</div>';
  }
  var askBtn = s.code ? '<a class="nbx-go" href="#jpAsk" data-jump="jpAsk">재고 문의 일본어 문구 보기</a>' : '';
  if (gone(s)) dp += noteBox('warn', '일본 온라인 판매 페이지가 없어졌어요', '판매가 끝났을 수 있으니 매장에 먼저 물어보세요. 위 가격은 페이지가 있을 때 확인한 값이에요. (' + esc(s.jpGoneAt ? dt(s.jpGoneAt) : '최근') + ' 확인)', askBtn);
  else if (soldOut(s)) dp += noteBox('warn', '온라인 품절이어도 매장에는 있을 수 있어요', esc(onlineName(s)) + ' ' + esc(soDate(s) || '최근') + ' 확인 기준 품절이에요. <span class="ib">방문 전에 매장에 재고를 물어보세요.</span>', askBtn);
  if (jpOnSale(s)) dp += '<div class="x-p">' + noteBox('info', '일본 매장이 세일 중이에요', jpSaleTxt(s)) + '</div>'; /* 휴대폰은 apWarn 에 나온다 */
  if (!s.both && needsBundle(s)) dp += noteBox('warn', '이 상품만 사면 면세가 안 돼요', '같은 매장에서 같은 날 세금 제외 5,000엔 이상 구매하면 이 상품은 환급 후 ' + fmt(s.jp) + '원이에요.');
  if (!s.both && s.jp && s.km && s.km.p && s.km.p < s.jp) dp += noteBox('warn', 'KREAM이 일본가보다 ' + fmt(s.jp - s.km.p) + '원 더 저렴해요', 'KREAM 최저가 ' + fmt(s.km.p) + '원 · 이 상품은 한국에서 KREAM으로 사는 편이 싸요.');
  if (s.note) dp += noteBox('info', '가격 안내', esc(s.note));
  if (s.rare) dp += noteBox('info', '한정판', esc(s.rare));
  if (c1 && c1.noUsd) {
    dp += '<div class="cus"><div class="ct"><span class="tag">달러 환율 확인 불가</span><b>달러 환율을 불러오지 못해 입국 관세($800 한도) 계산을 잠시 중단했어요</b></div><p class="ch">잠시 후 새로고침하거나 관세청 예상세액 조회에서 확인해 주세요.</p><button type="button" class="addc' + (inC ? ' on' : '') + '" data-cart="' + s.id + '">' + (inC ? '✓ 내 여행에 담김 (빼기)' : '+ 내 여행에 담기') + '</button></div>';
  } else if (c1 && c1.over) {
    dp += '<div class="cus over"><div class="ct"><span class="tag">면세 한도 초과</span><b>이 상품 하나만으로 <span class="nb">입국 면세 한도($800)를 넘어요</span></b></div>' +
      '<div class="row"><span>예상 세금 (자진신고 30% 감면)</span><span>' + fmt(c1.self) + '원</span></div>' +
      '<div class="row"><span>신고 안 하다 적발되면</span><span>' + fmt(c1.caught) + '원</span></div>' +
      (s.both ? '<div class="row tot"><span>관세 포함 가격 차이</span><span id="dReal">' + realInner(s) + '</span></div>' : '') +
      '<button type="button" class="addc' + (inC ? ' on' : '') + '" data-cart="' + s.id + '">' + (inC ? '✓ 내 여행에 담김 (빼기)' : '+ 내 여행에 담기') + '</button></div>';
  } else if (s.yen) {
    dp += '<div class="dpanel-cart"><button type="button" class="addc' + (inC ? ' on' : '') + '" data-cart="' + s.id + '">' + (inC ? '✓ 내 여행에 담김 (빼기)' : '+ 내 여행에 담기') + '</button></div>';
  }
  dp += '</div>';

  /* 접힌 네 줄 (처음엔 모두 닫힘, 중첩 <details> 없음) */
  var calcIn = '';
  if (s.yen) {
    calcIn += '<div class="dfold-sec"><h3>일본 결제액과 환급액' + (needsBundle(s) ? ' (합산 면세 시)' : '') + '</h3><div class="calc"><div class="row"><span>① 매장에서 결제 (' + (jpOnSale(s) ? '세일가, ' : '') + '세금 포함 ¥' + s.yen.toLocaleString('ja-JP') + ')</span><span>' + fmt(won) + '원</span></div><div class="row"><span>② 출국 때 세관 확인 후 돌려받는 소비세' + (needsBundle(s) ? ' (합산 5,000엔↑ 조건)' : '') + '</span><span style="color:var(--n-ink);font-weight:600">−' + fmt(won - s.jp) + '원</span></div><div class="row tot"><span>일본가 (면세 환급 후)</span><span>' + fmt(s.jp) + '원</span></div><div class="row fee"><span>일반 신용카드로 내면 해외 결제 수수료 약 1.35%가 더 붙어요. 트래블카드는 0%예요.</span><span>+' + fmt(won * 0.0135) + '원</span></div><div class="row fee" style="border-top:0;margin-top:0;padding-top:0"><span>환율 100엔 = ' + RATE.toLocaleString('ko-KR',{maximumFractionDigits:2}) + '원 (' + dt(FX.date) + ')</span><span></span></div></div><p class="note">' + pmTxt + '</p></div>';
    if (c1 && !c1.over && !c1.noUsd) {
      calcIn += '<div class="dfold-sec"><h3>입국 관세</h3><p><b>이 상품만 사면 입국 관세가 없어요.</b> 다른 상품과 합쳐 입국 면세 한도인 800달러(약 ' + fmt(LIMIT) + '원)를 넘으면 세금이 붙어요.</p></div>';
    }
    if (c1 && c1.over) calcIn += '<div class="dfold-sec x-m"><h3>입국 관세</h3><div class="calc"><div class="row"><span>자진신고하면 (30% 감면)</span><span>' + fmt(c1.self) + '원</span></div><div class="row"><span>신고하지 않다 적발되면</span><span>' + fmt(c1.caught) + '원</span></div></div></div>';
  } else {
    calcIn += '<div class="dfold-sec"><h3>환율과 확인일</h3><p>' + pmTxt + ' · 환율 100엔 = ' + RATE.toLocaleString('ko-KR',{maximumFractionDigits:2}) + '원 (' + dt(FX.date) + ')</p></div>';
  }
  calcIn += '<div class="dfold-sec x-m"><h3>출처</h3><ul class="psrc">' + (s.kr ? '<li><b>한국가</b><span class="dsg">' + krSub(s) + '</span></li>' : '') + (s.js ? '<li><b>일본가</b>' + esc(s.js) + ' ' + yen(s.yen || 0) + '</li>' : '') + (s.mat || s.sz || s.ms ? '<li><b>소재·사이즈</b>' + esc(String(s.spSrc || '판매처').replace(/\s*상품 설명$/, '')) + ' 상품 설명을 번역했어요. 실측은 1~2cm 다를 수 있어요.</li>' : '') + '</ul></div>';
  calcIn += '<div class="dfold-sec"><h3>일본 면세 조건과 환급 순서</h3><ol class="tax-steps"><li><b>매장 결제</b> · 세금이 포함된 금액을 내요.</li><li><b>출국할 때</b> · 구입 후 90일 안에 상품을 직접 가지고 나가면서 세관 확인을 받아요.</li><li><b>소비세 환급</b> · 매장에 따라 환급 수수료를 뗄 수 있어요.</li></ol><p class="note">같은 매장에서 하루 5,000엔 이상(세금 제외), 2026년 11월 1일부터 적용되는 방식이에요. <a href="/#/guide">면세 안내 보기</a></p></div>';
  var hi = histInner(s);
  if (hi) calcIn += '<div class="dfold-sec"><h3>가격 변화 기록</h3>' + hi + '</div>';
  calcIn += '<div class="dfold-sec"><a class="rp-link" href="/#/report" data-reportitem="' + s.id + '">가격·정보가 달라졌나요? 수정 제보하기 →</a></div>';
  var calcSub = s.yen ? '결제 ' + fmt(won) + '원 − 환급 ' + fmt(won - s.jp) + '원 · 환율 ' + dt(FX.date) : '환율 ' + dt(FX.date) + ' · 면세 조건 · 수정 제보';

  var mk = '@' + s.id, sh0 = shopOf(s), psN = shopStores(s).length;
  S.mapKeys = [mk]; if (S.mapB !== mk) { S.mapB = mk; S.mapI = 0; }
  var buyLead = (psN || (sh0 && sh0.online)) ? '<p class="lead">일본 가격은 ' + esc(shopName(s)) + ' 기준이에요. 매장 가격은 다를 수 있어요.</p>' : '';
  var guide = nSt ? '<div class="stock-guide"><strong>가기 전에 매장에 물어보세요</strong>이 브랜드를 파는 곳이지만, 이 상품은 없을 수도 있어요. 원하는 색상과 사이즈가 있는지 먼저 확인해 보세요.' + (s.code ? '<a href="#jpAsk" data-jump="jpAsk">일본어로 재고 묻기 ↓</a>' : '') + '</div>' : '';
  var storeTitle = nSt ? (s.code ? '일본 매장 ' + nSt + '곳과 재고 문의' : '일본 매장 ' + nSt + '곳과 지도') : (s.code ? '매장 재고 문의 일본어' : '일본 매장 안내');
  var storeSub = nSt ? (s.code ? '매장 위치·지도 · 일본어 재고 문의 문구' : '매장 위치·지도 · 영업시간 · 주소 복사') : (s.code ? '매장에서 보여 주기 · 전화로 묻기' : '일본 매장 정보를 정리하고 있어요');
  var storeIn = guide + buyLead + '<div id="mapsec">' + mapSection([mk]) + '</div>' + jpAskHtml(s);

  var kSide = apSide(s) === 'kr' && !krOutNow(s), rm = rvFoldMeta(s);
  var folds = '<div class="panel dpanel-f" id="dFolds"><div class="dfolds">' +
    '<details class="fold dfold" data-fold="calc"><summary><span><b><span class="x-p">가격 계산과 확인일</span><span class="x-m">가격 계산·확인일</span></b><small>' + calcSub + '</small></span></summary><div class="dfold-in">' + calcIn + '</div></details>' +
    '<details class="fold dfold" data-fold="kr"><summary><span><b><span class="x-p">한국 가격 더 찾아보기</span><span class="x-m">' + (kSide ? '한국 구매처' : '한국 판매처·가격 비교') + '</span></b><small>KREAM · 네이버쇼핑 · 무신사' + (s.both ? ' · 할인 가정' : '') + '</small></span>' + (kSide && s.kr ? '<em class="x-m">' + krShopShort(s) + '</em>' : '') + '</summary><div class="dfold-in">' + (s.krUrl && s.kr ? '<a class="ak x-m" href="' + esc(s.krUrl) + '" target="_blank" rel="noopener"><b>' + krShopName(s) + '에서 보기</b><span aria-hidden="true">↗</span></a>' : '') + kCheck(s, jpOnly) + '</div></details>' +
    '<details class="fold dfold" id="buy" data-fold="store"><summary><span><b><span class="x-p">' + storeTitle + '</span><span class="x-m">' + (nSt ? '일본 매장·지도' : s.code ? '일본 매장 재고 문의' : '일본 매장 안내') + '</span></b><small>' + storeSub + '</small></span>' + (nSt ? '<em class="x-m">매장 ' + nSt + '곳</em>' : '') + '</summary><div class="dfold-in">' + storeIn + '</div></details>' +
    '<details class="fold dfold rvw" id="reviews" data-fold="review" data-rv="' + esc(ckey(s)) + '"><summary><span><b>구매 후기<span class="dfold-cnt" id="rvCntTag">' + (rm.n ? rm.n : '') + '</span></b><small id="rvSub">' + esc(rm.sub) + '</small></span></summary><div class="dfold-in"><div id="rvBody">' + reviewsHtml(s) + '</div></div></details>' +
  '</div></div>';

  var h = '<div class="wrap"><button type="button" class="back" data-back="1">← 뒤로</button><div class="dtop dtop2' + (kSide ? ' ks' : '') + '"><div class="ap x-m">' + apTop(s) + '</div><div class="dcol dcol-l">' + dlA + dlB + '</div><div class="dcol dcol-r">' + dp + folds + '</div></div>';
  if (kSide && simOf(s).length) h += '<a class="x-m sim-link" href="#sim" data-jump="sim">비슷한 상품 보기 ↓</a>';
  var inC2 = CART.indexOf(ckey(s)) >= 0;
  var storeAction = nSt ? '<a href="#buy" data-jump="buy"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>매장 찾기</a>' :
    (s.code ? '<a href="#jpAsk" data-jump="jpAsk">재고 문의</a>' : '');
  h += '<div class="dcta" role="group" aria-label="상품 바로가기">' +
    '<button type="button" class="save-item' + (isFav(s) ? ' on' : '') + '" data-fav="' + esc(ckey(s)) + '" aria-label="관심 상품 저장" aria-pressed="' + isFav(s) + '">' + HEART + '</button>' +
    storeAction + (s.yen ? '<button type="button" class="dcta-cart' + (inC2 ? ' on' : '') + '" aria-pressed="' + inC2 + '" data-cart="' + s.id + '">' + (inC2 ? '✓ 내 여행에 담김' : '+ 내 여행에 담기') + '</button>' : '') + '</div>';
  if (s.rkt) h += rktSection(s);
  h += '<section class="blk lnw" id="local" data-nw="' + esc(ckey(s)) + '" hidden><div class="sh"><span class="no">LOCAL NOTES · 현지 소식</span><h2>현지 소식</h2></div><p class="lead"><span class="ib">매장에서 본 가격과 재고를 나눠요.</span> <span class="ib">궁금한 점도 물어보세요.</span></p><div id="nwBody"></div></section>';
  var mergedSim = simMerged(s);
  if (mergedSim.length) h += '<section class="blk rcs dsim" id="sim"><div class="rcs-h"><h2>비슷한 상품</h2></div><div class="rcs-l">' + mergedSim.map(simStripCard).join('') + '</div></section>';
  h += '</div>';
  app.innerHTML = h;
  if (keepOpen.length) {
    keepOpen.forEach(function(nm){
      var d = app.querySelector('details.dfold[data-fold="' + nm + '"]');
      if (d) d.open = true;
    });
  }
  nwInit();
  if (!sameItem) window.scrollTo({top: rsF && rsF.y ? rsF.y : 0, behavior: 'instant'});
}
var MAP_OK = !/claude|anthropic/i.test(location.hostname);
function goSearch(q){ q = String(q || '').trim(); if (!q) { var el = document.getElementById('q'); if (el) el.focus(); return; } S.q = q; goHash('#/search/' + encodeURIComponent(q)); }
function mapUrl(st){ return 'https://maps.google.com/maps?q=' + encodeURIComponent(st.name.replace(/\s*\(.*?\)\s*/g,' ').trim() + ' ' + st.address) + '&hl=ko&z=16&output=embed'; }
/* 경로 안내(내 위치에서 매장까지)와 지도 보기(매장 위치)는 다른 주소를 쓴다 */
function rUrl(st){ return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent((SJ.routeTo || {})[st.name] || (stOrg(st).replace(/\S*[가-힣]\S*/g, '') + ' ' + st.address).replace(/\s+/g, ' ').trim()); } /* 한글이 섞인 이름은 구글이 목적지를 못 찾기도 한다 */
function stKo(st){ return (SJ.nameKo || {})[st.name] || ''; }
function stOrg(st){ return String(st.name).replace(/\s*\([^)]*\)\s*$/, ''); }
/* 휴대폰: 한글 이름을 크게, 간판에 적힌 이름을 작게 */
function stNm(st){ var k = stKo(st), o = stOrg(st); return k && k !== o ? '<b>' + esc(k) + '</b><small class="on" lang="ja">' + esc(o) + '</small>' : '<b>' + esc(o) + '</b>'; }
function stBtns(st){ var n = esc(stKo(st) || stOrg(st)); return '<div class="gbt x-m"><a class="go" href="' + rUrl(st) + '" target="_blank" rel="noopener" aria-label="' + n + ' 길 찾기, 구글 지도 열기">길찾기 ↗</a><a href="' + gUrl(st) + '" target="_blank" rel="noopener" aria-label="' + n + ' 지도 보기, 구글 지도 열기">지도 보기</a><button type="button" data-copyname="' + esc(stOrg(st)) + '" aria-label="' + n + ' 매장명 복사">매장명 복사</button><button type="button" data-copyaddr="' + esc(st.address) + '" aria-label="' + n + ' 주소 복사">주소 복사</button></div>'; }
function gUrl(st){ return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(st.name.replace(/\s*\(.*?\)\s*/g,' ') + ' ' + st.address); }
function copyAddr(txt, label){
  label = label || '주소';
  if (!txt) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(function(){ toast(label + ' 복사 완료'); }, function(){ window.prompt('직접 복사해 주세요.', txt); });
  } else {
    var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
    try { if (document.execCommand('copy')) toast(label + ' 복사 완료'); else window.prompt('직접 복사해 주세요.', txt); } catch (e) { window.prompt('직접 복사해 주세요.', txt); }
    ta.remove();
  }
}
function storesOf(k){
  if (String(k).charAt(0) === '#') {
    var bkey = String(k).slice(1), psList = [], seen0 = {};
    ALL.forEach(function(d){
      if (d.brand !== bkey) return;
      storesOf('@' + d.id).forEach(function(x){
        if (!x.ps) return;
        var ak = x.address || x.name;
        if (!seen0[ak]) { seen0[ak] = 1; psList.push(x); }
      });
    });
    var brList = storesOf(bkey).filter(function(x){
      var ak = x.address || x.name;
      if (seen0[ak]) return false;
      seen0[ak] = 1;
      return true;
    });
    return psList.concat(brList);
  }
  if (String(k).charAt(0) === '@') {
    var d = ALL[+String(k).slice(1)]; if (!d) return [];
    var a = shopStores(d), seen = {};
    a.forEach(function(x){ seen[x.address] = 1; });
    return a.concat(storesOf(d.brand).filter(function(x){ return !seen[x.address]; }));
  }
  var key = (SJ.alias && SJ.alias[k]) || k; return (SJ.stores[key] || []).map(function(x){ return Object.assign({brand:k}, x); });
}
/* 일본 가격을 확인한 곳(urlShop)의 실제 매장. data/stores.json의 shops 참고 */
function shopOf(d){ return d && d.urlShop && SJ.shops ? SJ.shops[d.urlShop] || null : null; }
function shopName(d){
  var sh = shopOf(d); if (!sh) return '';
  if (sh.label) return sh.label;
  if (sh.ref && SJ.groups && SJ.groups[sh.ref]) return SJ.groups[sh.ref].ko.replace(/\s*\(.*?\)\s*/g, '');
  return d.urlShop;
}
function shopStores(d){
  var sh = shopOf(d); if (!sh || sh.online) return [];
  var list = [];
  if (sh.ref) list = (SJ.stores[sh.ref] || []).map(function(x){ return Object.assign({brand: sh.ref.charAt(0) === '_' ? sh.ref : d.brand}, x); });
  else if (sh.match) {
    list = storesOf(d.brand).filter(function(x){ return x.name.indexOf(sh.match) >= 0; });
    if (!list.length) {
      var got = {};
      Object.keys(SJ.stores).forEach(function(k){ (SJ.stores[k] || []).forEach(function(x){ if ((sh.names || []).indexOf(x.name) >= 0 && !got[x.name]) { got[x.name] = 1; list.push(Object.assign({brand: d.brand}, x)); } }); });
    }
  }
  return list.map(function(x){ return Object.assign({}, x, {ps: true}); });
}
var ALL_ST = null;
function allStores(){
  if (ALL_ST) return ALL_ST;
  var out = [], byAddr = {};
  Object.keys(SJ.stores || {}).forEach(function(k){
    var g = SJ.groups && SJ.groups[k];
    var isGroup = String(k).charAt(0) === '_';
    var ko = g ? g.ko : (k === '_DIVERSE' ? 'DIVERSE CITY (편집샵)' : ((B[k] && B[k].ko) || k));
    var dispBrand = g ? g.disp : (k === '_DIVERSE' ? '편집샵 (11개 브랜드 취급)' : (ko + ' · ' + k));
    var bAlias = (!isGroup && B[k] && B[k].alias) ? B[k].alias : '';
    (SJ.stores[k] || []).forEach(function(x){
      var addrKey = x.address || (x.city + '|' + x.name);
      var ex = byAddr[addrKey];
      var extraHay = norm(k + ' ' + ko + ' ' + bAlias + ' ' + (g && g.disp ? g.disp : '') + ' ' + x.city + ' ' + x.name + ' ' + x.area + ' ' + x.address + ' ' + String(x.zone || '').replace(/^.*:/, ''));
      if (!ex) {
        ex = Object.assign({}, x, {
          brand: k, ko: ko, dispBrand: dispBrand,
          brands: [], keys: [k], _bseen: {}, _hayParts: [extraHay]
        });
        byAddr[addrKey] = ex;
        out.push(ex);
      } else {
        ex._hayParts.push(extraHay); ex.keys.push(k);
      }
      if (!isGroup && !ex._bseen[k]) {
        ex._bseen[k] = 1;
        ex.brands.push({key: k, ko: ko});
      }
    });
  });
  out.forEach(function(st){
    st.hay = st._hayParts.join(' ');
    if (st.brands.length >= 3) st.cardBrand = st.brands[0].ko + ' · ' + st.brands[1].ko + ' 외 ' + (st.brands.length - 2);
    else if (st.brands.length === 2) st.cardBrand = st.brands[0].ko + ' · ' + st.brands[1].ko;
    else if (st.brands.length === 1) st.cardBrand = st.brands[0].ko;
    else st.cardBrand = st.ko;
    delete st._bseen;
    delete st._hayParts;
  });
  ALL_ST = out;
  return out;
}
/* 매장을 누르면 지도 아래에 나오는 상품 목록.
   own = 그 매장이 운영하는 온라인몰에서 가격을 확인한 상품, 나머지는 취급 브랜드의 등록 상품.
   매장별 실제 재고는 알 수 없으므로 온라인 재고와 섞어 말하지 않는다. */
function storeItems(st){
  if (!st) return [];
  var out = [];
  ALL.forEach(function(d){
    var sh = shopOf(d), own = !!(sh && !sh.online && ((sh.ref && st.keys.indexOf(sh.ref) >= 0) || (sh.match && st.name.indexOf(sh.match) >= 0)));
    var bk = (SJ.alias && SJ.alias[d.brand]) || d.brand;
    if (own || st.keys.indexOf(d.brand) >= 0 || st.keys.indexOf(bk) >= 0) out.push({d: d, own: own});
  });
  return out.sort(function(a, b){ return soRank(a.d, b.d) || (b.own ? 1 : 0) - (a.own ? 1 : 0) || (b.d.both ? 1 : 0) - (a.d.both ? 1 : 0) || (b.d.pct || -999) - (a.d.pct || -999); });
}
function siPrice(d){
  if (d.both) return '<span class="si-p">' + (innerWidth <= 760 ? '면세 후 ' : '일본 ') + fmt(d.jpc) + '원 ' + (needsBundle(d) ? '(합산 면세 시) ' : '') + (jpDeal(d) ? '<b>' + Math.round(d.pct) + '% 절약</b>' : '<i>' + resultLabel(d) + '</i>') + '</span>';
  if (d.jp) return '<span class="si-p">' + (innerWidth <= 760 ? '면세 후 ' : '일본 ') + fmt(d.jp) + '원 <i>' + (d.official === 'jp' ? '일본에서만' : '한국가 확인 중') + '</i></span>';
  return '<span class="si-p"><i>일본가 확인 중</i></span>';
}
function siStock(d){
  var date = gone(d) ? d.jpGoneAt : (d.jpStockAt || (soldOut(d) && d.jpCheckedAt));
  var when = date ? ' · ' + esc(dt(date)) + ' 확인' : '';
  if (soldOut(d)) return '<span class="si-st"><em class="w">' + (gone(d) ? '온라인 판매 페이지 없음' : '온라인 품절') + when + '</em></span>';
  var L = (d.jpStock || []).filter(function(x){ return x && x.s; });
  if (!L.length) return '<span class="si-st"><em>온라인 재고 정보가 없어요</em></span>';
  var ok = L.filter(function(x){ return x.ok; }).length;
  if (L.length > 6 || L.some(function(x){ return String(x.s).length > 6; })) return '<span class="si-st"><em>온라인 재고' + when + '</em> ' + (L.length === 1 ? (ok ? '있음' : '없음') : L.length + '개 옵션 중 ' + ok + '개 있음') + '</span>';
  return '<span class="si-st"><em>온라인 재고' + when + '</em>' + L.map(function(x){ return '<i class="' + (x.ok ? 'ok' : 'out') + '">' + esc(x.s) + (x.ok ? '' : '<u> 품절</u>') + '</i>'; }).join('') + '</span>';
}
function storeItemsHtml(st){
  if (!st) return '';
  if (S.stKey !== st.address) { S.stKey = st.address; S.stF = '전체'; S.stN = 8; S.stAsk = null; }
  var all = storeItems(st); if (!all.length) return '';
  var bs = [], cs = [];
  all.forEach(function(x){ if (bs.indexOf(x.d.brand) < 0) bs.push(x.d.brand); if (cs.indexOf(x.d.cat) < 0) cs.push(x.d.cat); });
  var byB = bs.length > 1, keyOf = function(x){ return byB ? x.d.brand : x.d.cat; }, opts = byB ? bs : cs;
  var cnt = {}; all.forEach(function(x){ var k = keyOf(x); cnt[k] = (cnt[k] || 0) + 1; });
  if (S.stF !== '전체' && !cnt[S.stF]) S.stF = '전체';
  opts.sort(function(a, b){ return cnt[b] - cnt[a]; });
  var L = S.stF === '전체' ? all : all.filter(function(x){ return keyOf(x) === S.stF; });
  var nOwn = all.filter(function(x){ return x.own; }).length;

  var nm = st.name.replace(/\s*\(.*?\)\s*/g, ' ').trim();
  var h = '<section class="si" id="stItems"><h2>' + esc(nm) + ' · 관련 상품 <span>' + all.length + '개</span></h2>';
  h += '<p class="si-lead"><strong>아래 재고는 일본 온라인몰 기준이에요.</strong> 매장에 있는지는 확인하지 못했어요. ' + (nOwn ? (nOwn === all.length ? '모두' : '이 중 ' + nOwn + '개는') + ' 이 매장의 온라인몰에서 가격을 확인했어요. ' : '') + '「재고 묻기」를 누르면 매장에 물어볼 때 쓸 일본어가 나와요.</p>';
  if (opts.length > 1 && (byB || all.length > 8)) h += '<div class="chips si-chips" role="group" aria-label="' + (byB ? '브랜드' : '종류') + ' 선택">' + ['전체'].concat(opts).map(function(k){ return '<button type="button" class="chip' + (S.stF === k ? ' on' : '') + '" data-sif="' + esc(k) + '" aria-pressed="' + (S.stF === k) + '">' + esc(k === '전체' ? k : (byB ? ((B[k] && B[k].ko) || k) : k)) + ' ' + (k === '전체' ? all.length : cnt[k]) + '</button>'; }).join('') + '</div>';
  h += '<ul class="si-list">' + L.slice(0, S.stN).map(function(x){
    var d = x.d, open = S.stAsk === d.id;
    return '<li class="si-it' + (open ? ' open' : '') + '"><div class="si-row"><a class="si-a" href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + miniThumb(d) + '<span class="si-tx"><small>' + esc((byB ? d.ko + ' · ' : '') + d.cat) + '</small><strong>' + esc(itemTitle(d)) + '</strong>' + siPrice(d) + siStock(d) + '</span></a>' +
      (d.code ? '<button type="button" class="si-ask" data-siask="' + d.id + '" aria-expanded="' + open + '">' + (open ? '닫기' : '재고 묻기') + '</button>' : '') + '</div>' + (open ? jpAskHtml(d) : '') + '</li>';
  }).join('') + '</ul>';
  if (L.length > S.stN) h += '<button type="button" class="morebtn si-more" data-simore="1">' + (L.length - S.stN) + '개 더 보기</button>';

  return h + '</section>';
}
function drawStoreItems(){
  var w = document.getElementById('stItemsWrap'); if (!w) return;
  var list = filteredStores(); w.innerHTML = storeItemsHtml(list[S.stI] || list[0] || null);
}
function stGoLabel(cur){ var n = storeItems(cur).length; return n ? '관련 상품 ' + n + '개 보기 ↓' : ''; }
function filteredStores(){
  var w = (S.stQ || '').trim().split(/\s+/).filter(Boolean).map(norm);
  return allStores().filter(function(x){
    if (w.length) return w.every(function(t){ return x.hay.indexOf(t) !== -1; }); /* 검색은 일본 전체에서 찾는다 */
    return stIn(x, stAt());
  });
}
/* 매장 지도의 단계: #/stores 일본 전체 → #/stores/tokyo 도시 → #/stores/tokyo/0 동네 */
function stAt(h){
  var m = String(h || (pathItemId() == null ? location.hash : '')).match(/^#\/stores\/([a-z]+)(?:\/(\d+))?$/), c = m && SM && SM.cities[m[1]] ? m[1] : '';
  return {c: c, z: c && m[2] != null && SM.cities[c].zones[+m[2]] ? +m[2] : -1};
}
function stIn(x, at){ return !at.c || (at.z < 0 ? String(x.zone).indexOf(at.c + ':') === 0 : x.zone === at.c + ':' + SM.cities[at.c].zones[at.z].n); }
function stCount(c, z){ return allStores().filter(function(x){ return stIn(x, {c: c, z: z == null ? -1 : z}); }).length; }
/* 그 도시·동네 매장의 브랜드 로고. 비율이 제각각이라 넓이가 비슷해 보이게 크기를 맞춘다. 로고가 없는 곳은 이름으로 쓴다 */
function stBrands(c, z){
  var keys = [], names = [];
  allStores().forEach(function(x){
    if (!stIn(x, {c: c, z: z == null ? -1 : z})) return;
    if (x.brands.length) x.brands.forEach(function(b){ if (keys.indexOf(b.key) < 0) keys.push(b.key); });
    else { var n = x.ko.replace(/\s*\(.*?\)/g, ''); if (names.indexOf(n) < 0) names.push(n); }
  });
  var lg = keys.filter(logoOf), tx = keys.filter(function(k){ return !logoOf(k); }).map(function(k){ return B[k].ko; }).concat(names);
  var show = lg.slice(0, (window.innerWidth || 1024) <= 760 ? 3 : 4), left = lg.length + tx.length - show.length;
  if (!show.length) return '<small>' + esc(tx.slice(0, 3).join(', ')) + (tx.length > 3 ? ' 외 ' + (tx.length - 3) : '') + '</small>';
  return '<span class="jm-lg">' + show.map(function(k){ var q = LOGO_R[brandSlug(k)] || 4, h = Math.min(24, Math.max(9, Math.sqrt(1050 / q))); return '<img src="' + logoOf(k) + '" alt="' + esc(B[k].ko) + '" width="' + Math.round(h * q) + '" height="' + Math.round(h) + '" loading="lazy">'; }).join('') + (left > 0 ? '<small>외 ' + left + '개</small>' : '') + '</span>';
}
function jmPin(href, label, n, x, y, left, on){
  return '<a class="jm-p' + (n >= 20 ? ' lg' : n >= 10 ? ' md' : '') + (left ? ' l' : '') + (on ? ' on' : '') + '" href="' + href + '" style="left:' + x + '%;top:' + y + '%" aria-label="' + esc(label) + ' 매장 ' + n + '곳"' + (on ? ' aria-current="true"' : '') + '><i>' + n + '</i><span>' + esc(label).replace('·', '·<br>') + '</span></a>';
}
function jmRow(href, name, sub, inner, n){
  return '<a class="jm-row" href="' + href + '"><span><strong>' + esc(name) + (sub ? ' <em>' + esc(sub) + '</em>' : '') + '</strong>' + inner + '</span><b>' + n + '곳</b></a>';
}
function jmLand(cls){ return '<svg class="' + cls + '" viewBox="' + SM.view.join(' ') + '" aria-hidden="true"><path class="jm-land" d="' + SM.land + '"/></svg>'; }
/* 휴대폰에서 「지도 펼치기」를 누르면 도시·동네를 옮겨 다녀도 접기 전까지 펼쳐 둔다 */
function jmOpen(){ return '<div class="jm' + (S.stMap ? ' show-map' : '') + '">'; }
function jmCredit(t){ return '<p class="jm-cr">' + t + '</p>'; }
function jmJapan(){
  var ks = Object.keys(SM.cities).sort(function(a, b){ return stCount(b) - stCount(a); });
  return '<div class="jm-l"><div class="jm-map">' + jmLand('jm-svg') + '<div class="jm-ps">' + ks.map(function(k){ var c = SM.cities[k]; return jmPin('#/stores/' + k, c.ko, stCount(k), c.x, c.y, c.left); }).join('') + '</div></div>' + jmCredit('지도 자료 <span lang="ja">' + esc(SM.credit) + '</span>') + '</div>';
}
/* 지도의 단계: 일본 → 도시 → 동네(골목 지도와 매장 번호) → 매장. 자리는 모두 도시 지도를 100으로 본 % 이고, v 는 지금 보이는 범위다 */
var JM_FULL = {x: 0, y: 0, w: 100}, JM_KM = {tokyo: 13, osaka: 8.6, kyoto: 5.5, fukuoka: 5.5, nagoya: 11}; /* 너비(km)는 scripts/make_city_maps.py 의 at 과 같게 */
function jmZ(k, sel){ return sel >= 0 ? SM.cities[k].zones[sel] : null; }
function jmPt(x){ return x && SM.pts ? SM.pts[x.address] : null; }
function jmView(k, sel, p){
  var z = jmZ(k, sel), m = z && z.m; if (!m) return JM_FULL;
  if (!p) return {x: m[0], y: m[1], w: m[2]};
  var w = Math.max(m[2] / 3, Math.min(m[2] / 2, 60 / JM_KM[k])), f = function(n, o){ return Math.max(o, Math.min(o + m[2] - w, n - w / 2)); };
  return {x: f(p[0], m[0]), y: f(p[1], m[1]), w: w};
}
function jmAt(n, o, w){ return Math.round((n - o) / w * 1e4) / 100; }
function jmCity(k){
  var c = SM.cities[k], u = '#/stores/' + k + '/';
  var far = c.zones.map(function(z, i){ return z.out ? '<a href="' + u + i + '">' + ({n: '↑', s: '↓', w: '←'})[z.out] + ' ' + esc(z.n) + ' <b>' + stCount(k, i) + '</b></a>' : ''; }).join('');
  return '<div class="jm-l"><div class="jm-map"><img class="jm-svg jm-ci" src="' + absAsset(c.img) + '" alt="" width="600" height="600"><div class="jm-ps">' +
    c.tags.map(function(t){ return '<span class="jm-rn' + (t.dot ? ' dot' : '') + '" data-x="' + t.x + '" data-y="' + t.y + '" style="left:' + t.x + '%;top:' + t.y + '%" aria-hidden="true">' + esc(t.n) + '</span>'; }).join('') +
    c.zones.map(function(z, i){ return z.out ? '' : jmPin(u + i, z.n, stCount(k, i), z.x, z.y, z.left).replace('<a ', '<a data-x="' + z.x + '" data-y="' + z.y + '" '); }).join('') + '</div>' +
    '<a class="jm-up" href="#/stores">← 일본 전체</a>' + (far ? '<div class="jm-far' + (c.tags.some(function(t){ return t.x < 50 && t.y > 82; }) ? ' up-r' : '') + '">' + far + '</div>' : '') + '</div>' + jmCredit('동네 위치는 대략적이에요. <a href="https://www.openstreetmap.org/copyright" class="nb" target="_blank" rel="noopener">© OpenStreetMap contributors</a>') + '</div>';
}
/* 동네 지도: 번호는 옆(휴대폰은 아래) 매장 목록의 번호와 같다. 누르면 그 매장으로 더 다가가고 목록 맨 위에 그 매장이 열린다 */
function jmZone(k, sel, list){
  var z = jmZ(k, sel); if (!z || !z.m) return jmCity(k);
  return '<div class="jm-l"><div class="jm-map jm-zm" data-k="' + k + '" data-z="' + sel + '"><img class="jm-svg jm-zi" src="' + absAsset(z.img) + '" alt="" width="600" height="600"><div class="jm-ps">' +
    (z.st || []).map(function(t){ return '<span class="jm-rn dot" data-x="' + t.x + '" data-y="' + t.y + '" style="left:' + jmAt(t.x, z.m[0], z.m[2]) + '%;top:' + jmAt(t.y, z.m[1], z.m[2]) + '%" aria-hidden="true">' + esc(t.n) + '</span>'; }).join('') +
    list.map(function(x, i){
      var p = jmPt(x), n = stKo(x) || stOrg(x), on = i === S.stI; if (!p) return '';
      return '<button type="button" class="jm-p jm-sp' + (on ? ' on' : '') + '" data-stpin="' + i + '" data-x="' + p[0] + '" data-y="' + p[1] + '" style="left:' + jmAt(p[0], z.m[0], z.m[2]) + '%;top:' + jmAt(p[1], z.m[1], z.m[2]) + '%" aria-pressed="' + on + '" aria-label="' + (i + 1) + '번 ' + esc(n) + '"><i>' + (i + 1) + '</i><span>' + esc(n) + '</span></button>';
    }).join('') + '</div>' + jmUp(k, sel) + '</div>' +
    jmCredit('매장 위치는 주소로 찾은 대략적인 자리예요. <span class="ib">위치 <span lang="ja">国土地理院</span></span> · <a href="https://www.openstreetmap.org/copyright" class="nb" target="_blank" rel="noopener">© OpenStreetMap contributors</a>') + '</div>';
}
function jmUp(k, sel){ return S.stZ ? '<button type="button" class="jm-up" data-stout="1">← 동네 전체</button>' : '<a class="jm-up" href="#/stores/' + k + '">← ' + esc(SM.cities[k].ko) + ' 전체</a>'; }
/* 1단계: 일본 전체 */
function stJapan(){
  var ks = Object.keys(SM.cities).sort(function(a, b){ return stCount(b) - stCount(a); });
  return jmOpen() + jmJapan() + '<div class="jm-side"><h2 tabindex="-1">어느 도시에 가세요?</h2>' + ks.map(function(k){ var c = SM.cities[k]; return jmRow('#/stores/' + k, c.ko, c.sub, stBrands(k), stCount(k)); }).join('') + '</div></div>';
}
/* 2단계: 동네 지도 */
function stCity(k){
  var c = SM.cities[k], u = '#/stores/' + k + '/';
  return jmOpen() + jmCity(k) + '<div class="jm-side"><h2 tabindex="-1">' + esc(c.ko) + ' 매장 ' + stCount(k) + '곳</h2>' + c.zones.map(function(z, i){ return jmRow(u + i, z.n, '', stBrands(k, i), stCount(k, i)); }).join('') + '</div></div>';
}
/* 저장한 매장: 이 기기에만 둔다(jp_store, 매장 주소 목록). 서버로 보내지 않는다 */
var STSV = []; try { STSV = JSON.parse(localStorage.getItem('jp_store') || '[]'); if (!Array.isArray(STSV)) STSV = []; } catch (e) { STSV = []; }
/* 주소를 번지까지 채운 매장(1/1). 예전 주소로 저장해 둔 사람의 목록이 끊기지 않게 바꿔 읽는다 */
var ST_MOVED = {"東京都渋谷区神宮前 PORTER表参道": "東京都渋谷区神宮前5-6-8", "東京都渋谷区恵比寿 ウエアハウス 恵比寿店": "東京都渋谷区恵比寿西1-29-8 恵比寿ウエスト1F", "東京都渋谷区恵比寿 スキマ恵比寿": "東京都渋谷区恵比寿2-17 長谷川ビル1F", "東京都台東区元浅草 スキマ合羽橋": "東京都台東区元浅草4-2-10 高橋ビル1F", "大阪府大阪市北区豊崎 スキマ大阪": "大阪府大阪市北区豊崎3-8-17", "福岡県福岡市中央区 赤坂けやき通り": "福岡県福岡市中央区赤坂3-8-26 1F", "福岡県福岡市博多区店屋町": "福岡県福岡市博多区店屋町2-28"};
STSV = STSV.map(function(k){ return ST_MOVED[k] || k; });
function stKeyOf(x){ return x.address || x.city + '|' + x.name; }
function stSaved(x){ return STSV.indexOf(stKeyOf(x)) >= 0; }
function stSave(k){
  var i = STSV.indexOf(k), on = i < 0; if (on) STSV.push(k); else STSV.splice(i, 1);
  var ok = true; try { localStorage.setItem('jp_store', JSON.stringify(STSV)); } catch (e) { ok = false; }
  toast(on ? (ok ? (innerWidth <= 760 ? '「매장」에 저장했어요' : '내 여행에 저장했어요') : '이 브라우저에서는 저장할 수 없어요. 화면을 닫으면 지워져요.') : innerWidth <= 760 ? '저장한 매장에서 뺐어요' : '내 여행에서 뺐어요', on && !ok);
  return on;
}
/* 도시·동네 순서로 늘어놓는다 */
function stSavedList(){
  var C = Object.keys(SM.cities).sort(function(a, b){ return stCount(b) - stCount(a); }), at = function(x){ var z = String(x.zone || ''), c = z.split(':')[0], i = C.indexOf(c); return i < 0 ? 1e4 : i * 100 + SM.cities[c].zones.map(function(q){ return q.n; }).indexOf(z.slice(c.length + 1)); };
  return allStores().filter(stSaved).sort(function(a, b){ return at(a) - at(b); });
}
function tripStores(){
  var L = stSavedList(); if (!L.length) return '';
  return '<div class="tp-h"><h2>저장한 매장 <em>' + L.length + '</em></h2><a class="tp-lk" href="#/stores">지도 보기</a></div><ul>' + L.map(function(x){
    var c = String(x.zone || '').split(':')[0], z = String(x.zone || '').slice(c.length + 1), k = esc(stKeyOf(x));
    return '<li><button type="button" class="ss-b" data-stgo="' + k + '"><b class="x-p">' + esc(x.name) + '</b><span class="x-m stn">' + stNm(x) + '</span><span>' + [x.city, z].filter(Boolean).map(function(t){ return '<span class="ib">' + esc(t) + '</span>'; }).join(' · ') + '</span><span>' + stHours(x) + '</span></button>' + stBtns(x) + '<div class="ss-a"><a class="x-p" href="' + gUrl(x) + '" target="_blank" rel="noopener" aria-label="' + esc(x.name) + ' 구글 지도에서 길찾기">구글 지도 ↗</a><button type="button" data-stdel="' + k + '" aria-label="' + esc(x.name) + ' 저장 빼기">빼기</button></div></li>';
  }).join('') + '</ul>';
}
function stSvT(on){ return on ? '✓ 저장됨' : innerWidth <= 760 ? '+ 저장' : '+ 내 여행에 저장'; }
function stHours(x){ return x.hours === '매장 확인' ? '영업시간은 매장에 확인' : x.hours === '방문 전 확인' ? '영업시간은 방문 전에 확인' : telKeep(x.hours); }
var ST_GO = false; /* 내 여행에서 매장을 눌러 왔을 때 그 줄을 화면에 보이게 한다 */
function stOpen(k){
  var x = allStores().filter(function(q){ return stKeyOf(q) === k; })[0]; if (!x) return;
  var c = String(x.zone || '').split(':')[0], z = SM.cities[c] ? SM.cities[c].zones.map(function(q){ return q.n; }).indexOf(String(x.zone).slice(c.length + 1)) : -1, h = z < 0 ? '#/stores' : '#/stores/' + c + '/' + z;
  S.stHash = h; S.stQ = z < 0 ? x.name : ''; S.stZ = S.stTop = false; ST_MORE = false; ST_GO = true;
  S.stI = z < 0 ? 0 : Math.max(0, allStores().filter(function(q){ return stIn(q, {c: c, z: z}); }).indexOf(x));
  goHash(h);
}
/* 3단계: 고른 동네의 매장 목록. 매장을 누르면 주소와 단추가 펼쳐지고, 아래에 관련 상품이 나온다 */
var ST_MORE = false;
function stRow(x, i, q){
  var on = i === S.stI, tel = on ? telHref(x) : '', go = on ? stGoLabel(x) : '';
  return '<div class="sw' + (on ? ' on' : '') + '"><button type="button" class="sw-b" data-stidx="' + i + '" aria-pressed="' + on + '">' + (!q && jmPt(x) ? '<i class="sw-n" aria-hidden="true">' + (i + 1) + '</i>' : '') + '<b class="x-p">' + esc(x.name) + '</b><span class="x-m stn">' + stNm(x) + '</span><span>' + [q ? x.city : '', x.cardBrand || x.ko, x.area].filter(Boolean).map(function(t){ return '<span class="ib">' + esc(t) + '</span>'; }).join(' · ') + '</span><span class="store-hours' + (/^영업시간/.test(stHours(x)) ? ' unknown' : '') + '">' + stHours(x) + '</span>' + (on ? '<span class="sw-ad" lang="ja">' + esc(x.address) + '</span>' : '') + '</button>' +
    (on ? stBtns(x) : '') + '<div class="sw-a"><a class="x-p" href="' + gUrl(x) + '" target="_blank" rel="noopener" aria-label="' + esc(x.name) + ' 구글 지도에서 길찾기">구글 지도 ↗</a><button type="button" class="sw-s' + (stSaved(x) ? ' on' : '') + '" data-stsave="' + esc(stKeyOf(x)) + '" aria-pressed="' + stSaved(x) + '" aria-label="' + esc(x.name) + ' 저장">' + stSvT(stSaved(x)) + '</button>' + (on ? '<button type="button" class="x-p" data-copyaddr="' + esc(x.address) + '">주소 복사</button>' + (tel ? '<a class="g" href="' + esc(tel) + '">전화 걸기</a>' : '') + (go ? '<button type="button" data-sigo="1">' + go + '</button>' : '') : '') + '</div></div>';
}
function stRows(list){
  var top = S.stTop && list[S.stI], n = ST_MORE ? list.length : Math.max(6, top ? 0 : S.stI + 1), q = !!(S.stQ || '').trim();
  var od = list.map(function(x, i){ return i; }); if (top) { od.splice(S.stI, 1); od.unshift(S.stI); } /* 지도에서 고른 매장은 맨 위에 연다 */
  return od.slice(0, n).map(function(i){ return stRow(list[i], i, q); }).join('') + (list.length > n ? '<button type="button" class="sw-more" data-stmore="1">매장 ' + (list.length - n) + '곳 더 보기</button>' : '');
}
function stList(at){
  var list = filteredStores(); if (S.stI >= list.length) S.stI = 0;
  var q = (S.stQ || '').trim(), h;
  if (q) h = '<div class="jm-head"><h2 tabindex="-1">「' + esc(q) + '」 매장 ' + list.length + '곳</h2><button type="button" class="jm-ch" data-stclear="1">검색 지우기</button></div>';
  else { var c = SM.cities[at.c]; h = '<div class="jm-head"><h2 tabindex="-1">' + esc(c.zones[at.z].n) + ' <em>' + list.length + '</em></h2><a class="jm-ch" href="#/stores/' + at.c + '">동네 변경</a></div>'; }
  h += list.length ? '<div id="stRows">' + stRows(list) + '</div>' : '<p class="sw-no">조건에 맞는 매장이 없어요. 도시나 동네, 브랜드 이름으로 다시 찾아보세요.</p>';
  return jmOpen() + (q ? jmJapan() : jmZone(at.c, at.z, list)) + '<div class="jm-side st-l">' + h + '</div></div><div id="stItemsWrap">' + storeItemsHtml(list[S.stI] || null) + '</div>';
}
/* scripts/make_city_maps.py 동네 기준점. 지도 위 핀의 화면 좌표와 구분한다. */
var ST_CENTERS = {"하라주쿠·오모테산도":[35.6675,139.7085],"시부야":[35.6585,139.699],"에비스·나카메구로":[35.645,139.705],"우에노·아사쿠사":[35.711,139.777],"긴자·도쿄역":[35.6755,139.766],"신주쿠·요요기":[35.687,139.6985],"롯폰기":[35.6615,139.7305],"지유가오카":[35.6073,139.6688],"오미야":[35.9062,139.6237],"우메다":[34.704,135.4955],"혼마치·교마치보리":[34.686,135.496],"신사이바시·호리에":[34.6745,135.4975],"난바":[34.6617,135.502],"다니마치":[34.677,135.517],"시조·가라스마":[35.005,135.7625],"기온·히가시야마":[35.0055,135.777],"후쿠치야마":[35.3,135.13],"텐진·다이묘":[33.5885,130.3965],"게고·아카사카":[33.5835,130.389],"하카타":[33.5965,130.4085],"오스":[35.16,136.902],"우에다":[35.133,136.979]};
function nearbyZone(lat, lon){
  var best = 30, found = null;
  Object.keys(SM.cities).forEach(function(k){
    SM.cities[k].zones.forEach(function(z,i){
      var p = ST_CENTERS[z.n]; if (!p) return;
      var km = 111.2 * Math.hypot(p[0]-lat, (p[1]-lon)*Math.cos(lat*Math.PI/180));
      if (km < best && stCount(k,i)) { best = km; found = '#/stores/' + k + '/' + i; }
    });
  });
  return found;
}
function locateStores(btn){
  var msg = document.getElementById('nearMsg');
  function done(t){ btn.disabled = false; msg.textContent = t; }
  if (!navigator.geolocation) return done('위치를 사용할 수 없어요. 도시를 선택해 주세요.');
  btn.disabled = true; msg.textContent = '가까운 동네를 찾고 있어요.';
  navigator.geolocation.getCurrentPosition(function(pos){
    if (!btn.isConnected) return;
    var dest = nearbyZone(pos.coords.latitude,pos.coords.longitude);
    if (!dest) return done('30km 안에 등록된 동네가 없어요. 도시를 직접 골라 주세요.');
    done(''); goHash(dest); toast('가까운 동네의 매장이에요. 거리순은 아니에요.');
  },function(){done('위치를 확인하지 못했어요. 아래에서 도시를 골라 주세요.');},{timeout:9000,maximumAge:60000});
}
function storesBody(){
  var at = stAt();
  if ((S.stQ || '').trim()) return stList(at);
  var content = !at.c ? stJapan() : at.z < 0 ? stCity(at.c) : stList(at);
  return '<div class="store-tools x-m">' + (!at.c ? '<button type="button" class="near-zone" data-near="1">내 위치로 찾기</button>' : '<a href="#/stores">도시 변경</a>') + '<button type="button" data-mapview="1" aria-expanded="' + !!S.stMap + '">' + (S.stMap ? '지도 접기' : '지도 펼치기') + '</button></div><div class="x-m" id="nearMsg" role="status"></div>' + content;
}
function storesPage(){
  var key = location.hash || '#/stores', was = S.stHash, inside = !!was && was !== key && !!document.getElementById('stBody');
  if (was !== key) { S.stI = 0; S.stQ = ''; S.stHash = key; S.stZ = S.stTop = false; }
  var y = window.scrollY, at0 = stAt();
  if (was !== key) ST_MORE = false;
  var root = !at0.c && !(S.stQ || '').trim(), gb = root ? goBox() : '', sv = root ? stSavedList().length : 0;
  var switcher = gb ? '<div class="store-switch x-m" role="group" aria-label="매장 보기"><button type="button" data-stall="picked" aria-pressed="' + !S.stAll + '">들를 매장</button><button type="button" data-stall="all" aria-pressed="' + !!S.stAll + '">전체 매장</button></div>' : '';
  var h = '<div class="wrap st-pg' + (gb ? ' hasgo' + (S.stAll ? ' all' : '') : '') + '">' + switcher + gb + (sv ? '<section class="fst ss x-m" id="stSvW"><button type="button" class="aq x-m" data-aq="saved" aria-expanded="false"><b>저장한 매장</b><em>' + sv + '곳</em></button><div id="stSv">' + tripStores() + '</div></section>' : '') +
    '<div class="pg-h"><div class="pg-t"><h1><span class="x-p">매장 지도</span><span class="x-m">' + ((S.stQ || '').trim() ? '매장 찾기' : at0.z >= 0 ? '어느 매장에 가세요?' : at0.c ? esc(SM.cities[at0.c].ko) + ' <span class="ib">어느 동네로 가세요?</span>' : '어느 도시에 가세요?') + '</span></h1><p class="pg-d x-p">도시와 동네를 고르면 근처의 <span class="ib">직영점과 편집샵을 볼 수 있어요.</span></p></div><div class="msearch"><label><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#666" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M16.5 16.5 L21 21"></path></svg><input id="stQ" type="search" autocomplete="off" aria-label="매장 검색" placeholder="도시·브랜드·매장명 검색" value="' + esc(S.stQ) + '"></label></div></div>';
  h += '<nav class="st-cs" aria-label="도시"><a href="#/stores"' + (at0.c ? '' : ' class="on" aria-current="page"') + '>일본 전체</a>' + Object.keys(SM.cities).sort(function(a, b){ return stCount(b) - stCount(a); }).map(function(k){ return '<a href="#/stores/' + k + '"' + (at0.c === k ? ' class="on" aria-current="page"' : '') + '>' + esc(SM.cities[k].ko) + '</a>'; }).join('') + '</nav>';
  h += '<div id="stBody">' + storesBody() + '</div>';
  h += '<p class="note">매장 정보 ' + dt(SJ.checkedAt) + ' 확인 · 방문 전 구글 지도에서 최신 영업시간과 휴무일을 확인해 주세요.</p></div>';
  /* 지도를 연 채로 옮겨 다닐 때 지도가 보이던 자리에 그대로 둔다 */
  var oz = S.jmV, om = inside && S.stMap && innerWidth <= 760 ? app.querySelector('.jm-map') : null, or = om ? om.getBoundingClientRect() : null;
  app.innerHTML = h;
  S.jmV = null; jmSettle();
  if (at0.c && at0.z < 0 && (S.stMap || innerWidth > 760)) SM.cities[at0.c].zones.forEach(function(z){ if (z.img) new Image().src = absAsset(z.img); }); /* 누르자마자 이어서 커지게 미리 받는다 */
  if (inside) {
    var bd = document.getElementById('stBody'), top = bd.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({top: Math.min(y, Math.max(0, top)), behavior: 'instant'});
    var hd = bd.querySelector('h2'); if (hd) hd.focus({preventScroll: true});
    var nm = or && or.height ? app.querySelector('.jm.show-map .jm-map') : null;
    if (nm) window.scrollTo({top: Math.max(0, window.scrollY + nm.getBoundingClientRect().top - (or.top > 56 && or.top + or.height * .7 < innerHeight ? or.top : 128)), behavior: 'instant'});
    var sh = nm && or.top > 56 ? or.top - nm.getBoundingClientRect().top : 0;
    if (!RM && Math.abs(sh) > 2 && Math.abs(sh) < 200 && nm.animate) nm.animate([{transform: 'translateY(' + sh + 'px)'}, {transform: 'none'}], {duration: 420, easing: 'ease'});
    jmMove(stAt(was), stAt(), oz);
  } else window.scrollTo(0, 0);
  if (ST_GO) { ST_GO = false; var gR = app.querySelector('.sw.on'); if (gR) { gR.scrollIntoView({block: 'center', behavior: 'instant'}); gR.querySelector('.sw-b').focus({preventScroll: true}); } }
}
/* 일본 전체 ↔ 도시 ↔ 동네를 오갈 때 지도가 이어서 확대·축소되는 움직임. 움직임 줄이기를 켠 사람에게는 바로 보여 준다.
   화면은 이미 도착한 모습으로 그려져 있고, 여기서는 떠난 곳에서 도착한 곳까지 잠깐 움직여 보이기만 한다 */
function jmPreload(){ Object.keys(SM.cities).forEach(function(k){ new Image().src = absAsset(SM.cities[k].img); }); }
/* 그림 im(도시 지도에서 차지하는 자리 rc)을 범위 v 가 보이는 크기로 놓는다 */
function jmLay(im, rc, v){
  im._r = rc; im._v = v;
  im.style.cssText = 'inset:auto;left:' + (rc.x - v.x) / v.w * 100 + '%;top:' + (rc.y - v.y) / v.w * 100 + '%;width:' + rc.w / v.w * 100 + '%;height:' + rc.w / v.w * 100 + '%';
}
/* 놓아 둔 그림을 그대로 두고 v 가 보이게 옮겨 보인다(움직이는 동안만) */
function jmTf(im, v, W){
  var r = im._r, l = im._v, d = function(o, a, b){ return ((o - a) / v.w - (o - b) / l.w) * W; };
  im.style.transformOrigin = '0 0'; im.style.transform = 'translate(' + d(r.x, v.x, l.x) + 'px,' + d(r.y, v.y, l.y) + 'px) scale(' + l.w / v.w + ')';
}
/* 겹친 매장 번호를 조금씩 벌린다. 고른 매장은 제자리 */
function jmSpread(ps, v, W){
  var q = ps.map(function(n){ return {n: n, x: (n.dataset.x - v.x) / v.w * W, y: (n.dataset.y - v.y) / v.w * W, on: n.classList.contains('on')}; }), D = 29, M = 30;
  q.forEach(function(a, i){ a.X = a.x + Math.cos(i * 2.4) * .01; a.Y = a.y + Math.sin(i * 2.4) * .01; });
  for (var t = 0; t < 60; t++) q.forEach(function(a, i){ for (var j = i + 1; j < q.length; j++) { var b = q[j], dx = b.X - a.X, dy = b.Y - a.Y, h = Math.hypot(dx, dy) || .01, need = a.on || b.on ? D + 4 : D; if (h >= need) continue; var k = (need - h) / h / (a.on || b.on ? 1 : 2); if (!a.on) { a.X -= dx * k; a.Y -= dy * k; } if (!b.on) { b.X += dx * k; b.Y += dy * k; } } });
  q.forEach(function(a){ var dx = a.X - a.x, dy = a.Y - a.y, h = Math.hypot(dx, dy), k = h > M ? M / h : 1; a.n._o = h < .5 ? [0, 0] : [dx * k, dy * k]; });
}
function jmPut(ps, v, f){
  ps.querySelectorAll('[data-x]').forEach(function(n){
    var x = (n.dataset.x - v.x) / v.w * 100, y = (n.dataset.y - v.y) / v.w * 100, o = n._o || [0, 0], p = n._p || o;
    n.style.left = 'calc(' + x + '% + ' + (p[0] + (o[0] - p[0]) * f) + 'px)'; n.style.top = 'calc(' + y + '% + ' + (p[1] + (o[1] - p[1]) * f) + 'px)';
  });
}
/* 동네 지도를 지금 단계(동네 전체 또는 고른 매장)에 맞춰 가만히 놓고, 글자끼리 겹치는 역 이름은 숨긴다 */
function jmSettle(from){
  var box = app.querySelector('.jm-zm'); if (!box) return;
  var k = box.dataset.k, z = +box.dataset.z, m = jmView(k, z), list = filteredStores(), v = jmView(k, z, S.stZ && jmPt(list[S.stI])), W = box.offsetWidth, ps = box.querySelector('.jm-ps'), sp = [].slice.call(ps.querySelectorAll('.jm-sp'));
  S.jmV = v; jmLay(box.querySelector('.jm-zi'), m, v); if (!W) return v;
  sp.forEach(function(n){ n._p = from ? n._o : null; }); jmSpread(sp, v, W);
  /* 이름표는 다른 번호를 덜 가리는 쪽에 단다 */
  var at = sp.map(function(n){ return [(n.dataset.x - v.x) / v.w * W + n._o[0], (n.dataset.y - v.y) / v.w * W + n._o[1]]; });
  /* 「← 전체」 단추는 매장 번호가 가장 적은 모서리에 둔다 */
  var up = box.querySelector('.jm-up'), uw = up.offsetWidth + 30, cs = [['', 0, 0], ['up-r', 1, 0], ['up-d', 0, 1], ['up-r up-d', 1, 1]].map(function(c){ return [c[0], at.filter(function(q, i){ var nm = sp[i].classList.contains('on') ? 60 : 0; return (c[1] ? q[0] > W - uw - nm : q[0] < uw + nm) && (c[2] ? q[1] > W - 66 : q[1] < 66); }).length]; });
  up.className = 'jm-up ' + cs.reduce(function(a, b){ return b[1] < a[1] ? b : a; })[0];
  sp.forEach(function(n, i){ var x = at[i][0], y = at[i][1], hit = function(a, b){ return at.filter(function(q, j){ return j !== i && Math.abs(q[1] - y) < 26 && q[0] > a && q[0] < b; }).length; }, L = hit(x - 140, x) + (x < 130 ? 9 : 0), R = hit(x, x + 140) + (W - x < 130 ? 9 : 0), l = L === R ? x > W / 2 : L < R; n.classList.toggle('l', l); n.lastChild.style.maxWidth = Math.max(70, (l ? x : W - x) - 32) + 'px'; });
  if (!from) { sp.forEach(function(n){ n._p = null; }); jmPut(ps, v, 1); jmClean(box); }
  return v;
}
function jmClean(box){
  var b = box.getBoundingClientRect(), keep = [].map.call(box.querySelectorAll('.jm-sp i,.jm-sp.on span,.jm-up'), function(n){ return n.getBoundingClientRect(); });
  box.querySelectorAll('.jm-sp').forEach(function(n){ var q = n.getBoundingClientRect(), x = q.left + q.width / 2 - b.left, y = q.top + q.height / 2 - b.top; n.style.visibility = x < 4 || y < 4 || x > b.width - 4 || y > b.height - 4 ? 'hidden' : ''; });
  box.querySelectorAll('.jm-rn').forEach(function(n){
    var q = n.getBoundingClientRect(), t = {left: q.left - 2, right: q.right + 2, top: q.top - 14, bottom: q.bottom};
    var bad = t.left < b.left + 4 || t.right > b.right - 4 || t.top < b.top || t.bottom > b.bottom - 2 || keep.some(function(c){ return c.width && c.left < t.right && c.right > t.left && c.top < t.bottom && c.bottom > t.top; });
    n.style.visibility = bad ? 'hidden' : ''; if (!bad) keep.push({left: t.left, right: t.right, top: t.top, bottom: t.bottom, width: 1});
  });
}
function jmRun(box, T, end){
  var t0 = 0, n = 0, over = false;
  function fin(){ if (over) return; over = true; if (box._run === fin) box._run = null; end(); }
  if (box._run) box._run(); box._run = fin; T[0][1](0);
  setTimeout(fin, T.reduce(function(x, y){ return x + y[0]; }, 900)); /* 느린 기기에서 멈춰도 도착한 모습으로 끝낸다 */
  requestAnimationFrame(function step(t){
    if (over || !box.isConnected) return; t0 = t0 || t;
    var p = Math.min(1, (t - t0) / T[n][0]); T[n][1](p);
    if (p === 1) { if (!T[++n]) return fin(); t0 = t; }
    requestAnimationFrame(step);
  });
}
function jmEase(p){ return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
function jmMix(a, b, p){ var e = jmEase(p), w = a.w * Math.pow(b.w / a.w, e), q = Math.abs(a.w - b.w) < 1e-6 ? e : (a.w - w) / (a.w - b.w); return {x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, w: w}; }
/* 같은 동네 안에서 매장으로 다가가거나 물러난다 */
function jmStep(v0){
  var box = app.querySelector('.jm-zm'); if (!box) return;
  if (box._run) box._run();
  var v1 = jmSettle(true), W = box.offsetWidth, im = box.querySelector('.jm-zi'), ps = box.querySelector('.jm-ps');
  function end(){ if (box.isConnected) jmSettle(); }
  if (RM || !W || !v0) return end();
  jmLay(im, im._r, v0.w < v1.w ? v0 : v1);
  box.querySelectorAll('.jm-rn,.jm-sp').forEach(function(n){ n.style.visibility = ''; });
  jmRun(box, [[Math.abs(v0.w - v1.w) < 1e-6 ? 480 : 620, function(p){ var v = jmMix(v0, v1, p); jmTf(im, v, W); jmPut(ps, v, jmEase(p)); }]], end);
}
function jmPick(i, zoom){
  var box = app.querySelector('.jm-zm'), v0 = S.jmV; if (!box) return;
  S.stZ = !!(zoom && jmPt(filteredStores()[i]));
  box.querySelectorAll('.jm-sp').forEach(function(n){ var on = +n.dataset.stpin === i; n.classList.toggle('on', on); n.setAttribute('aria-pressed', on); });
  box.querySelector('.jm-up').outerHTML = jmUp(box.dataset.k, +box.dataset.z); jmStep(v0);
}
function jmMove(a, b, old){
  var box = app.querySelector('.jm-map'); if (RM || !box || !box.offsetWidth || (!a.c && !b.c) || (a.c && b.c && a.c !== b.c)) return;
  var k = b.c || a.c, c = SM.cities[k], W = box.offsetWidth, ps = box.querySelector('.jm-ps'), up = box.querySelectorAll('.jm-up,.jm-far'), tmp = [], T = [], V = SM.view, gk = Object.keys(SM.cities);
  var zb = jmZ(k, b.z), za = jmZ(k, a.z), v1 = jmView(k, b.z), land = null, ghost = null, city = box.querySelector('.jm-ci'), zi = box.querySelector('.jm-zi'), unit = JM_KM[k] / 3.7476; /* 일본 지도 한 칸 = 3.7476km */
  function add(src, cls, ref){ var n = new Image(); n.src = absAsset(src); n.alt = ''; n.className = 'jm-svg ' + cls; if (ref) ref.before(n); else ps.before(n); tmp.push(n); return n; }
  function ghosts(h){ box.insertAdjacentHTML('beforeend', '<div class="jm-ps" aria-hidden="true">' + h + '</div>'); var g = box.lastChild; g.style.pointerEvents = 'none'; g.querySelectorAll('a').forEach(function(n){ n.tabIndex = -1; }); tmp.push(g); return g; }
  function mask(im, f){ var m = f < .5 ? 100 : 100 + (f - .5) * 240; im.style.webkitMaskImage = im.style.maskImage = f > .95 ? 'none' : 'radial-gradient(circle closest-side,#000 ' + (m - 75) + '%,transparent ' + m + '%)'; }
  function cl(n){ return Math.max(0, Math.min(1, n)); }
  /* 일본 전체 ↔ 도시: 일본 모양을 확대하면서 그 자리에 도시 지도가 떠오른다 */
  function fly(back, last){ T.push([1150, function(p){
    var e = jmEase(back ? 1 - p : p), w = V[2] * Math.pow(unit / V[2], e), q = (V[2] - w) / (V[2] - unit), x = V[0] * (1 - q) + (c.to[0] - unit / 2) * q, y = V[1] * (1 - q) + (c.to[1] - unit / 2) * q, f = unit / w;
    land.setAttribute('viewBox', [x, y, w, w].join(' ')); land.style.opacity = 1 - cl((f - .06) / .5);
    jmTf(city, {x: 50 - 50 / f, y: 50 - 50 / f, w: 100 / f}, W); city.style.opacity = cl((f - .04) / .3); mask(city, f);
    if (ghost) { ghost.style.opacity = Math.max(0, 1 - p * 2.6); [].forEach.call(ghost.children, function(n, i){ var d = SM.cities[gk[i]], h = Math.min(1, q * 1.6), mx = V[0] + d.x / 100 * V[2], my = V[1] + d.y / 100 * V[3]; n.style.left = ((mx + (d.to[0] - mx) * h) - x) / w * 100 + '%'; n.style.top = ((my + (d.to[1] - my) * h) - y) / w * 100 + '%'; }); }
    if (zi) zi.style.opacity = 0; ps.style.opacity = last ? cl((p - .8) / .2) : 0;
  }]); }
  /* 도시 ↔ 동네: 도시 지도가 커지면서 골목 지도가 떠오른다 */
  function dive(v0, v2, zv, g){ T.push([900, function(p){
    var v = jmMix(v0, v2, p), f = zv.w / v.w;
    jmTf(city, v, W); jmTf(zi, v, W); zi.style.opacity = cl((f - .22) / .45); mask(zi, f);
    if (g) { g.style.opacity = cl(1 - p * 2.2); jmPut(g, v, 1); }
    ps.style.opacity = cl((p - .55) / .45); jmPut(ps, v, 1);
  }]); }
  function fade(){ T.push([260, function(p){ (zi || city).style.opacity = p; ps.style.opacity = p; }]); }
  function cityPins(){ var d = document.createElement('div'); d.innerHTML = jmCity(k); return d.querySelector('.jm-ps').innerHTML; }
  var full = {x: JM_FULL.x, y: JM_FULL.y, w: 100}, near = function(z){ return z && z.m && !z.out; };
  if (!a.c) { /* 일본 → 도시(→ 동네) */
    if (!city) city = add(c.img, 'jm-ci', zi); jmLay(city, full, zi && near(zb) ? {x: 25, y: 25, w: 50} : full);
    city.insertAdjacentHTML('beforebegin', jmLand('jm-svg jm-z')); land = city.previousSibling; tmp.push(land);
    ghost = ghosts(gk.map(function(n){ var d = SM.cities[n]; return jmPin('#/stores/' + n, d.ko, stCount(n), d.x, d.y, d.left); }).join(''));
    fly(false, b.z < 0); if (b.z >= 0) { if (near(zb)) dive(full, v1, v1); else fade(); }
  } else if (!b.c) { /* 도시·동네 → 일본 */
    land = box.querySelector('.jm-svg'); land.classList.add('jm-z'); city = add(c.img, 'jm-ci'); jmLay(city, full, full); fly(true, true);
  } else if (a.z < 0 && near(zb)) {
    city = add(c.img, 'jm-ci', zi); jmLay(city, full, {x: 25, y: 25, w: 50}); dive(full, v1, v1, ghosts(cityPins()));
  } else if (b.z < 0 && near(za)) {
    zi = add(za.img, 'jm-zi'); var vz = jmView(k, a.z), vo = old || vz; jmLay(zi, vz, vo); jmLay(city, full, {x: 25, y: 25, w: 50}); dive(vo, full, vz);
  } else fade();
  up.forEach(function(x){ if (!a.c) x.style.opacity = 0; });
  jmRun(box, T, function(){
    if (!box.isConnected) return;
    tmp.forEach(function(x){ x.remove(); }); ps.style.opacity = ''; up.forEach(function(x){ x.style.opacity = ''; });
    if (!b.c) { land.setAttribute('viewBox', V.join(' ')); land.style.opacity = ''; land.classList.remove('jm-z'); }
    else if (b.z < 0) { if (city.isConnected) city.style.cssText = ''; jmPut(ps, full, 1); }
    else { ['opacity', 'maskImage', 'webkitMaskImage', 'transform'].forEach(function(x){ zi && (zi.style[x] = ''); }); jmSettle(); }
  });
}
function pickAllStore(i, map){
  var list = filteredStores(), box = document.getElementById('stRows'); if (!list[i] || !box) return; S.stI = i; S.stTop = !!map; jmPick(i, true);
  box.innerHTML = stRows(list); var b = map ? null : box.querySelector('[data-stidx="' + i + '"]'); if (b) b.focus({preventScroll: true});
  drawStoreItems();
}
function telHref(st){
  if (!st) return '';
  var raw = String(st.tel || st.phone || '').trim();
  if (!raw) {
    var hay = [st.hours, st.note, st.area, st.name, st.address].filter(Boolean).join(' ');
    var m = hay.match(/TEL\s*[:：]?\s*(\+?\d[\d\- ]{6,16}\d)/i);
    if (m) raw = m[1];
  }
  var num = raw.replace(/[^+0-9]/g, '');
  return num ? 'tel:' + num : '';
}
function mapSection(keys){
  var withSt = keys.filter(function(k){ return storesOf(k).length; });
  if (!withSt.length) return '<div class="empty" style="margin-top:12px">' + ART.suitcase() + '<span>이 브랜드의 일본 매장 정보를 정리하고 있어요.</span></div>';
  if (withSt.indexOf(S.mapB) === -1) { S.mapB = withSt[0]; S.mapI = 0; }
  var st = storesOf(S.mapB), cur = st[S.mapI] || st[0];
  var curTel = telHref(cur);
  var h = '';
  if (withSt.length > 1) h += '<div class="chips" style="margin-top:12px">' + withSt.map(function(k){ return '<button type="button" class="chip' + (S.mapB===k?' on':'') + '" data-mb="' + esc(k) + '">' + esc(B[k] ? B[k].ko : k) + ' 매장 ' + storesOf(k).length + '곳</button>'; }).join('') + '</div>';
  var miss = keys.filter(function(k){ return !storesOf(k).length; });
  h += '<div class="mapwrap"><div class="slist">' + st.map(function(x, i){ return '<button type="button" class="sbtn' + (x === cur ? ' on' : '') + '" data-ms="' + i + '">' + (x.ps ? '<span class="pstag">온라인 가격 출처</span>' : '') + '<span class="c">' + esc(x.city) + '</span><span class="n x-p">' + esc(x.name) + '</span><span class="n x-m stn">' + stNm(x) + '</span><span class="a">' + esc(x.area) + '</span><span class="a">' + telKeep(x.hours) + '</span></button>'; }).join('') + '</div>';
  h += '<div class="mapbox">' + (MAP_OK ? '<iframe id="gmap" title="' + esc(cur.name) + ' 위치 지도" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="' + mapUrl(cur) + '"></iframe>' : '<div class="nomap">' + ART.suitcase() + '<strong>지도는 실제 사이트에서 표시돼요</strong><span>미리보기 화면에서는 외부 지도를 불러올 수 없어요. 아래 버튼으로 구글 지도에서 확인해 주세요.</span></div>') + '<div class="mf"><span id="gaddr">' + esc(cur.address) + '</span><div class="mf-btns"><button type="button" class="copybtn" id="gcopy" data-x="p" data-copyaddr="' + esc(cur.address) + '">주소 복사</button><a class="telbtn" id="gtel" href="' + esc(curTel || '#') + '"' + (curTel ? '' : ' hidden') + '>전화 걸기</a><a class="x-p" id="glink" target="_blank" rel="noopener" href="' + gUrl(cur) + '">구글 지도에서 길찾기 ↗</a></div><div class="x-m" id="gbt">' + stBtns(cur) + '</div></div></div></div>';
  if (miss.length) {
    var mNames = miss.map(function(k){ if (String(k).charAt(0) === '@') { var dd = ALL[+String(k).slice(1)]; k = dd ? dd.brand : k; } else if (String(k).charAt(0) === '#') { k = String(k).slice(1); } return B[k] ? B[k].ko : k; });
    var mLast = mNames.pop();
    h += '<p class="note">' + esc((mNames.length ? mNames.join(', ') + ', ' : '') + josa(mLast, '은/는')) + ' 매장 정보를 정리하고 있어요.</p>';
  }
  h += '<p class="note">매장 정보 ' + dt(SJ.checkedAt) + ' 확인 · 방문 전 영업시간과 재고를 확인해 주세요. <a href="#/stores">전체 일본 매장 ' + allStores().length + '곳 지도로 보기\u00a0→</a></p>';
  return h;
}
/* 매장 재고 문의 일본어 문구 */
function latinName(d){
  var c = [d.name_original, d.name].filter(Boolean).map(String);
  for (var i = 0; i < c.length; i++) if (!/[\uAC00-\uD7A3]/.test(c[i])) return c[i];
  return '';
}
/* 한 사이즈뿐인 표기: ONE SIZE, FREE, F, フリー. 뒤의 치수 설명(괄호)은 떼고 본다 */
function oneSz(t){ return /^(one[\s-]?size|o\/?s|free([\s-]?size)?|f|フリー(サイズ)?|ワンサイズ)$/i.test(String(t || '').normalize('NFKC').replace(/\s*\(.*$/, '').trim()); }
/* 일본어 문장의 한글 발음(「읽는 법」). 긴소리는 모음을 한 번 더 적는다(쇼오힌, 코오뉴우). 품번은 한 글자씩, 사이즈 숫자는 수로 읽는다 */
var RD_CH = {A:'에에',B:'비이',C:'시이',D:'디이',E:'이이',F:'에후',G:'지이',H:'에이치',I:'아이',J:'제에',K:'케에',L:'에루',M:'에무',N:'에누',O:'오오',P:'피이',Q:'큐우',R:'아아루',S:'에스',T:'티이',U:'유우',V:'부이',W:'다부류우',X:'엣쿠스',Y:'와이',Z:'젯토',0:'제로',1:'이치',2:'니',3:'산',4:'욘',5:'고',6:'로쿠',7:'나나',8:'하치',9:'큐우','-':'하이훈','.':'텐'};
var RD_WD = {ALL:'오오루',NEW:'뉴우',TANKER:'탄카아','2ND':'세칸도',HAND:'한도',ANTON:'안톤',GYM:'지무',CLASSIC:'쿠라싯쿠',LONG:'론구',COIN:'코인',SHEEP:'시이푸',SCARF:'스카아후'};
/* 색 이름: 일본어 표기와 한글 발음. 판매처의 줄임말과 한국어로 적힌 색도 여기서 찾는다 */
var RD_CO = {BLACK:['ブラック','부랏쿠'],NAVY:['ネイビー','네이비이'],BROWN:['ブラウン','부라운'],GRAY:['グレー','구레에'],WHITE:['ホワイト','호와이토'],BLUE:['ブルー','부루우'],OLIVE:['オリーブ','오리이부'],GREEN:['グリーン','구리인'],DARK:['ダーク','다아쿠'],BEIGE:['ベージュ','베에주'],LIGHT:['ライト','라이토'],CHARCOAL:['チャコール','차코오루'],INK:['インク','인쿠'],STRIPE:['ストライプ','스토라이푸'],PURPLE:['パープル','파아푸루'],TOP:['トップ','톳푸'],HEATHER:['ヘザー','헤자아'],INDIGO:['インディゴ','인디고'],FADED:['フェイデッド','훼이뎃도'],IVORY:['アイボリー','아이보리이'],KHAKI:['カーキ','카아키'],SAX:['サックス','삿쿠스'],MIX:['ミックス','밋쿠스'],RED:['レッド','렛도'],DUSTY:['ダスティ','다스티'],MINT:['ミント','민토'],NATURAL:['ナチュラル','나추라루'],ORANGE:['オレンジ','오렌지'],BLEACH:['ブリーチ','부리이치'],OATMEAL:['オートミール','오오토미이루'],ECRU:['エクリュ','에쿠류'],ASH:['アッシュ','앗슈'],MOSS:['モス','모스'],PINK:['ピンク','핀쿠'],SMOKE:['スモーク','스모오쿠'],SAGE:['セージ','세에지'],MUSTARD:['マスタード','마스타아도'],VANILLA:['バニラ','바니라'],VIOLET:['バイオレット','바이오렛토'],TAN:['タン','탄'],CAMEL:['キャメル','캬메루'],BURGUNDY:['バーガンディ','바아간디'],PALE:['ペール','페에루'],YELLOW:['イエロー','이에로오'],CORAL:['コーラル','코오라루'],CHECK:['チェック','첵쿠'],OFF:['オフ','오후'],MELANGE:['メランジ','메란지'],WINE:['ワイン','와인'],STONE:['ストーン','스토온'],ROYAL:['ロイヤル','로이야루'],MULTI:['マルチ','마루치'],SALMON:['サーモン','사아몬'],STRAW:['ストロー','스토로오'],SUMI:['墨色','스미이로'],MIDNIGHT:['ミッドナイト','밋도나이토'],IVY:['アイビー','아이비이'],FADE:['フェード','훼에도'],PATINA:['パティナ','파티나'],GRAYISH:['グレイッシュ','구레잇슈'],AZUR:['アジュール','아주우루'],ONYX:['オニキス','오니키스'],SALT:['ソルト','소루토'],PEPPER:['ペッパー','펫파아'],GREGE:['グレージュ','구레에주'],PT:['PT','피이티이'],CHOCO:['チョコ','초코'],COBALT:['コバルト','코바루토'],AZUKI:['あずき色','아즈키이로'],CRAZY:['クレイジー','쿠레이지이'],PAINT:['ペイント','페인토'],CAMO:['カモ','카모'],NORDIC:['ノルディック','노루딧쿠'],COYOTE:['コヨーテ','코요오테'],ICE:['アイス','아이스'],FIERY:['ファイアリー','화이아리이'],LEMON:['レモン','레몬'],BRUSHED:['ブラッシュド','부랏슈도'],MEADOW:['メドウ','메도우'],AMBER:['アンバー','안바아'],STORM:['ストーム','스토오무'],CLOUD:['クラウド','쿠라우도'],TIEDYE:['タイダイ','타이다이'],GOLD:['ゴールド','고오루도'],DIGITAL:['デジタル','데지타루'],REALTREE:['リアルツリー','리아루츠리이'],LEOPARD:['レオパード','레오파아도'],TIGER:['タイガー','타이가아'],REGULAR:['レギュラー','레규라아']};
var RD_AB = {GREY:'GRAY',GRY:'GRAY',LT:'LIGHT',LIGH:'LIGHT',DK:'DARK',D:'DARK',C:'CHARCOAL',H:'HEATHER',BLK:'BLACK',BK:'BLACK',BRN:'BROWN',NVY:'NAVY',GRN:'GREEN',WHT:'WHITE',KHK:'KHAKI',SAG:'SAGE',HEATER:'HEATHER','블랙':'BLACK','네이비':'NAVY','그레이':'GRAY','블루':'BLUE','그린':'GREEN','베이지':'BEIGE','화이트':'WHITE','브라운':'BROWN','다크':'DARK','오트밀':'OATMEAL','멜란지':'MELANGE','먹색':'SUMI','스트로':'STRAW','살몬':'SALMON','미드나이트':'MIDNIGHT','아이비':'IVY','오프화이트':'OFF WHITE','올리브':'OLIVE','카모':'CAMO','카키':'KHAKI','차콜':'CHARCOAL','클라우드':'CLOUD','세이지':'SAGE','레오파드':'LEOPARD','타이거':'TIGER','초코':'CHOCO','코발트':'COBALT','팥색':'AZUKI','크레이지':'CRAZY','페인트':'PAINT','노르딕':'NORDIC','코요테':'COYOTE','아이스':'ICE','퍼플':'PURPLE','파이어리':'FIERY','오렌지':'ORANGE','레몬':'LEMON','브러시드':'BRUSHED','메도':'MEADOW','앰버':'AMBER','스톰':'STORM','타이다이':'TIEDYE','스트라이프':'STRIPE','레귤러':'REGULAR','골드':'GOLD','디지털':'DIGITAL','리얼트리':'REALTREE','옐로':'YELLOW','핑크':'PINK'};
function rdCol(t, k){ // k 0: 일본어 표기(한국어로 적힌 색만 바꾼다), 1: 한글 발음
  return String(t || '').replace(k ? /[A-Za-z]+|[가-힣]+/g : /[가-힣]+/g, function(w){ return String(RD_AB[w.toUpperCase()] || w).split(' ').map(function(x){ var c = RD_CO[x.toUpperCase()]; return c ? c[k] : x; }).join(k ? ' ' : ''); }).replace(k ? /[-.]+/g : /([ァ-ヶー色]) (?=[ァ-ヶー墨])/g, k ? ' ' : '$1').trim();
}
function rdNum(n){ var t = Math.floor(n / 10), o = n % 10; return (t ? (t > 1 ? RD_CH[t] : '') + '주우' : '') + (o || !t ? RD_CH[o] : ''); }
function rdSize(t){
  return (String(t || '').normalize('NFKC').toUpperCase().match(/\d+\.\d+|\d+|[A-Z]+/g) || []).map(function(w){
    if (/^\d/.test(w)) { var a = w.split('.'); return (+a[0] < 100 ? rdNum(+a[0]) : a[0].split('').map(function(c){ return RD_CH[c]; }).join(' ')) + (a[1] ? ' 텐 ' + a[1].split('').map(function(c){ return RD_CH[c]; }).join(' ') : ''); }
    return w.split('').map(function(c){ return RD_CH[c]; }).join('');
  }).join(' ');
}
function rdCode(t){ return String(t || '').split(/([\s-])/).map(function(w, i, a){ return RD_WD[w] || (/^\s$/.test(w) || (w === '-' && RD_WD[a[i - 1]] && RD_WD[a[i + 1]]) ? '' : w.split('').map(function(c){ return RD_CH[c] || c; }).join(' ')); }).filter(Boolean).join(' '); }
/* 문의 문장에 넣을 색상·사이즈 고르기. 판매처가 색상만 적은 칸(BLACK, NAVY …)은 사이즈가 아니라 색상으로 다룬다 */
function askOpts(s){
  var has = !gone(s) && Array.isArray(s.jpStock) && s.jpStock.length > 0, sz = (s.sz || []).map(String);
  var list = has
    ? s.jpStock.filter(function(x){ return x && x.s && String(x.s).length <= 24; }).map(function(x){ return {s: String(x.s), ok: !!x.ok}; })
    : sz.filter(function(x){ return x.length <= 8; }).map(function(x){ return {s: x, ok: null}; });
  list.forEach(function(z){
    var k = z.s.indexOf(' / '), t = z.s.normalize('NFKC').trim();
    if (k >= 0) { z.col = z.s.slice(0, k).trim(); z.size = z.s.slice(k + 3).trim(); }
    else if (has && !/\d/.test(t) && !/^(X{0,3}S|S|M|L|X{0,4}L)$/i.test(t) && !oneSz(t) && sz.indexOf(z.s) < 0) z.col = z.s;
    else z.size = z.s;
  });
  var sized = list.filter(function(z){ return z.size; }), colOnly = list.length > 0 && !sized.length;
  // 한 사이즈: 고를 수 있는 사이즈가 모두 ONE SIZE이거나, 판매처에 색상 선택만 있는 상품
  var one = sized.length ? sized.every(function(z){ return oneSz(z.size); }) : /^(가방|시계|지갑)$/.test(s.cat) || (sz.length ? sz.every(oneSz) : colOnly); // 가방·시계·지갑은 고를 사이즈가 없으면 묻지 않는다
  return {list: one && !list.some(function(z){ return z.col; }) ? [] : list, one: one, colOnly: colOnly, only: sz.length === 1 ? sz[0] : ''};
}
function jpAskText(s, omitEmpty){
  var o = askOpts(s), z = o.list.filter(function(x){ return x.s === S.jpSz; })[0] || {}, code = codeOf(s).toUpperCase(), nm = latinName(s);
  var zc = z.col || (askSplit(o) ? S.jpCol : ''), col = rdCol(zc, 0), size = o.one ? '' : z.size || (o.colOnly ? o.only : ''), needCol = !!col || o.colOnly, needSz = !o.one;
  if (S.jpM === 'call') {
    var ja = [needCol ? 'カラー' + (col || '〇〇') : '', needSz ? 'サイズ' + (size || '〇〇') : ''].filter(Boolean).join('、');
    var ko = [needCol ? '색상 ' + (zc || '○○') : '', needSz ? '사이즈 ' + (size || '○○') : ''].filter(Boolean).join('·');
    var yo = [needCol ? '카라아 ' + (col ? rdCol(zc, 1) : '○○') : '', needSz ? '사이즈 ' + (size ? rdSize(size) : '○○') : ''].filter(Boolean).join(', ');
    return {ja: 'お忙しいところ失礼します。在庫を確認したいのですが、\n' + s.brand + (code ? 'の品番「' + code + '」' + (nm ? '（' + nm + '）' : '') : 'の「' + nm + '」') + (ja ? '、' + ja : '') + 'の在庫はございますか？\n近いうちにお店に伺う予定です。取り置きはお願いできますか？',
      ko: '바쁘신데 실례합니다. 재고를 확인하고 싶은데요, ' + s.brand + (code ? ' 품번 「' + code + '」' : ' 「' + nm + '」') + (ko ? ', ' + ko : '') + ' 재고 있나요? 조만간 매장에 갈 예정인데, 따로 보관해 주실 수 있나요?',
      yo: '오이소가시이 토코로 시츠레에시마스. 자이코오 카쿠닌 시타이노데스가,\n' + s.ko + '노 ' + (code ? '힌반 「' + rdCode(code) + '」' + (nm ? ' (' + normEnTitle(nm) + ')' : '') : '「' + normEnTitle(nm) + '」') + (yo ? ', ' + yo : '') + '노 자이코와 고자이마스카?\n치카이 우치니 오미세니 우카가우 요테에데스. 토리오키와 오네가이 데키마스카?'};
  }
  var line = (needCol && (col || !omitEmpty) ? '\nカラー：' + (col || '（　　）') : '') + (needSz && (size || !omitEmpty) ? '\nサイズ：' + (size || '（　　）') : '');
  return {ja: 'すみません、この商品の在庫はありますか？\nブランド：' + s.brand + (code ? '\n品番：' + code : '') + (nm ? '\n商品名：' + nm : '') + line + '\n免税で購入できますか？',
    ko: '실례합니다, 이 상품 재고가 있나요? ' + josa(['브랜드', code ? '품번' : '', nm ? '상품명' : '', needCol ? '색상' : '', needSz ? '사이즈' : ''].filter(Boolean).join('·'), '을/를') + ' 보여 드리고, 마지막 줄은 「면세로 살 수 있나요?」라는 뜻이에요.',
    yo: '스미마셍, 코노 쇼오힌노 자이코와 아리마스카?\n멘제에데 코오뉴우 데키마스카?'};
}
/* 「…」 바로 뒤의 조사가 다음 줄로 떨어지지 않게 붙인다 */
function stick(t){ return esc(t).replace(/」(?=[가-힣,])/g, '」\u2060'); }
function jpAskInner(s){
  var t = jpAskText(s);
  return '<div class="jpt" lang="ja" id="jpT">' + esc(t.ja).replace(/\n/g, '<br>') + '</div><dl class="jprd"><dt>읽는 법</dt><dd class="jpyo">' + stick(t.yo).replace(/\n/g, '<br>') + '</dd><dt>뜻</dt><dd class="jpko">' + stick(t.ko) + '</dd></dl>';
}
/* 색과 사이즈를 곱한 단추가 많으면 색을 먼저 고르게 한다 */
function askSplit(o){ return o.list.length > 8 && o.list.every(function(z){ return z.col && z.size; }) && o.list.some(function(z){ return z.col !== o.list[0].col; }); }
function askPick(o, pick){
  if (!o.list.length) return '';
  var btn = function(at, v, t, on, ok){ return '<button type="button" data-' + at + '="' + esc(v) + '" class="' + (on ? 'on' : '') + (ok === true ? ' st-ok' : ok === false ? ' st-out' : '') + '" aria-pressed="' + on + '">' + esc(t) + '</button>'; };
  var box = function(l, h){ return '<div class="chips2" role="group" aria-label="' + l + '">' + h + '</div>'; };
  if (!askSplit(o)) return box(pick, o.list.map(function(z){ return btn('jpsz', z.s, z.s, S.jpSz === z.s, z.ok); }).join(''));
  var cols = o.list.reduce(function(a, z){ if (a.indexOf(z.col) < 0) a.push(z.col); return a; }, []), of = function(c){ return o.list.filter(function(z){ return z.col === c; }); };
  return '<b class="jp-l">색상</b>' + box('색상', cols.map(function(c){ var L = of(c); return btn('jpcol', c, c, S.jpCol === c, L.some(function(z){ return z.ok; }) ? true : L.every(function(z){ return z.ok === false; }) ? false : null); }).join('')) +
    (S.jpCol ? '<b class="jp-l">사이즈</b>' + box('사이즈', of(S.jpCol).map(function(z){ return btn('jpsz', z.s, z.size, S.jpSz === z.s, z.ok); }).join('')) : '');
}
function jpAskHtml(s){
  if (!s.code) return '';
  if (S.jpFor !== s.id) { S.jpFor = s.id; S.jpCol = ''; S.jpSz = ''; S.jpM = S.jpM || 'show'; }
  var o = askOpts(s), szItems = o.list, pick = o.colOnly ? '색상' : szItems.some(function(z){ return z.col; }) ? '색상·사이즈' : '사이즈';
  return '<div class="jpask" id="jpAsk" data-jpid="' + s.id + '"><h3>매장에 재고를 물어보는 일본어</h3><p class="lead">매장에서는 화면을 직원에게 보여 주고, 전화로는 <span class="nb">「읽는 법」대로</span> 읽어 주세요.' + (szItems.length ? ' ' + josa(pick, '을/를') + ' 고르면 문장에 들어가요.' : '') + '</p>' +
    '<div class="seg" role="group" aria-label="문의 방법"><button type="button" data-jpm="show" class="' + (S.jpM !== 'call' ? 'on' : '') + '">매장에서 보여 주기</button><button type="button" data-jpm="call" class="' + (S.jpM === 'call' ? 'on' : '') + '">전화로 묻기</button></div>' +
    '<div id="jpPick">' + askPick(o, pick) + '</div>' +
    '<div id="jpBox">' + jpAskInner(s) + '</div><button type="button" class="copybtn" data-jpcopy="1">일본어 문장 복사</button><button type="button" class="copybtn x-m" data-jpbig="1">크게 보기</button></div>';
}
function paintJpAsk(){
  var w = app.querySelector('.jpask'); if (!w) return; var s = ALL[+w.dataset.jpid]; if (!s) return;
  document.getElementById('jpBox').innerHTML = jpAskInner(s);
  w.querySelectorAll('[data-jpm]').forEach(function(b){ b.classList.toggle('on', (b.dataset.jpm === 'call') === (S.jpM === 'call')); });
  var o = askOpts(s), box = document.getElementById('jpPick'), a = document.activeElement, at = box.contains(a) ? (a.dataset.jpcol != null ? ['jpcol', a.dataset.jpcol] : ['jpsz', a.dataset.jpsz]) : null;
  box.innerHTML = askPick(o, (box.querySelector('.chips2') || {getAttribute: function(){ return ''; }}).getAttribute('aria-label'));
  if (at) [].some.call(box.querySelectorAll('button'), function(b){ if (b.dataset[at[0]] === at[1]) { b.focus({preventScroll: true}); return true; } });
}
function copyJp(){
  var w = app.querySelector('.jpask'); if (!w) return; var s = ALL[+w.dataset.jpid]; if (!s) return;
  var txt = jpAskText(s).ja, ok = function(){ toast('<b>일본어 문장을 복사했어요</b><span>메모나 번역 앱에 붙여 넣어 쓸 수 있어요</span>'); };
  var fallback = function(){ var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) {} ta.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fallback);
  else fallback();
}
function pickStore(i){
  var st = storesOf(S.mapB), cur = st[i]; if (!cur) return; S.mapI = i;
  document.querySelectorAll('.sbtn').forEach(function(b){ b.classList.toggle('on', Number(b.dataset.ms) === i); });
  var f = document.getElementById('gmap'); if (f) { f.src = mapUrl(cur); f.title = cur.name + ' 위치 지도'; }
  document.getElementById('gaddr').textContent = cur.address;
  var gc = document.getElementById('gcopy'); if (gc) gc.dataset.copyaddr = cur.address;
  var gt = document.getElementById('gtel'); if (gt) { var th = telHref(cur); if (th) { gt.href = th; gt.hidden = false; } else { gt.hidden = true; } }
  document.getElementById('glink').href = gUrl(cur); document.getElementById('gbt').innerHTML = stBtns(cur);
}
function cmpRow(d, max){
  var kw = d.kr ? Math.max(3, d.krb / max * 100) : 0, jw = d.yen ? Math.max(3, d.jpc / max * 100) : 0;
  var right;
  if (d.both) right = d.save > 0 ? '<div class="p">' + Math.round(d.pct) + '<span class="pct-sym">%</span><small>절약</small></div><div class="t">' + fmt(d.save) + '원 아낌</div>' : '<div class="p" style="color:var(--n-ink)">' + Math.abs(Math.round(d.pct)) + '<span class="pct-sym">%</span><small style="color:var(--n-ink)">손해</small></div><div class="t">한국이 저렴</div>';
  else right = '<div class="t">' + (d.yen ? (d.official === 'jp' ? '국내 판매처 없음' : '한국가 확인 중') : '일본가 확인 중') + '</div>';
  var fv = /^#\/saved/.test(location.hash);
  return '<a class="cr' + (fv ? ' hasfav' : '') + '" href="' + itemHref(d.id) + '" data-item="' + d.id + '" style="position:relative">' + (fv ? favTag(d) : '') + '<span class="mi" style="background:' + iconBg(d.cat) + '">' + iconSvg(d.cat, 30) + '</span><div class="cm"><small>' + esc(d.brandLine) + '</small><strong class="nm">' + esc(itemTitle(d)) + '</strong>' + itemBadgesHtml(d) + '<div class="bars"><div class="bar2"><span>' + (d.kr ? krbLabel(d) : '한국가') + '</span><span class="trk"><i style="width:' + kw + '%;background:var(--ink)"></i></span><b>' + (d.kr ? fmt(d.krb) + '원' : (d.official === 'jp' ? '판매처 없음' : '확인 중')) + '</b></div><div class="bar2"><span>' + (d.yen ? jpcLabel(d) : '일본가') + '</span><span class="trk"><i style="width:' + jw + '%;background:var(--red)"></i></span><b style="color:var(--red-txt)">' + (d.yen ? fmt(d.jpc) + '원' : '확인 중') + '</b></div></div></div><div class="pc">' + right + '</div></a>';
}
var SR_SIDES = [
  ['전체', '전체'],
  ['jp', '일본이 저렴'],
  ['kr', '한국이 저렴'],
  ['near', '가격이 비슷'],
  ['jponly', '일본 전용']
];
function passSrSide(d, side){
  side = side || S.srSide;
  if (!side || side === '전체') return true;
  if (side === 'jp') return jpDeal(d);
  if (side === 'kr') return !!(d.both && priceSide(d.krb, d.jpc) === 'kr');
  if (side === 'near') return !!(d.both && priceSide(d.krb, d.jpc) === 'near');
  if (side === 'jponly') return d.official === 'jp';
  return true;
}
function passSearch(d){
  if (!passSrSide(d, S.srSide)) return false;
  if (S.srHideSo && soldOut(d)) return false;
  return passF(d);
}
function srFilterPicks(){
  var out = [];
  if (S.srSide !== '전체') {
    var sd = SR_SIDES.filter(function(x){ return x[0] === S.srSide; })[0];
    out.push(['side', sd ? sd[1] : S.srSide]);
  }
  if (S.cat !== '전체') out.push(['cat', S.cat]);
  if (S.pb !== '전체') out.push(['pb', S.pb]);
  if (S.srHideSo) out.push(['so', '일본 온라인 품절 제외']);
  return out;
}
function srFilterSheetHtml(r0, r){
  var chip = function(on, attr, t, muted){
    return '<button type="button" class="chip' + (on ? ' on' : '') + (muted && !on ? ' muted' : '') + '" aria-pressed="' + (!!on) + '" ' + attr + '>' + t + '</button>';
  };
  var sideHtml = SR_SIDES.map(function(x){
    var n = x[0] === '전체' ? r0.length : r0.filter(function(d){ return passSrSide(d, x[0]); }).length;
    return chip(S.srSide === x[0], 'data-srside="' + x[0] + '"', x[1] + (x[0] === '전체' ? '' : ' ' + n), n === 0);
  }).join('');
  var kgCur = kgOf(S.cat);
  var catHtml = chip(S.cat === '전체', 'data-srfc="전체"', '전체') + KG.map(function(g){
    var n = kindN(r0, g[0]);
    if (!n && g !== kgCur) return '';
    return chip(g === kgCur, 'data-srfc="' + g[0] + '"', g[0] + ' ' + n, false);
  }).join('');
  var subHtml = '';
  if (kgCur && kgCur[1].length > 1) {
    var subs = kgCur[1].map(function(c){
      var n = r0.filter(function(d){ return d.cat === c; }).length;
      return n || S.cat === c ? chip(S.cat === c, 'data-srfc="' + c + '"', c + ' ' + n, false) : '';
    }).join('');
    if (subs) subHtml = '<div class="srf-chips srf-sub" role="group" aria-label="' + kgCur[0] + ' 세부 종류">' + chip(S.cat === kgCur[0], 'data-srfc="' + kgCur[0] + '"', kgCur[0] + ' 전체', false) + subs + '</div>';
  }
  var pbHtml = PB.map(function(c){
    return chip(S.pb === c[0], 'data-srfp="' + c[0] + '"', c[0], false);
  }).join('');
  var applyTxt = r.length ? '상품 ' + r.length + '개 보기' : '조건에 맞는 상품 없음';
  return '<div class="srf-dim" data-act="srFilter" aria-hidden="true"></div>' +
    '<div class="srf-sheet" id="srFPanel" role="dialog" aria-modal="true" aria-label="검색 결과 필터">' +
      '<div class="srf-handle" aria-hidden="true"></div>' +
      '<div class="srf-hrow"><strong>필터</strong><button type="button" class="srf-x" data-act="srFilter" aria-label="필터 닫기">닫기 ×</button></div>' +
      '<div class="srf-body">' +
        '<div class="srf-sec"><h4>가격 비교</h4><div class="srf-chips" role="group" aria-label="가격 비교">' + sideHtml + '</div></div>' +
        '<div class="srf-sec"><h4>상품 종류</h4><div class="srf-chips" role="group" aria-label="상품 종류">' + catHtml + '</div>' + subHtml + '</div>' +
        '<div class="srf-sec"><h4>일본가 <small>면세 환급 후 기준</small></h4><div class="srf-chips" role="group" aria-label="일본가">' + pbHtml + '</div></div>' +
        '<div class="srf-sec"><h4>온라인 판매 상태</h4><label class="srf-chk"><input type="checkbox" data-srso="1"' + (S.srHideSo ? ' checked' : '') + '><span class="srf-cbox" aria-hidden="true">✓</span><span><b>일본 온라인 품절 제외</b><small>오프라인 매장 재고는 다를 수 있어요</small></span></label></div>' +
      '</div>' +
      '<div class="srf-foot"><button type="button" class="srf-reset" data-act="srClear">초기화</button><button type="button" class="srf-apply" data-act="srFilter">' + applyTxt + '</button></div>' +
    '</div>';
}
function searchPage(q, keepScroll){
  var prevSrfY = (app.querySelector('.srf-body') || {}).scrollTop || 0;
  S.q = q;
  var r0 = searchRes() || [], r = r0.filter(passSearch).sort(function(a, b){ return (b.both?1:0)-(a.both?1:0) || sortF(a, b); });
  var both = r.filter(function(d){ return d.both; }), win = both.filter(jpDeal);
  var nearN = both.filter(function(d){ return priceSide(d.krb, d.jpc) === 'near'; }).length, domesticN = both.filter(function(d){ return passSrSide(d, 'kr'); }).length; /* 필터 안의 「한국이 저렴」과 같은 기준으로 센다 */
  var keys = []; r.forEach(function(d){ if (keys.indexOf(d.brand) === -1) keys.push(d.brand); });
  var picks = srFilterPicks();
  var h = '<div class="wrap"><button type="button" class="back" data-back="1">← 뒤로</button>';
  h += fbar() + '<label class="search fsq" style="margin-top:12px"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#333333" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M16.5 16.5 L21 21"></path></svg><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">다시 검색</span><input id="q2" type="search" autocomplete="off" value="' + esc(q) + '"><button type="button" class="go" data-act="go2">다시 검색 →</button></label>';
  h += '<div class="sr-top"><h1><span class="x-p">‘<em>' + esc(q) + '</em>’ 가격 비교</span><span class="x-m">‘' + esc(q) + '’ <span class="ib">어디가 쌀까요?</span></span></h1></div>';
  if (!r0.length) {
    S.srFOpen = false;
    document.body.classList.remove('srf-lock');
    track('zero_result_search', {search_term: q});
    h += noSearchHtml(q, false) + '</div>';
    app.innerHTML = h; if (!keepScroll) window.scrollTo(0, 0); return;
  }
  track('search', {search_term: q, result_count: r.length});
  var allJpOnly = r.length > 0 && r.every(function(d){ return d.official === 'jp'; });
  var counts = [win.length ? '일본이 저렴 ' + win.length + '개' : '', domesticN ? '한국이 저렴 ' + domesticN + '개' : '', nearN ? '비슷한 가격 ' + nearN + '개' : ''].filter(Boolean);
  var fn = function(n){return r.length === 1 ? '' : n === r.length ? '모두 ' : r.length + '개 중 ' + n + '개는 ';};
  var fa = win.length ? '<b>' + fn(win.length) + '일본이</b> 더 싸요' : domesticN ? fn(domesticN) + '한국이 더 싸요' : nearN ? fn(nearN) + '가격이 비슷해요' : allJpOnly ? '일본에서만 파는 상품이에요' : '한국 가격은 아직 확인 중이에요';
  if (r.length) h += '<p class="fans x-m">' + fa + '</p>';
  h += fSide(S.srSide, 'data-srside', r0);
  if (picks.length) {
    h += '<p class="sr-line">전체 ' + r0.length + '개 중 <b>' + r.length + '개</b>' + (r.length && both.length && counts.length ? ' · ' + counts.join(' · ') : '') + '</p>';
  } else {
    h += '<p class="sr-line">상품 ' + r.length + '개' + (both.length ? (counts.length ? ' · ' + counts.join(' · ') : ' · 상품별 가격 출처를 확인해 주세요') : (allJpOnly ? ' · 국내 판매처 없음, 일본가만 안내' : ' · 한국가 확인 전이라 일본가만 안내')) + '</p>';
  }
  if (r.length && !both.length && !allJpOnly) h += '<div class="nokr-note"><span>국내 판매가 확인 전이라 일본가와 매장 위치만 먼저 안내해요.</span><a href="/#/report">한국가 제보하기 →</a></div>';
  var srSorts = [['pct', '절약률순'], ['amt', '절약 금액순'], ['low', '낮은 가격순']];
  var srCur = srSorts.some(function(x){ return x[0] === S.sort; }) ? S.sort : 'pct';
  var srCurT = srSorts.filter(function(x){ return x[0] === srCur; })[0][1];
  var fIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
  h += '<div class="rk-bar sr-bar' + (r0.length < 4 && !picks.length ? ' x-p' : '') + '">' +
    '<div class="seg rk-sseg" role="group" aria-label="정렬">' + srSorts.map(function(x){ return '<button type="button" data-sort="' + x[0] + '" aria-pressed="' + (x[0] === srCur) + '" class="' + (x[0] === srCur ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    fSort('data-sort', srSorts, srCur) + '<label class="rk-sort"><span aria-hidden="true">' + srCurT + '</span><select data-srsort="1" aria-label="정렬">' + srSorts.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === srCur ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
    '<button type="button" class="rk-fbtn' + (S.srFOpen ? ' open' : '') + '" data-act="srFilter" aria-expanded="' + (!!S.srFOpen) + '" aria-controls="srFPanel">' + fIcon + '<span class="fbt-t">필터</span>' + (picks.length ? ' <span class="rk-fcnt">' + picks.length + '</span>' : '') + '</button></div>';
  if (picks.length) {
    h += '<div class="rk-picks sr-picks" role="group" aria-label="고른 필터">' +
      picks.map(function(x){ return '<button type="button" class="rk-pick" data-srx="' + x[0] + '" aria-label="' + esc(x[1]) + ' 필터 지우기">' + esc(x[1]) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>'; }).join('') +
      '<button type="button" class="rk-clear" data-act="srClear">초기화</button></div>';
  }
  if (S.srFOpen) h += srFilterSheetHtml(r0, r);
  document.body.classList.toggle('srf-lock', !!S.srFOpen);
  if (!r.length) {
    h += '<div class="sr-fempty"><h2>선택한 조건에 맞는 상품이 없어요.</h2><p>‘' + esc(q) + '’ 검색 결과는 <b>' + r0.length + '개</b>가 있어요. 가격 비교나 상품 종류를 바꿔 보세요.</p><div class="sr-fempty-acts"><button type="button" class="srf-apply" data-act="srFilterOpen">필터 수정하기</button><button type="button" class="srf-reset" data-act="srClear">전체 ' + r0.length + '개 보기</button></div></div></div>';
    app.innerHTML = h;
    var sb1 = app.querySelector('.srf-body'); if (sb1 && prevSrfY) sb1.scrollTop = prevSrfY;
    if (!keepScroll) window.scrollTo(0, 0); return;
  }
  h += jpNote(r.slice(0, S.srN)) + '<div class="grid bp-grid x-p">' + r.slice(0, S.srN).map(cardBrandItem).join('') + '</div>' + frows(r.slice(0, S.srN)) + (r.length > S.srN ? '<button type="button" class="more" data-act="srMore">' + (r.length - S.srN) + '개 더 보기</button>' : '');
  h += '<section class="blk fst" id="buy" style="padding-top:48px"><button type="button" class="aq x-m" data-aq="store" aria-expanded="false"><b>일본 어디서 사요?</b></button><div class="sh"><span class="no">STORE MAP</span><h2>일본 취급 매장</h2></div><p class="lead">검색한 브랜드를 파는 직영점과 취급 편집샵이에요. 찾는 상품이 있는지 가기 전에 매장에 물어보세요.</p><div id="mapsec">' + mapSection(keys) + '</div></section>';
  h += '</div>';
  S.mapKeys = keys;
  app.innerHTML = h;
  var sb2 = app.querySelector('.srf-body'); if (sb2 && prevSrfY) sb2.scrollTop = prevSrfY;
  if (!keepScroll) window.scrollTo(0, 0);
}
function secTabs(k){
  if (['ranking','jponly','brands'].indexOf(k) < 0) return '';
  return '<nav class="sectabs" aria-label="상품 보기 방식">' + [['ranking','절약률 순위'],['jponly','일본에서만'],['brands','브랜드']].map(function(x){ return '<a href="/#/' + x[0] + '"' + (x[0] === k ? ' class="on" aria-current="page"' : '') + '>' + x[1] + '</a>'; }).join('') + '</nav>';
}
function legalPage(k){
  var L = LEGAL || {};
  app.innerHTML = '<div class="wrap legal"><button type="button" class="back" data-back="1">← 뒤로</button><div class="ltabs"><a href="#/privacy" class="' + (k === 'privacy' ? 'on' : '') + '">개인정보처리방침</a><a href="#/terms" class="' + (k === 'terms' ? 'on' : '') + '">이용약관</a></div>' + (L[k] || '<p>준비 중이에요.</p>') + '</div>';
  window.scrollTo(0, 0);
}
var RP = {kind:'missing_item', brand:'', item_name:'', code:'', item_key:'', done:false, busy:false};
function openReport(init){
  RP = Object.assign({kind:'missing_item', brand:'', item_name:'', code:'', item_key:'', done:false, busy:false}, init || {});
  if (location.pathname === '/' && location.hash === '#/report') reportPage(); else goHash('#/report');
}
function reportPage(){
  var kinds = [['missing_item','없는 상품 추가 요청'],['price_fix','한국가·일본가 수정'],['store_fix','일본 매장 정보 수정'],['other','기타 의견']];
  var h = '<div class="wrap"><button type="button" class="back" data-back="1">← 뒤로</button>';
  h += '<div class="st-top"><div><span class="no" style="display:block;font-family:var(--font-system);font-size:var(--t-footnote);line-height:var(--t-footnote-lh);font-weight:600;letter-spacing:.16em;color:var(--n-3)">REPORT · 상품·가격 제보</span><h1 class="disp">없는 상품 · 가격 제보하기</h1></div></div>';
  h += '<p class="lead">찾는 일본 브랜드나 모델명이 없거나, 가격이 달라졌다면 알려 주세요. 로그인 없이도 10초 만에 제보할 수 있고, 공식 출처 확인 후 사이트에 반영해요.</p>';
  if (RP.done) {
    h += '<div class="rp-box"><div class="rp-done"><h2>제보가 접수됐어요!</h2><p>알려 주신 브랜드·상품의 공식 일본가와 한국가를 확인한 뒤 빠르게 반영할게요. 고맙습니다.</p><button type="button" class="st-cta" style="border:0;cursor:pointer" data-rpnew="1">다른 상품 또 제보하기</button></div></div></div>';
    app.innerHTML = h; window.scrollTo(0, 0); return;
  }
  h += '<form class="rp-box" id="rpForm" novalidate>' +
    '<div class="rp-kinds" role="radiogroup" aria-label="제보 유형">' + kinds.map(function(k){ return '<label><input type="radio" name="kind" value="' + k[0] + '"' + (RP.kind === k[0] ? ' checked' : '') + '><span>' + k[1] + '</span></label>'; }).join('') + '</div>' +
    '<div class="hp-fld" aria-hidden="true"><label>웹사이트<input type="text" name="hp" tabindex="-1" autocomplete="off"></label></div>' +
    '<div class="g2"><div class="fg"><label for="rpBrand">브랜드명 <small>(필수)</small></label><input id="rpBrand" name="brand" type="text" maxlength="80" required placeholder="예: 오어슬로우, AURALEE, 포터" value="' + esc(RP.brand) + '"></div>' +
    '<div class="fg"><label for="rpCode">품번 / 모델명 <small>(선택)</small></label><input id="rpCode" name="code" type="text" maxlength="80" placeholder="예: 01-1050-84, 1108" value="' + esc(RP.code) + '"></div></div>' +
    '<div class="fg"><label for="rpName">상품명 <small>(필수)</small></label><input id="rpName" name="item_name" type="text" maxlength="160" required placeholder="예: 105 스탠다드 셀비지 데님" value="' + esc(RP.item_name) + '"></div>' +
    '<div class="g2"><div class="fg"><label for="rpYen">일본 정가 · 엔 <small>(선택 · 세금 포함)</small></label><input id="rpYen" name="jp_yen" type="number" min="0" max="50000000" inputmode="numeric" placeholder="예: 32780"></div>' +
    '<div class="fg"><label for="rpKr">한국 판매가 · 원 <small>(선택)</small></label><input id="rpKr" name="kr_won" type="number" min="0" max="500000000" inputmode="numeric" placeholder="예: 391000"></div></div>' +
    '<div class="fg"><label for="rpUrl">확인한 공식 페이지 링크 <small>(선택)</small></label><input id="rpUrl" name="source_url" type="url" maxlength="500" placeholder="https://..."></div>' +
    '<div class="fg"><label for="rpNote">추가 메모 <small>(선택 · 매장명, 색상, 사이즈 등)</small></label><textarea id="rpNote" name="note" rows="3" maxlength="1000" placeholder="추가로 알려 주실 내용이 있다면 적어 주세요."></textarea></div>' +
    '<button type="submit" class="rp-sub">제보 보내기</button><p class="rp-msg" id="rpMsg" role="status"></p></form></div>';
  app.innerHTML = h; window.scrollTo(0, 0);
}
/* ---- 상품 사진 (출처·원본 링크 표기, 실구매 후기·공식 API 사진 우선 표시) ---- */
var ALLOW_SHOP_PHOTO = true;
var ALLOWED_PHOTO_SHOPS = {};
var RK_API_ON = true;
var RKC = {}, RKQ = [], RKbusy = false, RKoff = false;
function RKon(){ return !RKoff && !!(BE && BE.mode === 'sb' && BE.sb); }
function rkGet(k){ var c = RKC[k]; if (!c) return null; return c; }
function rkLoadAll(){
  if (!RKon()) return Promise.resolve();
  return BE.sb.from('product_photos').select('item_key,img,url,shop,source,checked_at').limit(5000).then(function(r){
    if (r.error) { if (/product_photos|relation|PGRST205|schema cache/i.test(String(r.error.message))) RKoff = true; return; }
    (r.data || []).forEach(function(x){ RKC[x.item_key] = x.img ? {img:x.img, url:x.url, shop:x.shop || '', source:x.source || 'yahoo'} : {none:1}; });
    paintPhotos();
  }, function(){});
}
function rkWant(k, front){ if (!RK_API_ON || !RKon() || RKC[k] || RKQ.indexOf(k) >= 0) return; if (front) RKQ.unshift(k); else RKQ.push(k); rkPump(); }
function rkPump(){
  if (RKbusy || !RKQ.length || !RKon()) return; RKbusy = true;
  var k = RKQ.shift(), d = ALL.filter(function(x){ return ckey(x) === k; })[0];
  if (!d) { RKbusy = false; return rkPump(); }
  BE.sb.functions.invoke('product-photo', {body:{key:k, brand:d.brand, code:d.code}}).then(function(r){
    if (r.error) { var st = r.error.context && r.error.context.status; if (st === 404 || st === 401 || st === 500) RKoff = true; return; }
    var x = r.data || {};
    if (x.configured === false) { RKoff = true; return; }
    RKC[k] = x.img ? {img:x.img, url:x.url, shop:x.shop || '', source:x.source || 'yahoo'} : {none:1}; paintPhotos();
  }, function(){ RKoff = true; }).then(function(){ setTimeout(function(){ RKbusy = false; rkPump(); }, 450); });
}
function savedPage(){
  var L = FAV.map(function(k){ return ALL.filter(function(d){ return ckey(d) === k; })[0]; }).filter(Boolean);
  var r = L.filter(passF).sort(function(a, b){ return (b.both?1:0)-(a.both?1:0) || sortF(a, b); });
  var max = r.reduce(function(m,d){ return Math.max(m, d.kr || 0, d.jpc || 0); }, 1);
  var sv = L.filter(function(d){ return d.both && d.save > 0; }).reduce(function(a, d){ return a + d.save; }, 0);
  var h = '<div class="wrap"><button type="button" class="back" data-back="1">← 뒤로</button><div class="sr-top"><h1>관심 상품</h1></div>';
  if (!L.length) { h += '<div class="empty" style="margin-top:18px">아직 저장한 상품이 없어요. 상품 사진 오른쪽 위의 하트를 누르면 여기에 모여요.<a class="chip" href="#/ranking" style="text-decoration:none">절약률 순위 보러 가기</a></div></div>'; app.innerHTML = h; window.scrollTo(0, 0); return; }
  h += '<div class="sv-top"><div class="sr-sum" style="margin:0"><span>저장 ' + L.length + '개</span>' + (sv ? '<span class="r">모두 일본에서 사면 ' + fmt(sv) + '원 절약</span>' : '') + '</div><button type="button" class="chip on" data-act="favAll">모두 내 여행에 담기</button></div>';
  h += '<div class="toolbar" style="margin-bottom:4px">' + sortSeg() + '</div>' + filterBar(L);
  h += r.length ? jpNote(r) + '<div class="grid bp-grid">' + r.map(cardBrandItem).join('') + '</div>' : '<div class="empty" style="margin-top:14px">필터에 맞는 상품이 없어요. <button type="button" class="chip" data-act="freset">필터 지우기</button></div>';
  h += '<p class="note">관심 상품은 이 기기의 브라우저에 저장돼요. 다른 기기에서는 따로 저장해야 해요.</p></div>';
  app.innerHTML = h; window.scrollTo(0, 0);
}
function tabState(){
  var pid = pathItemId(), bsl = pathBrandSlug();
  var h = (pid != null || bsl != null) ? '' : location.hash;
  var k = pid != null || pathRead() != null ? '' : (bsl != null || /^#\/b\//.test(location.hash) ? 'brands' : (/^#\/(saved|trip)/.test(h) ? 'trip' : ((h.match(/^#\/(ranking|jponly|guide|stores|brands)/) || [])[1] || (/^#\/?$|^$/.test(h) ? 'home' : ''))));
  document.querySelectorAll('.tabbar a').forEach(function(a){ var on = a.dataset.tab === (bsl != null || /^#\/(b|search|korea)\b/.test(h) ? 'home' : k === 'jponly' || k === 'brands' ? 'ranking' : k); a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.querySelectorAll('nav.menu a').forEach(function(a){
    var href = (a.getAttribute('href') || '').replace(/^\/(?=#\/)/, '');
    var on = !!(k && href === '#/' + k);
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.body.classList.toggle('pg-home', pid == null && bsl == null && pathRead() == null && (k === 'home' || h === ''));
}
function setSeo(title, desc, canonPath){
  document.title = title ? title + ' — 키라키라' : '일본 편집샵 브랜드 가격 비교 — 키라키라';
  var md = document.querySelector('meta[name="description"]');
  if (md && desc) md.setAttribute('content', desc);
  var ogT = document.querySelector('meta[property="og:title"]'); if (ogT) ogT.setAttribute('content', document.title);
  var twT = document.querySelector('meta[name="twitter:title"]'); if (twT) twT.setAttribute('content', document.title);
  var baseUrl = 'https://kirakira-jp.shop';
  var cUrl = baseUrl + (canonPath || (pathItemId() != null ? '/p/' + pathItemId() + '/' : (pathBrandSlug() != null ? '/b/' + pathBrandSlug() + '/' : '/')));
  var can = document.querySelector('link[rel="canonical"]'); if (can) can.setAttribute('href', cUrl);
  var ogU = document.querySelector('meta[property="og:url"]'); if (ogU) ogU.setAttribute('content', cUrl);
  track('page_view', {page_title: document.title, page_path: location.pathname + (location.hash || '')});
}
function shareItem(id){
  var s = ALL[id]; if (!s) return;
  var base = /^https?:$/.test(location.protocol) ? location.origin : 'https://kirakira-jp.shop';
  var url = base + '/p/' + s.id + '/';
  var ttl = s.ko + ' ' + nameOf(s) + (jpDeal(s) ? (needsBundle(s) ? ' · 합산 면세 시 ' : ' · 일본에서 ') + Math.round(s.pct) + '% 절약' : ' — 일본 면세가 비교');
  var txt = jpDeal(s) ? '한국 ' + fmt(s.krb) + '원 → 일본 ' + fmt(s.jpc) + '원 (' + jpSubShort(s) + ', ' + fmt(s.save) + '원 절약)' : '키라키라(KIRAKIRA)에서 일본 면세 환급가 확인하기';
  track('share_item', {item_id: ckey(s), brand: s.brand});
  shareOut(ttl, txt, url, '카톡에 붙여넣으면 상품 절약률 카드가 떠요.');
}
/* 손가락으로 쓰는 기기는 보내기 창(카카오톡 포함)을, 컴퓨터는 링크 복사를 쓴다 */
function shareOut(ttl, txt, url, tip){
  if (navigator.share && window.matchMedia && matchMedia('(pointer: coarse)').matches) {
    navigator.share({title: ttl, text: txt, url: url}).catch(function(){});
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(function(){ toast('<b>공유 링크를 복사했어요</b><span>' + esc(tip) + '</span>'); }, function(){ toast('<b>링크 복사</b><span>' + esc(url) + '</span>'); });
  } else {
    copyAddr(url);
  }
}
/* 쇼핑 리스트 보내기. 주소에는 상품 번호만 들어간다(/l/#298-400). # 뒤는 서버로 전해지지 않는다 */
function shareCart(){
  var c = cartSummary(), its = c.its.slice(0, 60); if (!its.length) return;
  var url = (/^https?:$/.test(location.protocol) ? location.origin : 'https://kirakira-jp.shop') + '/l/#' + its.map(function(d){ return d.id; }).join('-');
  track('share_list', {items: its.length});
  shareOut((innerWidth <= 760 ? '일본에서 살 상품 ' : '일본 쇼핑 리스트 ') + its.length + '개', its[0].ko + ' ' + itemTitle(its[0]) + (its.length > 1 ? ' 외 ' + (its.length - 1) + '개' : '') + (c.nKr && c.kr > c.jp ? ' · 한국보다 ' + fmt(c.kr - c.jp) + '원 저렴' : ''), url, '카톡에 붙여넣으면 친구가 같은 ' + (innerWidth <= 760 ? '상품을' : '리스트를') + ' 볼 수 있어요.');
}
function listItems(){
  var seen = {};
  return location.hash.replace(/^#/, '').split('-').filter(function(x){ return /^\d{1,5}$/.test(x) && !seen[x] && (seen[x] = 1); }).slice(0, 60).map(function(x){ return ALL[Number(x)]; }).filter(function(d){ return d && d.yen; });
}
/* 글 속 상품: 지금도 일본이 싸고 가격이 오래되지 않은 것만, 많이 아끼는 순서로 */
function readItems(p){ return (p.items || []).map(function(i){ return ALL[i]; }).filter(function(d){ return d && fairCmp(d) && d.save > 0; }).sort(function(a, b){ return (soldOut(a) - soldOut(b)) || (b.pct - a.pct); }); }
function readPage(p){
  var its = readItems(p), more = its.length ? jpNote(its) + '<div class="grid bp-grid x-p">' + its.map(function(d){ return cardBrandItem(d); }).join('') + '</div>' + frows(its) + '<p class="note">가격은 확인할 때마다 이 글에도 함께 바뀌어요. 확인한 날짜는 상품을 누르면 볼 수 있어요.</p>' : '<p class="note">지금 가격을 다시 확인하고 있어요.</p>';
  var b = String(p.body).split('{{items}}');
  app.innerHTML = '<div class="wrap rdpg"><article><header class="rd-h"><span class="rd-k">읽을거리</span><h1>' + esc(p.title) + '</h1><p class="rd-m">' + esc(dt(p.date)) + ' · 키라키라 운영자</p></header><div class="rd-b">' + b[0] + '</div>' + (b.length > 1 ? '<div class="rd-i">' + more + '</div><div class="rd-b">' + b[1] + '</div>' : '') +
    '<div class="rd-a"><a class="ls-pri" href="/#/ranking">절약률 순위 보기</a><button type="button" class="chip" data-shareread="' + esc(p.slug) + '">글 공유하기</button></div></article></div>';
}
/* 첫 화면의 글 소개: 상품 사진 세 장과 제목 */
function readHome(){
  var p = POSTS[0]; if (!p) return '';
  var pics = readItems(p).filter(function(d){ return d.ph && (ALLOW_SHOP_PHOTO || (d.phs && ALLOWED_PHOTO_SHOPS[d.phs])); }).slice(0, 3);
  return '<section class="blk rdh"><div class="wrap"><a class="rd-c" href="/read/' + esc(p.slug) + '/"><span class="rd-t"><span class="rd-k">읽을거리</span><b>' + esc(p.title) + '</b><span class="rd-d">' + esc(p.desc) + '</span><span class="rd-go">글 읽기 <span aria-hidden="true">→</span></span></span>' +
    (pics.length === 3 ? '<span class="rd-p" aria-hidden="true">' + pics.map(function(d){ return '<span class="thumb" data-rk="' + esc(ckey(d)) + '" data-cat="' + esc(d.it || '') + '" data-edge="1"></span>'; }).join('') + '</span>' : '') + '</a></div></section>';
}
document.addEventListener('click', function(e){
  var b = e.target.closest('[data-shareread]'); if (!b) return;
  var p = POSTS.filter(function(x){ return x.slug === b.dataset.shareread; })[0]; if (!p) return;
  track('share_read', {slug: p.slug});
  shareOut(p.title, p.desc, (/^https?:$/.test(location.protocol) ? location.origin : 'https://kirakira-jp.shop') + '/read/' + p.slug + '/', '블로그나 카톡에 붙여넣으면 돼요.');
});
function listCta(its){
  var left = its.filter(function(d){ return CART.indexOf(ckey(d)) < 0; }).length;
  return left ? '<button type="button" class="ls-pri" data-listadd="1">' + (left < its.length ? '나머지 ' + left + '개도 ' : '') + myR() + '에 담기</button>'
    : '<span class="ls-in">모두 ' + myR() + '에 있어요</span><a class="ls-pri" href="#/trip">' + myR() + ' 보기</a>';
}
function listPage(){
  var its = listItems();
  if (!its.length) {
    app.innerHTML = '<div class="wrap trippg lspg"><div class="tp-empty"><p>리스트에 담긴 상품을 찾지 못했어요. 링크가 끝까지 복사되었는지 확인해 주세요.</p><a href="#/ranking">순위에서 상품 보기 →</a></div></div>';
    return;
  }
  var c = cartSummary(its), dif = c.kr - c.jp;
  S.zbL = its;
  app.innerHTML = '<div class="wrap trippg lspg"><div class="ls-top"><h1><span class="x-p">친구가 보낸 일본 쇼핑 리스트</span><span class="x-m">친구가 일본에서 <span class="ib">살 상품이에요</span></span></h1><p class="lead">상품 ' + its.length + '개의 지금 가격이에요. 마음에 들면 ' + '내 여행에 담아 두세요.</p>' +
    (c.nKr ? '<dl class="ls-sum"><div><dt>한국에서 사면</dt><dd>' + fmt(c.kr) + '원</dd></div><div><dt>일본에서 사면<small>' + (c.hasSmall ? '단독 면세 불가 상품은 세금 포함' : '면세 환급 후') + '</small></dt><dd>' + fmt(c.jp) + '원</dd></div>' + (dif > 0 ? '<div class="got"><dt>아끼는 금액</dt><dd>' + fmt(dif) + '원</dd></div>' : '') + '</dl>' +
      '<p class="note">' + (c.nKr < its.length ? '한국가가 있는 상품 ' + c.nKr + '개만 더한 값이에요. ' : '') + (c.c.over ? '모두 한 사람이 사면 입국 면세 한도 ' + (innerWidth <= 760 ? '800달러를' : '$800를') + ' 넘어 세금이 붙을 수 있어요.' : c.c.noUsd ? '' : '한 사람이 모두 사도 입국 면세 한도 $800 안이에요.') + '</p>' : '') +
    '<div class="ls-act" id="lsAct">' + listCta(its) + '</div></div>' +
    '<section class="tp-sec"><div class="tp-h"><h2>리스트 상품</h2><span>' + its.length + '개</span></div>' + jpNote(its) + '<div class="grid bp-grid x-p">' + its.map(function(d){ return cardBrandItem(d); }).join('') + '</div>' + frows(its) + '</section>' +
    '<section class="tp-sec">' + zoneBox(its) + '</section>' +
    '<section class="tp-sec ls-hi"><div><h2>키라키라가 처음이신가요?</h2><p>일본 브랜드 옷과 가방을 일본에서 사면 한국보다 얼마나 아끼는지 비교해 드려요.</p></div><button type="button" class="chip" data-guide="1">사용 방법 보기</button></section></div>';
}
document.addEventListener('click', function(e){
  if (e.target.closest('[data-sharecart]')) return shareCart();
  if (!e.target.closest('[data-listadd]')) return;
  var its = listItems(), n = 0;
  its.forEach(function(d){ var k = ckey(d); if (CART.indexOf(k) < 0) { CART.push(k); n++; } });
  if (n) { saveCart(); track('list_add', {items: n}); toast('<b>' + n + '개를 담았어요</b><span>「' + '내 여행」에서 매장과 세금까지 볼 수 있어요.</span>'); }
  var a = document.getElementById('lsAct'); if (a) { a.innerHTML = listCta(its); var f = a.querySelector('a'); if (f) f.focus({preventScroll: true}); }
});
function route(ev){
  UNDO = null;
  // 예전 /#/item/번호, /#/b/slug 주소로 들어온 경우 공식 주소로 정리
  var hm = location.hash.match(/^#\/item\/(\d+)$/);
  if (hm && IS_WEB) {
    try { history.replaceState(null, '', '/p/' + hm[1] + '/'); } catch (e) {}
  }
  var hbm = location.hash.match(/^#\/b\/([^\/]+)\/?$/);
  if (hbm && IS_WEB) {
    try { history.replaceState(null, '', '/b/' + hbm[1].toLowerCase() + '/'); } catch (e) {}
  }
  var rk = routeKey();
  if (ev && (ev.type === 'hashchange' || ev.type === 'popstate') && S.lastRenderedKey === rk) return;
  if (S.curKey !== rk) {
    /* 상품 화면을 떠날 때 펼친 줄과 보던 위치를 적어 두고, 뒤로 와서 같은 화면이면 되살린다 */
    var FS = S.itSt || (S.itSt = {});
    if (S.curKey && isItemKey(S.curKey)) FS[S.navDepth || 0] = {k: S.curKey, f: openFoldNames(), y: S.lastY == null ? window.scrollY : S.lastY};
    if (S.curKey && !isItemKey(S.curKey) && isItemKey(rk)) saveListState(S.curKey);
    /* 이 화면이 사이트 안에서 몇 번째인지 방문 기록에 적어 둔다. 0이면 처음 들어온 화면이라 뒤로 갈 곳이 없다 */
    var nd = history.state && history.state.kkN;
    if (nd == null) { nd = S.curKey == null ? 0 : (S.navDepth || 0) + 1; try { history.replaceState({kkN: nd}, ''); } catch (e) {} }
    if (ev && ev.type === 'popstate' && isItemKey(rk) && FS[nd] && FS[nd].k === rk) S.restoreFolds = FS[nd];
    S.navDepth = nd;
    S.prevKey = S.curKey; S.curKey = rk;
  }
  S.lastRenderedKey = rk;
  tabState();
  document.body.classList.remove('srf-lock');
  if (!/^#\/search\//.test(rk)) S.srFOpen = false;
  if (!/^(\/b\/|#\/b\/)/.test(rk)) S.bpFOpen = false;
  if (rk !== '#/ranking') S.rkFOpen = false;
  if (!/^#\/stores/.test(rk) && !isItemKey(rk)) S.stHash = ''; /* 매장 지도를 떠나면 검색어와 고른 매장을 처음으로 */
  var pid = pathItemId();
  if (pid != null) {
    var pit = ALL[pid];
    if (pit) setSeo(pit.ko + ' ' + nameOf(pit) + ' 일본 가격 비교', pit.ko + ' ' + nameOf(pit) + (codeOf(pit) ? ' (' + codeOf(pit) + ')' : '') + '의 한국 판매가와 일본 면세 환급가를 비교합니다.', '/p/' + pid + '/');
    else setSeo('상품을 찾을 수 없어요', '', '/p/' + pid + '/');
    return detail(pid);
  }
  if (/^\/p\/.+/.test(location.pathname)) {
    setSeo('상품을 찾을 수 없어요');
    return notFoundPage('item', location.pathname.replace(/^\/p\/|\/$/g, ''));
  }
  var restored = popListState(rk);
  function restoreMobileList(){
    if (innerWidth <= 760 && restored.mobileOpen) {
      var open = restored.mobileOpen;
      if (open.indexOf('map') !== -1) {
        var toggle = app.querySelector('[data-mapview]');
        if (toggle && toggle.getAttribute('aria-expanded') === 'false') toggle.click();
      }
      app.querySelectorAll('#taxPlan,.stop-list').forEach(function(el){el.open = open.indexOf(el.id || 'stops') !== -1;});
    }
    window.scrollTo({top: restored.y,behavior:'instant'});
  }
  if (location.hash === '#/korea') {
    setSeo('한국에서 더 저렴한 상품', '국내 판매가와 일본 면세 환급 후 가격을 비교해요.', '/#/korea');
    app.innerHTML = koreaSection(true);
    window.scrollTo({top:restored ? restored.y : 0,behavior:'instant'}); return;
  }
  var bsl = pathBrandSlug() || (hbm ? hbm[1].toLowerCase() : null);
  if (bsl != null) {
    var bb = BSLUG[bsl];
    if (!bb) {
      setSeo('브랜드를 찾을 수 없어요', '', '/b/' + bsl + '/');
      return notFoundPage('page', '/b/' + bsl + '/');
    }
    if (!restored && S.bpSlug !== bsl) {
      S.bpSlug = bsl; S.bpCat = '전체'; S.bpSort = 'pct'; S.bpSide = '전체'; S.bpPb = '전체'; S.bpHideSo = false; S.bpFOpen = false; S.bpN = 24; S.mapB = '#' + bb.key; S.mapI = 0;
    } else if (!S.bpSlug) {
      S.bpSlug = bsl; S.bpFOpen = false; S.mapB = '#' + bb.key; S.mapI = 0;
    } else {
      S.bpFOpen = false;
    }
    var bItems = ALL.filter(function(d){ return d.brand === bb.key; });
    var bPcts = bItems.filter(fairCmp).map(function(d){ return d.pct; });
    var bAvg = bPcts.length ? Math.round(bPcts.reduce(function(a, x){ return a + x; }, 0) / bPcts.length) : null;
    var bTitle = bAvg !== null && bAvg > 0 ? bb.ko + ' (' + bb.key + ') 일본 면세가 비교 · 평균 ' + bAvg + '% 절약' : bb.ko + ' (' + bb.key + ') 일본 면세 환급가 및 매장 안내';
    setSeo(bTitle, bb.ko + '(' + bb.key + ') 상품 ' + bItems.length + '개의 한국 판매가와 일본 면세 환급가 및 일본 매장 안내.', '/b/' + bsl + '/');
    brandPage(bb, !!restored);
    if (restored) window.scrollTo({top: restored.y, behavior: 'instant'});
    return;
  }
  if (pathList()) { setSeo(innerWidth <= 760 ? '친구가 일본에서 살 상품' : '친구가 보낸 일본 쇼핑 리스트', '', '/l/'); listPage(); window.scrollTo(0, restored ? restored.y : 0); return; }
  if (pathRead() != null) {
    var po = POSTS.filter(function(x){ return x.slug === pathRead(); })[0];
    if (!po) { setSeo('페이지를 찾을 수 없어요'); return notFoundPage('page', location.pathname); }
    setSeo(po.title, po.desc, '/read/' + po.slug + '/');
    readPage(po); window.scrollTo(0, restored ? restored.y : 0); return;
  }
  if (/^\/b\/.+/.test(location.pathname)) {
    setSeo('브랜드를 찾을 수 없어요');
    return notFoundPage('page', location.pathname);
  }
  if (/^#\/me/.test(location.hash)) { setSeo('내 절약 금액', '카카오 로그인 후 후기를 남기면 내가 아낀 일본 쇼핑 금액이 쌓입니다.'); return mePage(); }
  if (/^#\/report/.test(location.hash)) { setSeo('상품·가격 제보하기', '찾는 일본 편집샵 브랜드나 변경된 가격을 제보해 주세요.'); return reportPage(); }
  if (/^#\/stores/.test(location.hash)) { var sa = stAt(), sc = sa.c ? SM.cities[sa.c].ko + ' ' : '일본 '; setSeo(sc + '편집샵·직영점 지도', sc + '편집샵과 직영점 매장을 동네별로 나눠 지도에서 찾아보세요.'); storesPage(); if (restored) restoreMobileList(); return; }
  if (/^#\/(saved|trip)/.test(location.hash)) { setSeo('내 여행', '쇼핑 리스트, 관심 상품, 출국·귀국 체크리스트를 한곳에서 봅니다.'); if (!restored) S.fvOpen = /^#\/saved/.test(location.hash); tripPage(); if (restored) restoreMobileList(); else if (/^#\/saved/.test(location.hash)) { var tf = document.getElementById('tpFav'); if (tf) tf.scrollIntoView(); } else window.scrollTo(0, 0); return; }
  var lg = location.hash.match(/^#\/(privacy|terms)/); if (lg) { setSeo(lg[1] === 'privacy' ? '개인정보처리방침' : '이용약관'); return legalPage(lg[1]); }
  var m = location.hash.match(/^#\/item\/(\d+)$/);
  if (m) {
    var it = ALL[Number(m[1])];
    if (it) setSeo(it.ko + ' ' + nameOf(it) + ' 일본 가격 비교', it.ko + ' ' + nameOf(it) + (codeOf(it) ? ' (' + codeOf(it) + ')' : '') + '의 한국 판매가와 일본 면세 환급가를 비교합니다.', '/p/' + m[1] + '/');
    return detail(Number(m[1]));
  }
  if (/^#\/item\//.test(location.hash)) { setSeo('상품을 찾을 수 없어요'); return notFoundPage('item', location.hash.replace(/^#\/item\//, '')); }
  var sq = location.hash.match(/^#\/search\/(.+)$/);
  if (sq) { if (!restored) { S.cat = '전체'; S.pb = '전체'; S.srSide = '전체'; S.srHideSo = false; S.srFOpen = false; S.srN = 12; S.mapB = null; S.mapI = 0; } else { S.srFOpen = false; } var qq; try { qq = decodeURIComponent(sq[1]); } catch(e) { qq = sq[1]; } setSeo('‘' + qq + '’ 가격 비교', qq + ' 상품의 한국 판매가와 일본 면세 환급가 비교 및 일본 매장 지도.'); searchPage(qq, !!restored); if (restored) window.scrollTo({top: restored.y, behavior: 'instant'}); return; }
  var sec = (location.hash.match(/^#\/(ranking|jponly|brands|guide)$/) || [])[1];
  if (location.hash && !/^#\/?$/.test(location.hash) && !sec) {
    setSeo('페이지를 찾을 수 없어요');
    return notFoundPage('page', location.hash);
  }
  var secTitles = {ranking:'절약률 순위', jponly:'일본에서만 구할 수 있는 상품', brands:'등록된 일본 브랜드', guide:'2026 일본 면세 안내'};
  setSeo(sec ? secTitles[sec] : '', '일본 편집샵 브랜드 ' + PJ.brands.length + '곳, ' + ALL.length + '개 상품의 한국 가격과 일본 면세 환급가를 비교합니다.');
  home(restored ? null : sec);
  if (restored) window.scrollTo({top: restored.y, behavior: 'instant'});
}
document.addEventListener('click', function(e){
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  var a = e.target.closest('a[href]');
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
  if (a.closest('[data-fav]') || a.dataset.reportitem != null || a.dataset.item != null || a.dataset.brandlink != null || a.dataset.lb != null || a.dataset.bt != null || a.dataset.brandgo != null || a.dataset.cx != null) return;
  var href = a.getAttribute('href') || '';
  if (href === '/' || href === '#/' || href === '/#/') {
    e.preventDefault();
    goHash('#/');
    return;
  }
  var bHref = href.match(/^\/b\/([^\/]+)\/?$/);
  if (bHref) {
    e.preventDefault();
    goBrand(bHref[1]);
    return;
  }
  if (/^\/?#\//.test(href)) {
    e.preventDefault();
    goHash(href.replace(/^\/(?=#\/)/, ''));
  }
});
app.addEventListener('click', function(e){
  var rpi = e.target.closest('[data-reportitem]');
  if (rpi) { e.preventDefault(); var it0 = ALL[Number(rpi.dataset.reportitem)]; if (it0) openReport({kind:'price_fix', brand:it0.brand, item_name:it0.name, code:codeOf(it0), item_key:ckey(it0)}); return; }
  var plain = !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;
  if (plain) {
    if (e.target.closest('.hprev .morebtn')) {
      S.sort = S.homeSort || 'pct'; S.view = 'item'; S.cat = S.pb = S.brand = '전체';
      S.gap = S.rkFOpen = S.showOld = false; S.hideSo = true; S.rankN = 8;
    }
    if (e.target.closest('.home-jp-link')) S.jpB = '전체';
    var ia = e.target.closest('a[data-item]');
    if (ia) { e.preventDefault(); goItem(Number(ia.dataset.item)); return; }
    var bl = e.target.closest('a[data-brandlink]');
    if (bl) { e.preventDefault(); goBrand(bl.dataset.brandlink); return; }
    var lba = e.target.closest('a[data-lb]');
    if (lba) { e.preventDefault(); goBrand(lba.dataset.lb); return; }
    var bta = e.target.closest('a[data-bt]');
    if (bta) { e.preventDefault(); goBrand(bta.dataset.bt); return; }
    var bga = e.target.closest('a[data-brandgo]');
    if (bga) { e.preventDefault(); goBrand(bga.dataset.brandgo); return; }
  }
  if (e.target.closest('.srf-dim')) {
    var yDim = window.scrollY;
    if (S.srFOpen) { S.srFOpen = false; searchPage(S.q, true); }
    else if (S.bpFOpen) { S.bpFOpen = false; var bDim = BSLUG[S.bpSlug]; if (bDim) brandPage(bDim, true); }
    else if (S.rkFOpen) { S.rkFOpen = false; home(); }
    window.scrollTo({top: yDim, behavior: 'instant'}); return;
  }
  var t = e.target.closest('button'); if (!t) return;
  var d = t.dataset;
  if (d.back) { if (S.navDepth > 0) history.back(); else goHash('#/'); return; }
  if (d.openms) { var ms = document.getElementById('msDet'); if (ms) { ms.open = true; ms.scrollIntoView({behavior:'smooth', block:'start'}); } return; }
  if (d.hs) {
    var box = t.parentNode && t.parentNode.querySelector('.stories, .chips, .frow, .grid');
    if (box) box.scrollBy({left: Number(d.hs) * Math.max(260, Math.round(box.clientWidth * 0.7)), behavior: 'smooth'});
    return;
  }
  if (d.shareitem != null) return shareItem(Number(d.shareitem));
  if (d.reportq != null) { var pts = String(d.reportq).trim().split(/\s+/); return openReport({kind:'missing_item', brand:pts[0] || '', item_name:pts.slice(1).join(' ') || String(d.reportq).trim()}); }
  if (d.rpnew) { RP.done = false; return openReport(); }
  if (d.cart != null) return toggleCart(Number(d.cart));
  if (d.dot != null) return slideTo(d.dot);
  if (d.q) return goSearch(d.q);
  if (d.act === 'go') return goSearch(S.q);
  if (d.act === 'go2') return goSearch(document.getElementById('q2').value);
  if (d.act === 'srMore') { S.srN += 12; var y0 = window.scrollY; searchPage(S.q, true); window.scrollTo({top: y0, behavior: 'instant'}); return; }
  if (d.act === 'srFilter' || d.act === 'srFilterOpen') { S.srFOpen = d.act === 'srFilterOpen' ? true : !S.srFOpen; var ySf = window.scrollY; searchPage(S.q, true); window.scrollTo({top: ySf, behavior: 'instant'}); return; }
  if (d.srside || d.srfc || d.srfp || d.srx || d.act === 'srClear') {
    if (d.srside) S.srSide = d.srside;
    if (d.srfc) S.cat = d.srfc;
    if (d.srfp) S.pb = d.srfp;
    if (d.srx) {
      if (d.srx === 'side') S.srSide = '전체';
      else if (d.srx === 'cat') S.cat = '전체';
      else if (d.srx === 'pb') S.pb = '전체';
      else if (d.srx === 'so') S.srHideSo = false;
    }
    if (d.act === 'srClear') { S.cat = '전체'; S.pb = '전체'; S.srSide = '전체'; S.srHideSo = false; }
    S.srN = 12;
    var ySr = window.scrollY;
    searchPage(S.q, true);
    window.scrollTo({top: ySr, behavior: 'instant'});
    return;
  }
  if (d.near) return locateStores(t);
  if (d.mapview) {
    var show = app.querySelector('#stBody .jm').classList.toggle('show-map');
    S.stMap = show; if (show) { jmPreload(); jmSettle(); }
    t.setAttribute('aria-expanded',show); t.textContent = show ? '지도 접기' : '지도 펼치기'; return;
  }
  if (d.copyname) return copyAddr(d.copyname,'매장명');
  if (d.copyaddr) return copyAddr(d.copyaddr);
  if (d.jpm) { S.jpM = d.jpm; return paintJpAsk(); }
  if (d.jpcol != null) { S.jpCol = S.jpCol === d.jpcol ? '' : d.jpcol; S.jpSz = ''; return paintJpAsk(); }
  if (d.jpsz != null) { S.jpSz = S.jpSz === d.jpsz ? '' : d.jpsz; return paintJpAsk(); }
  if (d.jpcopy) return copyJp();
  if (d.stclear) { S.stQ = ''; S.stI = 0; return goHash('#/stores'); }
  if (d.stpin != null) return pickAllStore(Number(d.stpin), true);
  if (d.stout) { jmPick(S.stI, false); var uB = app.querySelector('.jm-up'); if (uB) uB.focus({preventScroll: true}); return; }
  if (d.stidx != null) return pickAllStore(Number(d.stidx));
  if (d.stsave) { var svOn = stSave(d.stsave); t.classList.toggle('on', svOn); t.setAttribute('aria-pressed', svOn); t.textContent = stSvT(svOn); return; }
  if (d.stgo) return stOpen(d.stgo);
  if (d.stdel) { stSave(d.stdel); var ssB = t.closest('#tpSt,#stSv'), ssI = [].indexOf.call(ssB.querySelectorAll('[data-stdel]'), t); ssB.innerHTML = tripStores(); if (ssB.id === 'stSv') { var sN = stSavedList().length; if (!sN) { ssB.parentNode.remove(); return; } ssB.parentNode.querySelector('.aq em').textContent = sN + '곳'; } var ssN = ssB.querySelectorAll('[data-stdel]'); if (ssN.length) ssN[Math.min(ssI, ssN.length - 1)].focus({preventScroll: true}); return; }
  if (d.stmore) { ST_MORE = true; var stL = document.getElementById('stRows'), stN0 = stL.querySelectorAll('.sw').length; stL.innerHTML = stRows(filteredStores()); var stF = stL.querySelectorAll('.sw-b')[stN0]; if (stF) stF.focus({preventScroll: true}); return; }
  if (d.sigo) { var siG = document.getElementById('stItems'); if (siG) siG.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block: 'start'}); return; }
  if (d.sif) { S.stF = d.sif; S.stN = 8; S.stAsk = null; var siX = (app.querySelector('.si-chips') || {}).scrollLeft || 0; drawStoreItems(); var siC = app.querySelector('.si-chips'); if (siC) siC.scrollLeft = siX; return; }
  if (d.simore) { S.stN += 12; return drawStoreItems(); }
  if (d.siask != null) { S.stAsk = S.stAsk === Number(d.siask) ? null : Number(d.siask); var siS = (app.querySelector('.si-chips') || {}).scrollLeft || 0; drawStoreItems(); var siB = app.querySelector('[data-siask="' + d.siask + '"]'); if (siB) siB.focus({preventScroll: true}); var siC2 = app.querySelector('.si-chips'); if (siC2) siC2.scrollLeft = siS; return; }
  if (d.mb) { S.mapB = d.mb; S.mapI = 0; document.getElementById('mapsec').innerHTML = mapSection(S.mapKeys); return; }
  if (d.ms != null) return pickStore(Number(d.ms));
  if (d.act === 'gap') { S.gap = !S.gap; S.rankN = 8; return rerender('ranking'); }
  if (d.act === 'showOld') { S.showOld = !S.showOld; S.rankN = 8; return rerender('ranking'); }
  if (d.act === 'hideSo') { S.hideSo = !S.hideSo; S.rankN = 8; return rerender('ranking'); }
  if (d.rkx) { if (d.rkx === 'gap' || d.rkx === 'hideSo') S[d.rkx] = false; else S[d.rkx] = '전체'; S.rankN = 8; return rerender('ranking'); }
  if (d.kind) { S.cat = d.kind; S.pb = S.brand = '전체'; S.gap = S.hideSo = S.rkFOpen = false; S.view = 'item'; S.sort = 'pct'; S.rankN = 8; goHash('#/ranking'); return; }
  if (d.act === 'rkClear' || d.act === 'rkClearAll') { if (d.act === 'rkClearAll') S.cat = '전체'; S.pb = S.brand = '전체'; S.gap = S.hideSo = false; S.rankN = 8; return rerender('ranking'); }
  if (d.act === 'rkFilter' || d.act === 'rkFilterOpen') { S.rkFOpen = d.act === 'rkFilterOpen' ? true : !S.rkFOpen; var y0 = window.scrollY; home(); window.scrollTo({top: y0, behavior: 'instant'}); return; }
  if (d.bpsort || d.bpcat || d.bpside || d.bppb || d.bpx || d.act === 'bpHideSo' || d.act === 'bpMore' || d.act === 'bpReset' || d.act === 'bpFilter' || d.act === 'bpFilterOpen') {
    if (d.bpsort) { S.bpSort = d.bpsort; S.bpN = 24; }
    if (d.bpcat) { S.bpCat = d.bpcat; S.bpN = 24; }
    if (d.bpside) { S.bpSide = d.bpside; S.bpN = 24; }
    if (d.bppb) { S.bpPb = d.bppb; S.bpN = 24; }
    if (d.bpx) {
      if (d.bpx === 'side') S.bpSide = '전체';
      else if (d.bpx === 'cat') S.bpCat = '전체';
      else if (d.bpx === 'pb') S.bpPb = '전체';
      else if (d.bpx === 'so') S.bpHideSo = false;
      S.bpN = 24;
    }
    if (d.act === 'bpHideSo') { S.bpHideSo = !S.bpHideSo; S.bpN = 24; }
    if (d.act === 'bpMore') { S.bpN += 24; }
    if (d.act === 'bpReset') { S.bpCat = '전체'; S.bpSide = '전체'; S.bpPb = '전체'; S.bpHideSo = false; S.bpN = 24; }
    if (d.act === 'bpFilter') { S.bpFOpen = !S.bpFOpen; }
    if (d.act === 'bpFilterOpen') { S.bpFOpen = true; }
    var bCur = BSLUG[S.bpSlug];
    if (bCur) { var yBp = window.scrollY; brandPage(bCur, true); window.scrollTo({top: yBp, behavior: 'instant'}); }
    return;
  }
  if (d.fc || d.fp || d.act === 'freset' || (d.sort && /^#\/(search|saved)/.test(location.hash))) {
    if (d.fc) S.cat = d.fc; if (d.fp) S.pb = d.fp; if (d.act === 'freset') { S.cat = '전체'; S.pb = '전체'; } if (d.sort) S.sort = d.sort;
    S.rankN = 8; S.srN = 12; var y1 = window.scrollY;
    if (/^#\/search/.test(location.hash)) searchPage(S.q, true); else if (/^#\/(saved|trip)/.test(location.hash)) tripPage(); else home();
    window.scrollTo({top: y1, behavior: 'instant'}); return;
  }
  if (d.act === 'favAll') { FAV.forEach(function(k){ if (CART.indexOf(k) < 0 && ALL.some(function(x){ return ckey(x) === k && x.yen; })) CART.push(k); }); saveCart(); toast('관심 상품을 ' + myL() + '에 담았어요'); return; }
  if (d.sort) { S.sort = d.sort; S.rankN = 8; S.brN = 10; return rerender('ranking'); }
  if (d.view) { S.view = d.view; S.brN = 10; return rerender('ranking'); }
  if (d.act === 'brMore') { S.brN += 10; return rerender(); }
  if (d.lb) { S.view = 'item'; S.brand = d.lb; S.rankN = 8; S.gap = false; rerender(); document.getElementById('ranking').scrollIntoView({behavior:'smooth'}); return; }
  if (d.brand) { S.brand = d.brand; S.rankN = 8; return rerender('ranking'); }
  if (d.act === 'rankMore') { S.rankN += 8; return rerender(); }
  if (d.bgen) { S.bGen = d.bgen; rerender('brands'); var gb = app.querySelector('.gn-bar .on'); if (gb) gb.focus({preventScroll: true}); return; }
  if (d.jpb) { S.jpB = d.jpb; S.jpN = 8; return rerender(); }
  if (d.act === 'jpMore') { var n = ALL.filter(function(x){ return x.official==='jp' && (S.jpB==='전체'||x.brand===S.jpB); }).length; S.jpN = n; return rerender(); }
  if (d.bt) { var b = B[d.bt]; if (b.official === 'jp') { S.jpB = d.bt; S.jpN = 8; goHash('#/jponly'); } else { goSearch(b.ko); } }
});
app.addEventListener('input', function(e){
  if (e.target.id === 'q') { S.q = e.target.value; document.getElementById('res').innerHTML = resultsHtml(); }
  if (e.target.id === 'stQ') { S.stQ = e.target.value; S.stI = 0; var sb = document.getElementById('stBody'); if (sb) sb.innerHTML = storesBody(); }
});
app.addEventListener('keydown', function(e){ if (e.key === 'Enter' && !e.isComposing && (e.target.id === 'q' || e.target.id === 'q2')) { e.preventDefault(); goSearch(e.target.value); } });
function refreshSearch(scroll){ var y = window.scrollY; home(); var q = document.getElementById('q'); if (scroll) { q.scrollIntoView({behavior:'smooth', block:'center'}); } else window.scrollTo(0, y); }
app.addEventListener('change', function(e){
  var t = e.target; if (!t.matches) return;
  if (t.matches('[data-srsort]')) { S.sort = t.value; S.srN = 12; var yS = window.scrollY; searchPage(S.q, true); window.scrollTo({top: yS, behavior: 'instant'}); var n2 = app.querySelector('[data-srsort]'); if (n2) n2.focus({preventScroll: true}); return; }
  if (t.matches('[data-srso]')) { S.srHideSo = !!t.checked; S.srN = 12; var yO = window.scrollY; searchPage(S.q, true); window.scrollTo({top: yO, behavior: 'instant'}); return; }
  if (t.matches('[data-bpsort-sel]')) { S.bpSort = t.value; S.bpN = 24; var bS = BSLUG[S.bpSlug]; if (bS) { var yBs = window.scrollY; brandPage(bS, true); window.scrollTo({top: yBs, behavior: 'instant'}); var n3 = app.querySelector('[data-bpsort-sel]'); if (n3) n3.focus({preventScroll: true}); } return; }
  if (t.matches('[data-bpso]')) { S.bpHideSo = !!t.checked; S.bpN = 24; var bO = BSLUG[S.bpSlug]; if (bO) { var yBo = window.scrollY; brandPage(bO, true); window.scrollTo({top: yBo, behavior: 'instant'}); } return; }
  if (t.matches('[data-rkgap]')) { S.gap = !!t.checked; S.rankN = 8; rerender('ranking'); return; }
  if (t.matches('[data-rkso]')) { S.hideSo = !!t.checked; S.rankN = 8; rerender('ranking'); return; }
});
function rerender(sec){ var y = window.scrollY; var qf = document.activeElement && document.activeElement.id === 'q'; home(); window.scrollTo(0, y); if (qf) document.getElementById('q').focus(); }
window.addEventListener('hashchange', route);
app.addEventListener('input', function(e){ if (e.target.id === 'q2' && document.getElementById('brands')) brandFind(e.target.value); });
app.addEventListener('submit', function(e){ var f = e.target.closest('[data-msearch]'); if (!f) return; e.preventDefault(); var qi = f.querySelector('input'); goSearch(qi ? qi.value : ''); });
window.addEventListener('popstate', route);
function validUsd(v){ var n = Number(v); return (n >= 800 && n <= 2500) ? n : null; }
var USD = validUsd(FX.usd), LIMIT = USD ? 800 * USD : null;
function effRate(it){
  if ((it.cat === '시계' || it.cat === '가방') && it.v >= 2000000) {
    var duty = it.v * 0.08, sp = (it.v - 2000000) * 0.2, edu = sp * 0.3, vat = (it.v + duty + sp + edu) * 0.1;
    return (duty + sp + edu + vat) / it.v;
  }
  return 0.20;
}
function customs(list){
  var total = list.reduce(function(s, it){ return s + it.v; }, 0);
  if (!USD || !LIMIT) return {total: total, usd: null, tax: 0, self: 0, caught: 0, over: false, noUsd: true};
  var r = {total: total, usd: total / USD, tax: 0, self: 0, caught: 0, over: total > LIMIT, noUsd: false};
  if (!r.over) return r;
  var D = LIMIT;
  list.map(function(it){ return {v: it.v, e: effRate(it)}; }).sort(function(a, b){ return b.e - a.e; }).forEach(function(it){ var d = Math.min(D, it.v); D -= d; r.tax += (it.v - d) * it.e; });
  r.self = r.tax - Math.min(r.tax * 0.3, 200000); r.caught = r.tax * 1.4;
  return r;
}
var CART = []; try { CART = JSON.parse(localStorage.getItem('jp_cart') || '[]'); } catch (e) { CART = []; }
function ckey(d){ return d.brand + '|' + d.code; }
function saveCart(){ saveBought(); if (!CART.length) S.onlyLeft = false; try { localStorage.setItem('jp_cart', JSON.stringify(CART)); } catch (e) {} drawCartBtn(); sySoon(); }
function cartItems(){ return CART.map(function(k){ return ALL.filter(function(d){ return ckey(d) === k; })[0]; }).filter(function(d){ return d && d.yen; }); }
/* 담는 곳의 이름은 어디서나 「내 여행」(1/1, 디자인 시스템 3단계) */
function myR(){ return '내 여행'; }
function myL(){ return '내 여행'; }
function cartTxt(b, on){
  var c = b.classList;
  if (c.contains('dcta-cart')) { b.setAttribute('aria-pressed', on); b.textContent = on ? '✓ 내 여행에 담김' : '+ 내 여행에 담기'; return; }
  if (c.contains('rt-add')) { b.textContent = on ? '✓' : '+'; b.setAttribute('aria-label', b.dataset.nm + ' ' + myL() + (on ? '에서 빼기' : '에 담기')); }
  else b.textContent = c.contains('bp-cbtn') ? (on ? '✓ 내 여행에 담김' : '+ 내 여행에 담기') : c.contains('short') ? (on ? '✓ 담음' : '+ 담기') : c.contains('dcta-cart') ? (on ? '✓ ' + myL() + '에 담김' : '+ ' + myL() + '에 담기') : (on ? '✓ 내 여행에 담김 (빼기)' : '+ 내 여행에 담기');
}
function toggleCart(id){
  var d = ALL[id]; if (!d) return; var k = ckey(d), i = CART.indexOf(k);
  if (i >= 0) CART.splice(i, 1); else CART.push(k);
  UNDO = null; saveCart();
  var on = CART.indexOf(k) >= 0;
  app.querySelectorAll('[data-cart="' + id + '"]').forEach(function(b){
    b.classList.toggle('on', on);
    cartTxt(b, on);
  });
  var fb = document.getElementById('cartFab'); if (fb) { fb.classList.remove('pop'); void fb.offsetWidth; fb.classList.add('pop'); }
}
// 매장·날짜를 알 수 없으므로 합계나 브랜드만으로 환급을 가정하지 않는다.
function cartSummary(list, withBundle){
  var its = list || cartItems(), hasSmall = its.some(needsBundle);
  var price = function(d){ return withBundle ? d.jp : singlePrice(d); };
  var c = customs(its.map(function(d){ return {v: price(d), cat: d.cat}; }));
  var both = its.filter(function(d){ return d.kr; });
  var kr = both.reduce(function(s, d){ return s + krOf(d); }, 0), jp = both.reduce(function(s, d){ return s + price(d); }, 0);
  // 카드 수수료는 환급 여부와 무관하게 매장에서 결제한 세금 포함액에만 적용한다.
  var paid = hasSmall ? its.reduce(function(sum,d){ return sum + d.yen * RATE / 100; }, 0) : c.total * 1.1;
  var share = c.total ? jp / c.total : 0, fee = paid * CARDFEE / 100;
  var real = kr - jp - c.self * share - fee * share;
  return {its: its, c: c, kr: kr, jp: jp, paid: paid, fee: fee, real: real, nKr: both.length, hasSmall:hasSmall};
}
/* 최근 본 상품: 이 기기에만 저장한다(jp_recent, 최대 12개) */
var RECENT = []; try { RECENT = JSON.parse(localStorage.getItem('jp_recent') || '[]'); if (!Array.isArray(RECENT)) RECENT = []; } catch (e) { RECENT = []; }
function sawItem(d){ var k = ckey(d); RECENT = [k].concat(RECENT.filter(function(x){ return x !== k; })).slice(0, 12); try { localStorage.setItem('jp_recent', JSON.stringify(RECENT)); } catch (e) {} }
/* 매일 자동으로 확인하며 남긴 가격 변화(jpHist·krHist: [[날짜, 값], ...]). 바뀐 적이 있는 상품에만 있다 */
function daysAgo(d){ return Math.floor((Date.now() - Date.parse(d + 'T00:00:00+09:00')) / 864e5); }
function lastChg(d, side){
  var h = d[side + 'Hist']; if (!h || h.length < 2) return null;
  var a = h[h.length - 2], b = h[h.length - 1], lo = Math.min.apply(null, h.map(function(x){ return x[1]; }));
  return {date: b[0], from: a[1], to: b[1], dif: b[1] - a[1], low: b[1] === lo && h.filter(function(x){ return x[1] === lo; }).length === 1, all: h};
}
function histInner(s){
  var L = [['jp', jpOnSale(s) ? '일본 정가' : '일본 가격', function(v){ return '¥' + Number(v).toLocaleString('ja-JP'); }], ['kr', '한국 가격', function(v){ return fmt(v) + '원'; }]].map(function(x){ return {k: x[1], f: x[2], c: lastChg(s, x[0]), from: s[x[0] + 'From']}; }).filter(function(x){ return x.c; });
  if (!L.length) return '';
  var h = '', n = L.filter(function(x){ return x.c.dif < 0 && daysAgo(x.c.date) <= 30; })[0];
  if (n) h += '<p style="margin-bottom:8px"><b>' + n.k + '이 ' + dt(n.c.date) + '에 ' + n.f(-n.c.dif) + ' 내렸어요.</b> ' + (n.c.low ? dt(n.from) + '부터 매일 확인한 값 가운데 가장 낮아요.' : '전에는 ' + n.f(n.c.from) + '이었어요.') + '</p>';
  h += '<div class="phist">' + L.map(function(x){
    return '<h4>' + x.k + '</h4><ol>' + x.c.all.slice(-8).reverse().map(function(r, i, a){ var p = a[i + 1], g = p ? r[1] - p[1] : 0; return '<li><span>' + dt(r[0]) + '</span><b>' + x.f(r[1]) + '</b><small>' + (g ? x.f(Math.abs(g)) + (g < 0 ? ' 내림' : ' 오름') : p ? '' : '확인 시작') + '</small></li>'; }).join('') + '</ol>';
  }).join('') + '<p class="note">매일 아침 매장 가격을 확인해 바뀐 날만 적어요. 환율에 따라 달라지는 원화 금액은 넣지 않았어요.</p></div>';
  return h;
}
function histHtml(s){
  var L = [['jp', jpOnSale(s) ? '일본 정가' : '일본 가격', function(v){ return '¥' + Number(v).toLocaleString('ja-JP'); }], ['kr', '한국 가격', function(v){ return fmt(v) + '원'; }]].map(function(x){ return {k: x[1], f: x[2], c: lastChg(s, x[0]), from: s[x[0] + 'From']}; }).filter(function(x){ return x.c; });
  if (!L.length) return '';
  var h = '', n = L.filter(function(x){ return x.c.dif < 0 && daysAgo(x.c.date) <= 30; })[0];
  if (n) h += noteBox('info', n.k + '이 ' + dt(n.c.date) + '에 ' + n.f(-n.c.dif) + ' 내렸어요', n.c.low ? dt(n.from) + '부터 매일 확인한 값 가운데 가장 낮아요.' : '전에는 ' + n.f(n.c.from) + '이었어요.');
  h += '<details class="fold"><summary><span><b>가격 변화 기록</b><small>' + L.map(function(x){ return x.k + ' ' + (x.c.all.length - 1) + '번 바뀜'; }).join(' · ') + '</small></span></summary><div class="phist">' + L.map(function(x){
    return '<h4>' + x.k + '</h4><ol>' + x.c.all.slice(-8).reverse().map(function(r, i, a){ var p = a[i + 1], g = p ? r[1] - p[1] : 0; return '<li><span>' + dt(r[0]) + '</span><b>' + x.f(r[1]) + '</b><small>' + (g ? x.f(Math.abs(g)) + (g < 0 ? ' 내림' : ' 오름') : p ? '' : '확인 시작') + '</small></li>'; }).join('') + '</ol>';
  }).join('') + '<p class="note">매일 아침 매장 가격을 확인해 바뀐 날만 적어요. 환율에 따라 달라지는 원화 금액은 넣지 않았어요.</p></div></details>';
  return h;
}
/* 첫 화면: 2주 안에 일본 가격이 내린 상품. 3개보다 적으면 보이지 않는다 */
function dropHtml(){
  var L = ALL.filter(function(d){ if (!d.both || !(d.save > 0) || gone(d) || oldKr(d)) return false; var c = lastChg(d, 'jp'); return c && c.dif < 0 && daysAgo(c.date) <= 14; }).sort(function(a, b){ var x = lastChg(a, 'jp'), y = lastChg(b, 'jp'); return x.dif / x.from - y.dif / y.from; }).slice(0, 12);
  if (L.length < 3) return '';
  return '<section class="rcs" id="drops"><div class="rcs-h"><h2>일본 가격이 내린 상품</h2></div><div class="rcs-l">' + L.map(function(d){ var c = lastChg(d, 'jp');
    return '<a class="rc" href="' + itemHref(d.id) + '" data-item="' + d.id + '"><span class="rc-p">' + miniThumb(d) + '</span><small>' + esc(d.ko) + '</small><b>' + esc(itemTitle(d)) + '</b><em>¥' + (-c.dif).toLocaleString('ja-JP') + ' 내림</em></a>'; }).join('') + '</div></section>';
}
function recentHtml(min, clear){
  var L = RECENT.map(favItem).filter(Boolean); if (L.length < min) return '';
  return '<section class="rcs" id="rcs"><div class="rcs-h"><h2>최근 본 상품</h2>' + (clear ? '<button type="button" data-rcclear="1">모두 지우기</button>' : '') + '</div><div class="rcs-l">' + L.map(function(d){
    return '<a class="rc" href="' + itemHref(d.id) + '" data-item="' + d.id + '"><span class="rc-p">' + miniThumb(d) + '</span><small>' + esc(d.ko) + '</small><b>' + esc(itemTitle(d)) + '</b>' + (jpDeal(d) ? '<em>' + (needsBundle(d) ? '면세 시 ' : '') + Math.round(d.pct) + '% 절약</em>' : d.both ? '<em class="g">' + (priceSide(d.krb, d.jpc) === 'near' ? '가격이 비슷' : '한국이 저렴') + '</em>' : '<em class="g">일본 ' + fmt(d.jp) + '원</em>') + '</a>'; }).join('') + '</div></section>';
}
document.addEventListener('click', function(e){
  if (!e.target.closest('[data-rcclear]')) return;
  RECENT = []; try { localStorage.removeItem('jp_recent'); } catch (x) {}
  var b = document.getElementById('rcs'); if (b) b.remove(); toast('최근 본 상품을 모두 지웠어요');
});
/* 담은 상품을 동네별로 묶기. 고른 도시에서 가장 적은 동네만 들러 모두 찾아볼 수 있게, 상품이 많은 동네부터 고른다 */
function zoneMap(its){
  var Z = {}, M = {}; allStores().forEach(function(x){ Z[x.address || x.name] = x.zone; });
  its.forEach(function(d){
    storesOf('@' + d.id).forEach(function(st){
      var z = st.zone || Z[st.address || st.name]; if (!z) return;
      var c = z.split(':')[0], n = z.slice(c.length + 1), C = M[c] || (M[c] = {n: 0, ids: {}, z: {}}), G = C.z[n] || (C.z[n] = {});
      if (!C.ids[d.id]) { C.ids[d.id] = 1; C.n++; }
      (G[d.id] = G[d.id] || []).push(String(st.name).replace(/\s*\([^)]*\)\s*$/, ''));
    });
  });
  return M;
}
function zonePick(its){
  if (!SM || !its.length) return null;
  var M = zoneMap(its), order = Object.keys(SM.cities), C = order.filter(function(c){ return M[c]; }).sort(function(a, b){ return M[b].n - M[a].n || order.indexOf(a) - order.indexOf(b); });
  if (!C.length) return null;
  var c = M[S.zc] ? S.zc : C[0], ko = SM.cities[c].ko, left = its.filter(function(d){ return M[c].ids[d.id]; }), names = SM.cities[c].zones.map(function(z){ return z.n; }), G = [];
  var far = SM.cities[c].zones.filter(function(z){ return z.out; }).map(function(z){ return z.n; }), only = false; /* 도시 지도 밖의 먼 동네는 거기서만 살 수 있는 상품이 남을 때만 */
  while (left.length) {
    var best = null; names.forEach(function(n){ var g = M[c].z[n]; if (!g || (far.indexOf(n) >= 0) !== only) return; var h = left.filter(function(d){ return g[d.id]; }); if (h.length && (!best || h.length > best.its.length)) best = {n: n, its: h}; });
    if (!best) { if (only) break; only = true; continue; }
    best.far = only; G.push(best); left = left.filter(function(d){ return best.its.indexOf(d) < 0; });
  }
  var no = its.filter(function(d){ return !M[c].ids[d.id]; });
  return {M: M, C: C, c: c, ko: ko, names: names, G: G, no: no};
}
/* 휴대폰 「매장」의 답: 어느 도시의 어느 동네로 가면 되는지, 들를 매장과 길 찾기 */
function goPhrases(its){
  return its.filter(function(d){ return d.code || latinName(d); }).map(function(d){ return '<div><b>' + esc(itemTitle(d)) + '</b><p lang="ja">' + esc(goAsk(d)).replace(/\n/g, '<br>') + '</p><button type="button" data-goask="' + d.id + '">문구 복사</button> <button type="button" data-gobig="' + d.id + '">크게 보기</button></div>'; }).join('');
}
function storePhrases(x){
  var items = goPhrases(x.its);
  if (!items) return '';
  return '<details class="goq"><summary aria-label="' + esc(stKo(x.st) || stOrg(x.st)) + ' 일본어로 재고 묻기">일본어로 재고 묻기</summary>' + items + '<p class="gk">재고와 면세 가능 여부를 묻는 문구예요. 방문 전에 확인해 주세요.</p></details>';
}
function goBox(){
  var its = cartItems().filter(notBought), p = zonePick(its); if (!p) return '';
  var Z = {}; allStores().forEach(function(x){ Z[x.address || x.name] = x.zone; });
  var g0 = p.G[0], ib = function(t){ return '<span class="ib">' + t + '</span>'; };
  return '<div class="gob x-m" id="goBox"><h1>' + esc(p.ko) + '에서는<br><em class="ib">' + esc(g0.n).replace(/·/g, '\u2060·<wbr>') + '</em> ' + ib('쪽으로 가세요') + '</h1><p class="fans g">' + (its.length === 1 ? '담은 상품의 취급 매장이 있어요' : g0.its.length === its.length ? '담은 ' + its.length + '개 모두 취급 매장이 있어요' : '담은 ' + its.length + '개 중 ' + g0.its.length + '개의 취급 매장이 있어요') + '</p>' +
    (p.C.length > 1 ? '<div class="fsd" role="group" aria-label="도시 선택">' + p.C.map(function(k){ return '<button type="button" data-zc="' + k + '" aria-pressed="' + (k === p.c) + '">' + esc(SM.cities[k].ko) + '</button>'; }).join('') + '</div>' : '') +
    p.G.map(function(g, gi){
      var by = [], at = {};
      g.its.forEach(function(d){ var st = storesOf('@' + d.id).filter(function(x){ return (x.zone || Z[x.address || x.name]) === p.c + ':' + g.n; })[0]; if (!st) return; var k = st.address || st.name; if (!at[k]) { at[k] = {st: st, its: []}; by.push(at[k]); } at[k].its.push(d); });
      return (gi ? '<h2>' + (gi === 1 ? '그다음은 ' : '') + esc(g.n) + (g.far ? ' <small>도심에서 먼 곳</small>' : '') + '</h2>' : '') + '<ul class="gos">' + by.map(function(x){ return '<li>' + stNm(x.st) + '<p>' + x.its.map(function(d){ return '<a href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + fName(d) + '</a>'; }).join('') + '</p>' + stBtns(x.st) + storePhrases(x) + '</li>'; }).join('') + '</ul><a class="gom" href="#/stores/' + p.c + '/' + p.names.indexOf(g.n) + '">' + esc(g.n) + ' 매장 모두 보기' + HZ_ARR + '</a>';
    }).join('') +
    (p.no.length ? '<p class="gno">' + esc(p.ko) + '에 확인된 매장이 없는 상품: ' + p.no.map(function(d){ var w = p.C.filter(function(k){ return p.M[k].ids[d.id]; }).map(function(k){ return SM.cities[k].ko; }); return '<b>' + esc(itemTitle(d)) + '</b> (' + (w.length ? esc(w.join(', ')) + '에 있어요' : '매장 정보 준비 중') + ')'; }).join(', ') + '</p>' : '') +
    '<details class="goq"><summary>상품이 매장에 있는지는 <span class="ib">가기 전에 물어보세요.</span> <span class="ib">일본어 문구 보기</span></summary>' + goPhrases(its) + '<p class="gk">「실례합니다, 이 상품 재고가 있나요? 면세로 살 수 있나요?」라는 뜻이에요.</p></details></div>';
}
/* 상품 화면에서 고른 색·사이즈가 다른 상품의 문구에 섞이지 않게 비워 두고 만든다 */
function bigJa(t, nm){
  var d = document.createElement('dialog'); if (!d.showModal) return;
  d.className = 'bigja'; d.setAttribute('aria-label', '직원에게 보여 줄 일본어 문구');
  d.innerHTML = '<p class="bj-k">직원에게 이 화면을 보여 주세요</p><p class="bj-t" lang="ja" tabindex="-1" autofocus>' + esc(t).replace(/ますか？/g, '<span class="ja-end">ますか？</span>').replace(/\n/g, '<br>') + '</p><p class="bj-k">' + esc(nm) + ' 재고와 면세를 묻는 말이에요</p><button type="button">닫기</button>';
  d.addEventListener('click', function(e){ if (e.target.closest('button')) d.close(); });
  d.addEventListener('close', function(){ d.remove(); });
  document.body.appendChild(d); d.showModal();
}
function goAsk(d){ var k = [S.jpM, S.jpCol, S.jpSz]; S.jpM = ''; S.jpCol = S.jpSz = ''; var t = jpAskText(d, true).ja; S.jpM = k[0]; S.jpCol = k[1]; S.jpSz = k[2]; return t; }
document.addEventListener('click', function(e){
  var bg = e.target.closest('[data-gobig]'), jb = e.target.closest('[data-jpbig]');
  if (bg) bigJa(goAsk(ALL[+bg.dataset.gobig]), itemTitle(ALL[+bg.dataset.gobig]));
  if (jb) { var js = ALL[+app.querySelector('.jpask').dataset.jpid]; bigJa(jpAskText(js).ja, itemTitle(js)); }
  var a = e.target.closest('[data-goask]'), b = e.target.closest('[data-stall]');
  if (a) { var tx = goAsk(ALL[+a.dataset.goask]), no = function(){ toast('복사하지 못했어요. 문구를 길게 눌러 복사해 주세요.', true); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tx).then(function(){ toast('일본어 문구를 복사했어요'); }, no); else no(); }
  if (b) {
    S.stAll = b.dataset.stall === 'all';
    app.querySelector('.st-pg').classList.toggle('all', S.stAll);
    app.querySelectorAll('[data-stall]').forEach(function(btn){btn.setAttribute('aria-pressed',btn === b);});
  }
});
function zoneBox(its){
  var p = zonePick(its); if (!p) return '';
  var M = p.M, C = p.C, c = p.c, ko = p.ko, names = p.names, G = p.G, no = p.no;
  return '<div class="zb" id="zoneBox"><h3 class="x-p">브랜드 취급 매장 찾기</h3>' +
    (C.length > 1 ? '<div class="zb-c" role="group" aria-label="도시 선택">' + C.map(function(k){ return '<button type="button" class="chip" data-zc="' + k + '" aria-pressed="' + (k === c) + '">' + esc(SM.cities[k].ko) + ' ' + M[k].n + '</button>'; }).join('') + '</div>' : '') +
    '<p class="zb-s x-m">' + esc(ko) + ' <em>동네 ' + G.length + '곳</em>에 취급 매장이 있어요. <span class="ib">재고는 가기 전에 물어보세요.</span></p><p class="zb-s x-p">' + esc(ko) + '의 <em>동네 ' + G.length + '곳</em>에 있는 취급 매장이에요. 담은 상품이 있는지 가기 전에 매장에 물어보세요.</p>' +
    '<div class="zb-g">' + G.map(function(g){
      return '<div class="zb-z"><div class="zb-h"><b>' + esc(g.n) + '<span class="x-p"> · </span><span class="nb">관련 상품 ' + g.its.length + '개</span>' + (g.far ? '<small>도심에서 먼 곳이에요</small>' : '') + '</b><a href="#/stores/' + c + '/' + names.indexOf(g.n) + '" aria-label="' + esc(g.n) + ' 매장 지도 보기">지도 보기</a></div><ul>' + g.its.map(function(d){
        var st = M[c].z[g.n][d.id].filter(function(x, i, a){ return a.indexOf(x) === i; }), oz = names.filter(function(n){ return n !== g.n && M[c].z[n] && M[c].z[n][d.id]; });
        return '<li><a href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + miniThumb(d) + '<div class="zb-t"><strong>' + esc(itemTitle(d)) + '</strong><span>' + esc(st.slice(0, 2).join(', ')) + (st.length > 2 ? ' 외 ' + (st.length - 2) + '곳' : '') + '</span>' + (oz.length ? '<span class="x-p">다른 동네: ' + esc(oz.slice(0, 2).join(', ')).replace(/·/g, '\u2060·\u2060') + (oz.length > 2 ? ' 외 ' + (oz.length - 2) + '곳' : '') + '</span>' : '') + '</div><span class="zb-y x-p">¥' + Number(d.yen).toLocaleString('ja-JP') + '</span></a></li>';
      }).join('') + '</ul></div>';
    }).join('') + '</div>' +
    (no.length ? '<p class="zb-m">' + esc(ko) + '에 확인된 매장이 없는 상품: ' + no.map(function(d){ var w = C.filter(function(k){ return M[k].ids[d.id]; }).map(function(k){ return SM.cities[k].ko; }); return '<b>' + esc(itemTitle(d)) + '</b> (' + (w.length ? esc(w.join(', ')) + '에 취급 매장 있음' : '매장 정보 준비 중') + ')'; }).join(', ') + '</p>' : '') +
    '</div>';
}
document.addEventListener('click', function(e){
  var b = e.target.closest('[data-zc]'); if (!b) return;
  S.zc = b.dataset.zc; var z = document.getElementById('zoneBox'), gb = document.getElementById('goBox'); if (gb) gb.outerHTML = goBox(); else if (z)
  z.outerHTML = zoneBox(pathList() ? S.zbL || [] : cartItems()); var n = document.querySelector('[data-zc="' + S.zc + '"]'); if (n) n.focus({preventScroll: true});
});
function homeCartInner(){
  var s = cartSummary(), head = '<div class="tp-h"><h2>쇼핑 리스트 <em>' + s.its.length + '</em></h2>' + (s.its.length ? '<button type="button" class="tp-lk" data-open-cart="1">편집</button>' : '') + '</div>';
  if (!s.its.length) return undoRow('div') + head + '<p class="tp-empty tp-ns x-m">상품을 담으면 들를 매장을 <span class="ib">동네별로 모아 드려요.</span></p><div class="tp-empty tp-no"><p class="x-m">아직 담은 상품이 없어요. <span class="ib">상품에서 「내 여행에 담기」를 눌러 보세요.</span></p><p class="x-p">아직 담은 상품이 없어요. 상품 화면에서 「내 여행에 담기」를 누르면 $800 면세 한도와 관세까지 함께 계산해 드려요.</p><a href="#/ranking">순위에서 상품 보기 →</a></div>';
  var M = 6, more = s.its.length - M;
  return head + '<ul class="frs x-m' + (S.onlyLeft ? ' packing' : '') + '">' + tripRows(s.its) + '</ul><p class="trip-note x-m">구매 체크는 이 기기에만 저장돼요. 완료한 상품도 전체 금액과 입국 세금에 포함돼요.</p><div class="tcs">' + s.its.slice(0, M).map(function(d){
    return '<a class="tc" href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + miniThumb(d) + '<span class="tc-b"><small>' + esc(d.ko) + '</small><b>' + titleHtml(d) + '</b></span><span class="tc-p"><strong>' + fmt(singlePrice(d)) + '원</strong><small>¥' + d.yen.toLocaleString('ja-JP') + '</small></span></a>';
  }).join('') + '</div>' + (more > 0 ? '<button type="button" class="sw-more" data-open-cart="1">' + more + '개 더 보기</button>' : '') +
    '<p class="tc-n' + (s.hasSmall ? '' : ' x-p') + '"><span class="x-p"><span class="ib">' + dt(FX.date) + ' 기준</span> · <span class="ib">100엔 = ' + RATE.toLocaleString('ko-KR', {maximumFractionDigits: 2}) + '원</span>' + (USD ? ' · <span class="ib">1달러 = ' + USD.toLocaleString('ko-KR') + '원</span>' : '') + '</span>' + (s.hasSmall ? '<br class="x-p">' + (s.its.length === 1 ? '이 상품만 사면 면세가 안 돼서 세금 포함 가격으로 계산했어요.' : '단독 면세가 안 되는 상품은 세금 포함 가격으로 계산했어요.') : '') + '</p><div class="x-m"><a class="fgo r" data-planstores="1" href="#/stores">' + (s.its.some(notBought) ? '들를 매장 보기' : '매장 찾기') + '' + HZ_ARR + '</a><button type="button" class="fgo" data-open-cart="1">자세히 계산하기' + HZ_ARR + '</button><button type="button" class="fgo" data-sharecart="1">친구에게 보내기' + HZ_ARR + '</button></div>' + zoneBox(s.its);
}
function tripHint(s){
  return s.its.length
    ? '<b>내 여행에 ' + s.its.length + '개 담았어요</b><small>도시별 취급 매장과 예상 세금을 확인해 보세요.</small>'
    : '<b>일본에서 어디로 쇼핑을 갈까요?</b><small>상품을 내 여행에 담으면 취급 매장을 동네별로 모아 볼 수 있어요.</small>';
}
function drawCartBtn(){
  var cdL = document.getElementById('cartDrawer'); if (cdL) cdL.setAttribute('aria-label', myR());
  var fb = document.getElementById('cartFab');
  var s = cartSummary();
  var hint = document.getElementById('tripHint'); if (hint) hint.innerHTML = tripHint(s);
  if (fb) {
    fb.hidden = !s.its.length;
    fb.innerHTML = '<span class="cn">' + s.its.length + '</span><span>' + myR() + '</span>' + (s.nKr ? '<b>' + (s.real >= 0 ? '예상 절약 ' + fmt(s.real) + '원' : fmt(-s.real) + '원 손해') + '</b>' : '');
  }
  var cn = document.getElementById('cartNav');
  if (cn) cn.innerHTML = '쇼핑 리스트' + (s.its.length ? '<span class="fc">' + s.its.length + '</span>' : '');
  var ctf = document.querySelector('#tripTab .fc'); if (ctf) { ctf.hidden = !s.its.length; ctf.textContent = s.its.length; }
  var tn = document.getElementById('tripNav'); if (tn) tn.innerHTML = '내 여행' + (s.its.length ? '<span class="fc">' + s.its.length + '</span>' : '');
  var hc = document.getElementById('homeCartBox');
  if (hc ? tripNone() || (innerWidth <= 760 && !s.its.length === !!document.querySelector('#tpFav .aq')) : (s.its.length && document.getElementById('tpStart'))) { var yS = window.scrollY; tripPage(); window.scrollTo(0, yS); } // 처음 담거나 마지막 하나를 빼면 첫 안내와 목록을 서로 바꾼다
  else if (hc) { hc.innerHTML = homeCartInner(); document.getElementById('tripSum').innerHTML = tripSumInner(); document.getElementById('tpShare').hidden = !s.its.length; var ta = document.getElementById('tpAns'); if (ta) ta.innerHTML = tripAns(); }
  if (hc) pwaSync(s.its.length > 0);
  var dr = document.getElementById('cartDrawer'); if (dr && dr.classList.contains('open')) drawDrawer();
  app.querySelectorAll('[data-cart]').forEach(function(b){
    var d0 = ALL[Number(b.dataset.cart)]; if (!d0) return;
    var on = CART.indexOf(ckey(d0)) >= 0;
    b.classList.toggle('on', on);
    cartTxt(b, on);
  });
}
function tripInner(s){
  if (!TRIP) return '비용을 넣으면 쇼핑 절약액으로 여행 경비를 얼마나 돌려받는지 계산해요.';
  var p = Math.max(0, Math.min(100, s.real / TRIP * 100));
  if (s.real <= 0) return '지금 담은 상품으로는 쇼핑 절약액이 없어요.<div class="tbar"><i style="width:0"></i></div>';
  return (s.real >= TRIP ? '<b style="color:var(--red)">본전 달성!</b> 쇼핑 절약액(' + fmt(s.real) + '원)이 여행 경비보다 ' + fmt(s.real - TRIP) + '원 많아요.' : '여행 경비의 <b>' + Math.round(p) + '%</b>를 쇼핑으로 돌려받아요. 본전까지 <b>' + fmt(TRIP - s.real) + '원</b> 남았어요.') + '<div class="tbar"><i style="width:' + p + '%"></i></div>';
}
document.addEventListener('input', function(e){
  if (e.target.id !== 'tripIn') return;
  var v = +(e.target.value || '').replace(/[^0-9]/g, ''); TRIP = v; try { localStorage.setItem('jp_trip', v); } catch (x) {}
  var o = document.getElementById('tripOut'); if (o) o.innerHTML = tripInner(cartSummary());
});
var CART_ST_EXP = {};
function loadTaxChk(){
  try { var raw = localStorage.getItem('jp_taxchk'); var o = raw ? JSON.parse(raw) : {}; return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
}
function saveTaxChk(o){
  try { localStorage.setItem('jp_taxchk', JSON.stringify(o || {})); } catch (e) {}
}
function paintTaxProg(){
  document.querySelectorAll('.chk-todo').forEach(function(sec){
    var all = sec.querySelectorAll('input[data-taxchk]'), n = 0;
    all.forEach(function(inp){ if (inp.checked) n++; var li = inp.closest('li'); if (li) li.classList.toggle('done', inp.checked); });
    var tot = all.length, done = tot && n === tot;
    var t = sec.querySelector('.chk-prog-n'); if (t) t.textContent = n + ' / ' + tot + ' 완료';
    var b = sec.querySelector('.chk-bar i'); if (b) b.style.width = (tot ? Math.round(n / tot * 100) : 0) + '%';
    sec.classList.toggle('all-done', !!done);
    var dn = sec.querySelector('.chk-done'); if (dn) dn.hidden = !done;
    var rs = sec.querySelector('.chk-reset'); if (rs) rs.hidden = !n;
  });
}
function syncTaxChkDom(o){
  document.querySelectorAll('input[data-taxchk]').forEach(function(inp){ inp.checked = !!o[inp.dataset.taxchk]; });
  paintTaxProg();
}
document.addEventListener('change', function(e){
  var inp = e.target && e.target.matches && e.target.matches('input[data-taxchk]') ? e.target : null;
  if (!inp) return;
  var o = loadTaxChk(), sec = inp.closest('.chk-todo'), was = !!sec && sec.classList.contains('all-done');
  if (inp.checked) o[inp.dataset.taxchk] = 1; else delete o[inp.dataset.taxchk];
  saveTaxChk(o);
  syncTaxChkDom(o);
  if (sec && inp.checked && !was && sec.classList.contains('all-done')) setTimeout(function(){ party(inp); }, 350);
});
/* 할 일을 모두 체크한 순간의 축하. 움직임 줄이기를 켠 사람에게는 색종이 없이 창만 보인다 */
function party(from){
  var d = document.createElement('dialog'); if (!d.showModal || document.querySelector('dialog[open]')) return;
  d.className = 'party'; d.setAttribute('aria-labelledby', 'ptH');
  d.innerHTML = '<canvas aria-hidden="true"></canvas><div class="pt-c"><div class="hi-pic" aria-hidden="true">' + ['jacket', 'cat', 'bag'].map(function(k){ return '<img src="' + absAsset('img/avatar/' + k + '.webp') + '" alt="" width="240" height="240">'; }).join('') + '</div><h2 id="ptH" tabindex="-1" autofocus>축하합니다! 할 일은 끝!</h2><p>준비를 모두 마쳤어요. 즐거운 여행 되세요.</p><button type="button" class="pt-ok">닫기</button></div>';
  d.addEventListener('click', function(e){ if (e.target === d || e.target.closest('.pt-ok')) d.close(); });
  d.addEventListener('close', function(){ d.remove(); if (from && from.isConnected) from.focus({preventScroll: true}); });
  document.body.appendChild(d); d.showModal();
  if (!RM) confetti(d.querySelector('canvas'));
}
function confetti(cv){
  var x = cv.getContext('2d'), k = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, t0 = 0, last = 0;
  cv.width = W * k; cv.height = H * k; x.scale(k, k);
  var col = ['#C0101E', '#FFC20E', '#14B3A4', '#2F66D8', '#FFFFFF', '#FF9F2E'], P = [];
  for (var i = 0; i < (W < 600 ? 90 : 150); i++) {
    var side = i % 2 ? 1 : -1, a = (50 + Math.random() * 35) * Math.PI / 180, v = H * (.95 + Math.random() * .75);
    P.push({x: side > 0 ? -10 : W + 10, y: H * .78, vx: side * Math.cos(a) * v * Math.min(1, W / 700 + .25), vy: -Math.sin(a) * v, w: 6 + Math.random() * 6, h: 9 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * 12, f: Math.random() * 6, c: col[i % col.length], d: Math.random() * .35});
  }
  requestAnimationFrame(function step(t){
    if (!cv.isConnected) return; t0 = t0 || t; var dt = Math.min(.04, (t - (last || t)) / 1000), T = (t - t0) / 1000; last = t;
    x.clearRect(0, 0, W, H);
    P.forEach(function(p){
      if (T < p.d) return;
      p.vy += H * 1.25 * dt; p.vx *= 1 - .9 * dt; if (p.vy > H * .42) p.vy = H * .42; /* 종이처럼 천천히 떨어진다 */
      p.x += p.vx * dt + Math.sin(T * 3 + p.f) * .6; p.y += p.vy * dt; p.r += p.vr * dt;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(1, Math.cos(T * 7 + p.f)); x.globalAlpha = Math.max(0, Math.min(1, 4.6 - T)); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore();
    });
    if (T < 4.6) requestAnimationFrame(step); else x.clearRect(0, 0, W, H);
  });
}
document.addEventListener('click', function(e){
  var rb = e.target && e.target.closest && e.target.closest('[data-taxchk-reset]');
  if (!rb) return;
  e.preventDefault();
  saveTaxChk({});
  syncTaxChkDom({});
});
function checklistHtml(collapsible, guideLink){
  var st = loadTaxChk();
  var tick = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2 6.3L4.8 9L10 3.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var li = function(id, act, why){
    return '<li' + (st[id] ? ' class="done"' : '') + '><label class="chk-lbl"><input type="checkbox" data-taxchk="' + id + '"' + (st[id] ? ' checked' : '') + '><span class="chk-box" aria-hidden="true">' + tick + '</span><span class="chk-txt"><b>' + act + '</b><small>' + why + '</small></span></label></li>';
  };
  var ckIds = ['dep0', 'dep3', 'dep4', 'dep2', 'dep5', 'dep6', 'dep1', 'kr1'], ckN = ckIds.filter(function(k){ return st[k]; }).length, ckAll = ckN === ckIds.length;
  var inner = '<div class="chk-body">' +
    '<div class="chk-sec chk-todo' + (ckAll ? ' all-done' : '') + '">' +
    '<div class="chk-prog" aria-live="polite"><span class="chk-prog-n">' + ckN + ' / ' + ckIds.length + ' 완료</span><span class="chk-bar" aria-hidden="true"><i style="width:' + Math.round(ckN / ckIds.length * 100) + '%"></i></span></div><ul>' +
    li('dep0', '여권 챙기기', '출국 때 공항 면세 단말기에 여권을 보여 줘야 해요') +
    li('dep3', '화장품·식품은 일본에서 쓰지 않기', '쓰면 그 물건은 환급을 받을 수 없어요') +
    li('dep4', '영수증별로 산 물건 모두 챙기기', '하나라도 빠지면 그 영수증 전체가 환급되지 않아요') +
    li('dep2', '산 날부터 90일 안에 출국하기', '물건은 직접 가지고 나가야 해요') +
    li('dep5', '산 물건을 꺼내기 쉽게 담기', '세관에서 물건을 보여 달라고 할 수 있어요') +
    li('dep6', '출국 날 공항에 여유 있게 도착하기', '세관 확인을 받는 시간이 더 필요해요') +
    li('dep1', '짐 부치기 전에 세관 확인부터 받기', '확인이 끝난 뒤에는 짐을 부쳐도 돼요') +
    li('kr1', '쇼핑 합계가 ' + (innerWidth <= 760 ? '800달러를' : '$800를') + ' 넘는지 확인하기', '넘으면 한국에 들어올 때 자진신고해요') +
    '</ul><p class="chk-done"' + (ckAll ? '' : ' hidden') + '>축하합니다! 할 일은 끝! 체크한 내용은 이 기기에 저장돼요.</p><div class="chk-foot"><button type="button" class="chk-reset" data-taxchk-reset="1"' + (ckN ? '' : ' hidden') + '>체크 초기화</button></div></div>' +
    '<div class="chk-sec chk-warn"><h4>세관·환급 주의</h4><ul class="warn-list">' +
    '<li><b>환급 수수료는 매장마다 달라요</b><span>결제할 때 받는 방법과 수수료를 물어보세요</span></li>' +
    '<li><b>한국 입국 면세 한도는 1인 $800</b><span>넘는 금액에는 세금이 붙어요</span></li>' +
    '<li><b>자진신고하면 세금 30% 감면</b><span>최대 20만 원까지 줄어요</span></li>' +
    '<li><b>신고하지 않다가 적발되면 가산세 40%</b><span>내야 할 세금에 40%가 더 붙어요</span></li>' +
    '</ul></div></div>';
  if (collapsible) return '<details class="chkbox"><summary>출국·귀국 체크리스트</summary>' + inner + '</details>';
  return '<div class="guide-chk"><div class="gc-h"><h3>출국·귀국 체크리스트</h3>' + (guideLink ? '<a class="txt-link" href="/#/guide">면세 받는 방법 →</a>' : '') + '</div>' + inner + '</div>';
}
function cartBrandStores(items){
  var out = [], seen = {};
  items.forEach(function(d){
    storesOf('@' + d.id).forEach(function(st){
      var key = st.address || st.name;
      if (!seen[key]) { seen[key] = 1; out.push(st); }
    });
  });
  return out;
}
function cartStoreQuery(brandKo, store){
  var nm = String((store && store.name) || '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  return nm || brandKo;
}
function drawDrawer(){
  var s = cartSummary(), c = s.c, pct = LIMIT ? Math.min(100, c.total / LIMIT * 100) : 0;
  var h = '<div class="dh"><b>' + myR() + '</b>' + (s.its.length ? '<button type="button" class="dsh" data-sharecart="1">친구에게 보내기</button>' : '') + '<button type="button" class="dx" data-cx="close" aria-label="닫기">×</button></div>';
  if (s.its.length) {
    var groups = [], gmap = {};
    s.its.forEach(function(d){
      if (!gmap[d.brand]) { gmap[d.brand] = {brand: d.brand, ko: d.ko, items: []}; groups.push(gmap[d.brand]); }
      gmap[d.brand].items.push(d);
    });
    h += '<div class="dr-sec first"><div class="dr-stitle"><span class="x-p">담은 상품 · 브랜드 취급 매장</span><span class="x-m">담은 상품 ' + s.its.length + '개</span></div>' + undoRow('div') + '<div class="dl-groups">' + groups.map(function(g){
      var yenSum = g.items.reduce(function(a, d){ return a + (d.yen || 0); }, 0);
      var sts = cartBrandStores(g.items);
      var exp = !!CART_ST_EXP[g.brand];
      var showSt = (sts.length > 3 && !exp) ? sts.slice(0, 2) : sts;
      var itemsHtml = '<ul class="dl">' + g.items.map(function(d){
        var minNote = needsBundle(d)
          ? '<div class="dl-min">단독 구매는 세금 포함 · 합산 면세 시 이 상품은 ' + fmt(d.jp) + '원이에요.</div>'
          : '';
        return '<li><div><small>' + esc(d.ko) + '</small><a href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + esc(itemTitle(d)) + '</a></div><div class="dp"><b>' + (innerWidth <= 760 ? needsBundle(d) ? '세금 포함 ' : '면세 후 ' : '일본 ') + fmt(singlePrice(d)) + '원</b>' + (d.kr ? '<s>한국 ' + fmt(krOf(d)) + '원</s>' : '<i>한국가 없음</i>') + '</div><button type="button" class="rm" data-cx="rm" data-k="' + esc(ckey(d)) + '" aria-label="' + esc(itemTitle(d)) + ' ' + myL() + '에서 빼기">−</button>' + minNote + '</li>';
      }).join('') + '</ul>';
      var stHtml = '<div class="dl-st x-p"><div class="dl-stl">이 브랜드를 파는 곳 · 재고는 매장에 물어보세요</div>';
      if (!sts.length) {
        stHtml += '<p class="dl-st-none">일본 매장 정보 준비 중</p>';
      } else {
        stHtml += '<ul>' + showSt.map(function(st){
          var q = cartStoreQuery(g.ko, st);
          var parts = [];
          if (st.city) parts.push(esc(st.city));
          parts.push('<a class="dl-stn" href="/#/stores" data-cx="gostore" data-stq="' + esc(q) + '" data-staddr="' + esc(st.address || '') + '">' + esc(st.name) + '</a>');
          if (st.area) parts.push('<span class="dl-stm">' + esc(st.area) + '</span>');
          if (st.hours) parts.push('<span class="dl-stm">' + esc(st.hours) + '</span>');
          return '<li>' + parts.join(' · ') + '</li>';
        }).join('') + '</ul>';
        if (sts.length > 3) {
          stHtml += '<button type="button" class="dl-st-more" data-cx="stmore" data-br="' + esc(g.brand) + '">' + (exp ? '접기' : '매장 ' + (sts.length - 2) + '곳 더 보기') + '</button>';
        }
      }
      stHtml += '</div>';
      return '<div class="dl-grp"><div class="dl-gh"><b>' + esc(g.ko) + '<small>' + g.items.length + '개</small></b><span class="dl-yen">¥' + yenSum.toLocaleString('ja-JP') + ' (세금 포함)</span></div>' + itemsHtml + stHtml + '</div>';
    }).join('') + '</div><button type="button" class="tp-go x-m dr-go" data-cx="shop">들를 매장 보기</button></div>';
  } else {
    h += undoRow('div') + '<p class="de">상품 ' + (innerWidth <= 760 ? '' : '상세 ') + '화면에서 「' + myL() + '에 담기」를 누르면 여기에 모여요.</p>';
  }
  h += '<div class="dr-sec' + (s.its.length ? '' : ' first') + '"><div class="dr-stitle">입국 면세 한도 ($800)</div>' + (c.noUsd
    ? '<div class="lim"><div class="lt"><span>입국 면세 한도 사용</span><b>환율 확인 불가</b></div><div class="lt2">달러 환율을 불러오지 못해 입국 관세($800 한도) 계산을 잠시 중단했어요.</div></div>'
    : '<div class="lim"><div class="lt"><span>입국 면세 한도 사용</span><b>$' + Math.round(c.usd).toLocaleString('en-US') + ' / $800</b></div><div class="lb2"><i style="width:' + pct + '%;background:' + (c.over ? 'var(--warn-dot)' : '#111') + '"></i></div><div class="lt2">' + (c.over ? '한도를 넘었어요. 넘은 금액에 세금이 붙어요.' : '아직 ' + fmt(LIMIT - c.total) + '원(약 $' + Math.round(800 - c.usd) + ') 더 사도 세금이 없어요.') + '</div></div>') + '</div>';
  if (s.its.length) h += '<div class="dr-sec"><div class="dr-stitle">결제 카드 선택</div><div class="hid"><div class="ht">어떤 카드로 결제하나요?</div><div class="hs">일본에서 일반 신용카드로 결제하면 해외 이용 수수료가 붙어요.</div><div class="seg2"><button type="button" data-cx="card" data-v="0" class="' + (CARDFEE ? '' : 'on') + '">트래블카드<br>수수료 0%</button><button type="button" data-cx="card" data-v="1.35" class="' + (CARDFEE ? 'on' : '') + '">일반 신용카드<br>약 1.35%</button></div></div></div>';
  h += '<div class="dr-sec"><div class="dr-stitle">예상 결제 · 절약 내역</div><div class="sum"><div class="row"><span>일본 매장에서 결제 (세금 포함)</span><span>' + fmt(s.paid) + '원</span></div><div class="row"><span>예상 소비세 환급액</span><span>' + (Math.round(s.paid - c.total) > 0 ? '−' + fmt(s.paid - c.total) : '0') + '원</span></div><div class="sum-sub">' + (s.hasSmall ? '단독 면세가 안 되는 상품은 환급액에서 제외했어요.' : '매장에 따라 환급 수수료가 빠질 수 있어요') + '</div><div class="row"><span>카드 해외 결제 수수료 (' + (CARDFEE ? '일반 신용카드 약 1.35%' : '트래블카드 0%') + ')</span><span>' + (s.fee ? '+' + fmt(s.fee) : '0') + '원</span></div><div class="row"><span>예상 세금 · 자진신고 (30% 감면)</span><span>' + (c.noUsd ? '환율 확인 불가' : (c.over ? fmt(c.self) + '원' : '0원')) + '</span></div><div class="row" style="color:var(--n-3)"><span>신고 안 하다 적발되면 (가산세 40%)</span><span>' + (c.noUsd ? '환율 확인 불가' : (c.over ? fmt(c.caught) + '원' : '0원')) + '</span></div>';
  if (s.nKr) h += '<div class="row"><span>같은 상품 한국가 합계' + (KRD === -1 ? ' (KREAM가 있는 상품은 KREAM가)' : KRD === -2 ? ' (정가)' : KRD ? ' (' + KRD + '% 할인 가정)' : ' (할인가·공식몰 직배송·KREAM까지 본 가장 싼 값)') + '</span><span>' + fmt(s.kr) + '원</span></div><div class="row tot"><span>관세·수수료 반영 예상 절약액</span><span style="color:' + (s.real >= 0 ? 'var(--red-txt)' : '#111') + '">' + (s.real >= 0 ? fmt(s.real) : '−' + fmt(-s.real)) + '원</span></div>';
  if (s.hasSmall && s.nKr) {
    var bundled = cartSummary(s.its, true);
    h += '<div class="bundle-info"><b>모두 면세 조건을 채우면</b><span>' + savingLabel(bundled.real) + '</span><small>같은 매장에서 같은 날 세금 제외 5,000엔 이상 구매해야 해요. 추가로 살 상품의 가격은 제외했어요.</small></div>';
  }
  h += '</div></div>';
  if (s.nKr) h += '<div class="dr-sec"><div class="dr-stitle">여행 경비 비교</div><div class="hid"><div class="ht">여행 경비, 쇼핑으로 얼마나 돌아올까?</div><div class="hs">항공권·숙소처럼 쇼핑 말고 드는 돈을 넣어 보세요.</div><label class="trip"><input id="tripIn" type="text" inputmode="numeric" placeholder="예: 600000" value="' + (TRIP ? TRIP.toLocaleString('ko-KR') : '') + '" aria-label="항공권과 숙소 비용 (원)"><span>원</span></label><div class="tout" id="tripOut">' + tripInner(s) + '</div></div></div>';
  h += '<div class="dr-sec x-p"><div class="dr-stitle">출국 전 확인</div>' + checklistHtml(true) + '</div>';
  h += '<p class="dn">' + (USD ? '달러 환율 ' + USD.toLocaleString('ko-KR') + '원 기준 · ' : '달러 환율 미확인 · ') + '일반 물품 간이세율 20%, 200만 원 이상 시계·가방은 개별소비세를 더해 계산한 예상치예요.' + (s.its.length > s.nKr ? ' 한국가가 없는 상품은 절약액 계산에서 빠져요.' : '') + ' 정확한 세액은 <a href="https://www.customs.go.kr" target="_blank" rel="noopener">관세청 「여행자 휴대품 예상세액 조회」</a>에서 확인하세요.</p>';
  document.getElementById('cartBody').innerHTML = h; document.getElementById('cartDrawer').setAttribute('aria-label', myR());
}
document.addEventListener('click', function(e){
  if (e.target.closest('[data-planstores],[data-cx="shop"]')) S.stAll = false;
  var t = e.target.closest('#cartFab, [data-open-cart], [data-cx], #cartDrawer .dl a'); if (!t) return;
  var dr = document.getElementById('cartDrawer');
  if (t.id === 'cartFab' || t.dataset.openCart) { drawDrawer(); dr.classList.add('open'); return; }
  if (t.dataset.cx === 'stmore') { var br = t.dataset.br || ''; CART_ST_EXP[br] = !CART_ST_EXP[br]; drawDrawer(); return; }
  if (t.dataset.cx === 'shop') { dr.classList.remove('open'); goHash('#/stores'); return; }
  if (t.dataset.cx === 'gostore') {
    e.preventDefault();
    dr.classList.remove('open');
    S.stHash = '#/stores'; S.stQ = t.dataset.stq || '';
    var addr = t.dataset.staddr || '';
    var fl = filteredStores(), idx = 0;
    if (addr) { for (var j = 0; j < fl.length; j++) { if (fl[j].address === addr) { idx = j; break; } } }
    S.stI = idx;
    goHash('#/stores');
    return;
  }
  if (t.dataset.cx === 'close' || t.tagName === 'A') {
    dr.classList.remove('open');
    if (t.tagName === 'A' && t.dataset.item && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); goItem(Number(t.dataset.item)); }
    return;
  }
  if (t.dataset.cx === 'card') { CARDFEE = +t.dataset.v; try { localStorage.setItem('jp_card', CARDFEE); } catch (x) {} drawCartBtn(); drawDrawer(); return; }
  if (t.dataset.cx === 'rm') { var rmD = cartItems().filter(function(x){ return ckey(x) === t.dataset.k; })[0]; if (rmD) cartOut(rmD); drawDrawer(); var uB = dr.querySelector('[data-undo]'); if (uB) uB.focus({preventScroll: true}); }
});
document.addEventListener('keydown', function(e){
  if (e.key !== 'Escape') return;
  document.getElementById('cartDrawer').classList.remove('open');
  if (S.srFOpen) { S.srFOpen = false; var yE = window.scrollY; searchPage(S.q, true); window.scrollTo({top: yE, behavior: 'instant'}); }
  if (S.bpFOpen) { S.bpFOpen = false; var bE = BSLUG[S.bpSlug]; if (bE) { var yBe = window.scrollY; brandPage(bE, true); window.scrollTo({top: yBe, behavior: 'instant'}); } }
  if (S.rkFOpen) { S.rkFOpen = false; var yRe = window.scrollY; home(); window.scrollTo({top: yRe, behavior: 'instant'}); }
});
window.addEventListener('hashchange', function(){ var d = document.getElementById('cartDrawer'); if (d) d.classList.remove('open'); });
window.addEventListener('popstate', function(){ var d = document.getElementById('cartDrawer'); if (d) d.classList.remove('open'); });
/* 휴대폰 필터 창: 열 때 방문 기록을 하나 더해, 뒤로 가기를 누르면 화면을 떠나지 않고 창만 닫힌다(고른 조건은 그대로).
   버튼으로 닫으면 그 기록을 바로 지워, 다음 뒤로 가기는 한 번에 이전 화면으로 간다. PC 의 펼침 칸에는 쓰지 않는다 */
var sheetHist = false;
function sheetOpen(){ return !!(S.srFOpen || S.bpFOpen || S.rkFOpen); }
function sheetSync(){
  var top = !!(history.state && history.state.kkS);
  if (sheetOpen()) {
    if (!sheetHist && window.matchMedia && matchMedia('(max-width:760px)').matches) { try { history.pushState({kkN: S.navDepth || 0, kkS: 1}, ''); sheetHist = true; } catch (e) {} }
  } else if (sheetHist) { sheetHist = false; if (top) history.back(); }
}
document.addEventListener('click', function(){ setTimeout(sheetSync, 0); });
document.addEventListener('keydown', function(e){ if (e.key === 'Escape') setTimeout(sheetSync, 0); });
window.addEventListener('popstate', function(){
  if (!sheetHist || (history.state && history.state.kkS)) return;
  sheetHist = false; if (!sheetOpen()) return;
  var y = window.scrollY, sr = S.srFOpen, bp = S.bpFOpen && BSLUG[S.bpSlug]; S.srFOpen = S.bpFOpen = S.rkFOpen = false;
  if (sr) searchPage(S.q, true); else if (bp) brandPage(bp, true); else home();
  window.scrollTo({top: y, behavior: 'instant'});
});
drawCartBtn(); drawFavNav();

/* ===== 현지 소식: 매장에서 봤어요 · 물어보기 · 답글 · 신고 (supabase/local-notes.sql) =====
   로그인하지 않아도 읽을 수 있고, 표가 없거나 시행일 전이면 아무것도 보이지 않는다 */
function nwOn(){ return /^https?:$/.test(location.protocol) && !NW.none && (!LIVE || PF_EARLY || Date.now() >= NW_FROM); }
function nwInit(){
  var sec = document.getElementById('local'); if (!sec || !nwOn()) return;
  var k = sec.dataset.nw;
  if (NW.key !== k) { NW.key = k; NW.list = []; NW.ok = false; NW.open = ''; NW.rep = NW.flag = NW.del = null; NW.all = false; nwLoad(); }
  else nwPaint();
}
function nwLoad(){
  var k = NW.key;
  return fetch(SB_URL + '/rest/v1/local_notes_public?item_key=eq.' + encodeURIComponent(k) + '&order=created_at.desc&limit=200', {headers: {'apikey': SB_KEY}}).then(function(r){
    if (r.status === 404 || r.status === 401 || r.status === 403) { NW.none = true; return null; }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(function(L){ if (NW.key !== k) return; if (L) { NW.list = L; NW.ok = true; } nwPaint(); }).catch(function(e){ console.warn('JP local', e); });
}
function nwPaint(){
  var sec = document.getElementById('local'), on = !!sec && NW.ok && nwOn() && sec.dataset.nw === NW.key;
  if (sec) { sec.hidden = !on; if (on && !sec.querySelector('form')) nwDraw(); }
}
function nwDraw(){ var b = document.getElementById('nwBody'), s = nwItem(); if (b && s) b.innerHTML = nwHtml(s); }
function nwItem(){ return ALL.filter(function(d){ return ckey(d) === NW.key; })[0]; }
function nwAgo(t){
  var m = Math.floor((Date.now() - Date.parse(t)) / 6e4);
  return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : m < 10080 ? Math.floor(m / 1440) + '일 전' : dt(new Date(Date.parse(t) + 324e5).toISOString().slice(0, 10));
}
/* 닉네임이 없는 사람은 이 상품에 글을 쓴 순서대로 「익명 1」「익명 2」. 이름은 회원이 직접 정한 닉네임만 쓴다(카카오 이름·사진은 쓰지 않는다) */
function nwAnon(k){
  var seen = [];
  NW.list.slice().reverse().forEach(function(x){ if (!x.nick && !x.is_op && seen.indexOf(x.author_key) < 0) seen.push(x.author_key); });
  return seen.indexOf(k) + 1;
}
function nwHead(r, tag, asker){
  var no = r.nick || r.is_op ? 0 : nwAnon(r.author_key), nm = r.nick || (r.is_op ? '키라키라' : '익명 ' + no);
  return '<div class="lnw-h"><span class="lnw-av" aria-hidden="true">' + (avImg(r.icon) || (no ? no : esc(nm.charAt(0)))) + '</span><b>' + esc(nm) + '</b>' + (r.is_op ? '<span class="lnw-tag op">운영자</span>' : '') + (asker ? '<span class="lnw-tag by">글쓴이</span>' : '') + (tag ? '<span class="lnw-tag">' + tag + '</span>' : '') + (r.reviewed ? '<span class="lnw-tag ok">구매 후기 있음</span>' : '') + '<time>' + nwAgo(r.created_at) + '</time></div>';
}
/* 되돌릴 수 없는 일을 하기 전에 묻기(현지 소식·구매 후기 삭제, 회원 탈퇴가 함께 쓴다).
   「취소」가 먼저이고 초점도 취소에 가서, 두 번 눌러도 실행되지 않는다. no·ok 는 버튼에 붙일 속성 */
function askBox(label, txt, no, ok, go){
  return '<div class="lnw-ask" role="group" aria-label="' + label + '"><p>' + txt + '</p><div><button type="button" class="lnw-no" ' + no + '>취소</button><button type="button" class="lnw-del" ' + ok + '>' + go + '</button></div></div>';
}
function nwAsk(id, txt, act){
  return askBox('삭제 확인', txt, 'data-nw="' + act + 'x"', 'data-nw="' + act + 'ok" data-id="' + id + '"', '삭제');
}
/* btn 을 잠그고 host 끝에 확인 상자를 붙인다. askOff 는 되돌린다 */
function askOn(btn, host, html){
  btn.disabled = true; host.insertAdjacentHTML('beforeend', html);
  host.lastElementChild.querySelector('.lnw-no').focus({preventScroll: true}); host.lastElementChild.scrollIntoView({block: 'nearest', behavior: 'smooth'});
}
function askOff(host, sel){
  var x = host.querySelector('.lnw-ask'), b = host.querySelector(sel); if (x) x.remove();
  if (b) { b.disabled = false; b.focus({preventScroll: true}); }
}
function nwActs(r, top){
  var mk = myAuthorKey(), mine = !!mk && r.author_key === mk, h = '';
  if (NW.flag === r.id) return '<div class="lnw-fl" role="group" aria-label="신고 이유"><span>왜 신고하시나요?</span>' + [['ad', '광고·거래'], ['abuse', '욕설·비방'], ['privacy', '개인정보'], ['wrong', '틀린 정보']].map(function(x){ return '<button type="button" class="chip" data-nwflag="' + x[0] + '" data-id="' + r.id + '">' + x[1] + '</button>'; }).join('') + '<button type="button" class="lnw-x" data-nw="flagx">취소</button></div>';
  if (NW.del === r.id) {
    var n = NW.list.filter(function(x){ return x.parent === r.id; }).length;
    return nwAsk(r.id, '이 글을 지울까요?' + (n ? ' 달린 답글 ' + n + '개도 함께 지워져요.' : ''), 'del');
  }
  if (top) h += '<button type="button" data-nw="rep" data-id="' + r.id + '">답글 쓰기</button>';
  if (mine || (RV.owner && RV.uid)) h += '<button type="button" data-nw="del" data-id="' + r.id + '">삭제</button>';
  if (!mine) h += '<button type="button" data-nw="flag" data-id="' + r.id + '">신고</button>';
  return '<div class="lnw-a">' + h + '</div>';
}
function nwRow(r){
  var f = r.kind === 'seen' ? [esc(r.store), r.stock === 'yes' ? '재고 있었어요' : '재고 없었어요', r.yen ? '¥' + Number(r.yen).toLocaleString('ja-JP') : '', r.sizes ? '사이즈 ' + esc(r.sizes) : ''].filter(Boolean) : [];
  var R = NW.list.filter(function(x){ return x.parent === r.id; }).reverse();
  return '<article class="lnw-p">' + nwHead(r, r.kind === 'seen' ? '봤어요' : '질문') +
    (f.length ? '<div class="lnw-f">' + f.map(function(x){ return '<span>' + x + '</span>'; }).join('') + '</div>' : '') +
    (r.body ? '<p>' + esc(r.body) + '</p>' : '') + (r.kind === 'seen' && r.seen_on ? '<small class="lnw-d">' + dt(r.seen_on) + '에 봤어요</small>' : '') + nwActs(r, true) +
    (R.length ? '<div class="lnw-r">' + R.map(function(x){ return '<div class="lnw-ri">' + nwHead(x, '', x.author_key === r.author_key) + '<p>' + esc(x.body) + '</p>' + nwActs(x) + '</div>'; }).join('') + '</div>' : '') +
    (NW.rep === r.id ? nwForm('reply', r) : '') + '</article>';
}
function nwForm(kind, p){
  var s = nwItem(), h = '<form class="lnw-form" id="nwForm" data-kind="' + kind + '"' + (p ? ' data-parent="' + p.id + '"' : '') + ' novalidate>';
  if (kind === 'seen') {
    var seen = {}, st = storesOf('@' + s.id).map(function(x){ return String(x.name).replace(/\s*\([^)]*\)\s*$/, ''); }).filter(function(n){ return !seen[n] && (seen[n] = 1); });
    var kst = function(d){ return new Date(Date.now() + 324e5 - d * 864e5).toISOString().slice(0, 10); };
    h += '<div class="lnw-g"><label for="nwSt">어느 매장인가요?</label>' + (st.length ? '<select id="nwSt" name="st"><option value="">매장을 골라 주세요</option>' + st.map(function(n){ return '<option>' + esc(n) + '</option>'; }).join('') + '<option value="*">목록에 없는 매장</option></select>' : '') + '<input name="st2" maxlength="60" placeholder="매장 이름"' + (st.length ? ' hidden aria-label="매장 이름"' : ' id="nwSt"') + '></div>';
    h += '<fieldset class="lnw-g"><legend>재고가 있었나요?</legend><div class="lnw-seg">' + [['yes', '있었어요'], ['no', '없었어요']].map(function(x){ return '<label><input type="radio" name="stock" value="' + x[0] + '"><span>' + x[1] + '</span></label>'; }).join('') + '</div></fieldset>';
    h += '<div class="lnw-2"><div class="lnw-g"><label for="nwOn">언제 봤나요?</label><input id="nwOn" name="on" type="date" value="' + kst(0) + '" min="' + kst(60) + '" max="' + kst(0) + '"></div><div class="lnw-g"><label for="nwYen">가격 (엔, 선택)</label><input id="nwYen" name="yen" type="number" inputmode="numeric" min="100" max="5000000" placeholder="예: ' + (s.yen || 28600) + '"></div></div>';
    h += '<div class="lnw-g"><label for="nwSz">남아 있던 사이즈 (선택)</label><input id="nwSz" name="sizes" maxlength="40" placeholder="예: M, L"></div>';
  }
  h += '<div class="lnw-g"><label for="nwTx">' + (kind === 'seen' ? '한마디 (선택)' : kind === 'ask' ? '무엇이 궁금한가요?' : '답글') + '</label><textarea id="nwTx" name="body" rows="3" maxlength="300" placeholder="' + (kind === 'seen' ? '예: 입어 볼 수 있었고 면세도 됐어요' : kind === 'ask' ? '예: 평소 32 입는데 몇 사이즈가 맞을까요?' : '아는 만큼 알려 주세요') + '"></textarea></div>';
  return h + '<p class="lnw-n">누구나 볼 수 있어요. 연락처, 링크, 대리구매·거래 글은 올릴 수 없어요.</p><p class="k-err" id="nwErr" role="alert"></p><div class="lnw-b"><button type="button" class="lnw-no" data-nw="x">취소</button><button type="submit" class="lnw-go">올리기</button></div></form>';
}
function nwHtml(s){
  var T = NW.list.filter(function(r){ return !r.parent; }), V = NW.all ? T : T.slice(0, 5), lg = RV.db && RV.uid ? '' : ' data-login="1"', h = '';
  if (NW.open) h += nwForm(NW.open);
  else if (!T.length) h += '<div class="lnw-cta"><button type="button" class="lnw-go"' + (lg || ' data-nw="seen"') + '>매장에서 봤어요</button><button type="button" class="lnw-no"' + (lg || ' data-nw="ask"') + '>물어보기</button></div><p class="lnw-n"><span class="ib">아직 소식이 없어요.</span> <span class="ib">' + (lg ? '카카오로 로그인하면 첫 소식을 남길 수 있어요.' : '첫 소식을 남겨 주세요.') + '</span></p>';
  else h += '<div class="lnw-cta"><button type="button" class="lnw-go"' + (lg || ' data-nw="seen"') + '>매장에서 봤어요</button><button type="button" class="lnw-no"' + (lg || ' data-nw="ask"') + '>물어보기</button></div>' + (lg ? '<p class="lnw-n">글을 쓰려면 카카오 로그인이 필요해요. 읽는 것은 로그인 없이도 돼요.</p>' : '');
  h += V.map(nwRow).join('');
  if (T.length > V.length) h += '<button type="button" class="lnw-more" data-nw="all">소식 ' + (T.length - V.length) + '개 더 보기</button>';
  return h;
}
var NW_MSG = {TOO_FAST: '조금 뒤에 다시 올려 주세요. 15초에 한 번씩 쓸 수 있어요.', DAY_LIMIT: '하루에 20개까지 쓸 수 있어요. 내일 다시 써 주세요.', NO_CONTACT: '링크나 연락처가 들어 있어 올릴 수 없어요. 그 부분을 지워 주세요.', NO_PARENT: '원래 글이 지워져 답글을 올릴 수 없어요.', BAD_DATE: '날짜를 다시 골라 주세요. 최근 60일 안의 날짜만 쓸 수 있어요.', NOT_SIGNED_IN: '로그인이 풀렸어요. 다시 로그인해 주세요.'};
function nwErr(e){ var m = String((e && e.message) || ''), k = Object.keys(NW_MSG).filter(function(x){ return m.indexOf(x) >= 0; })[0]; return k ? NW_MSG[k] : /JWT|auth/i.test(m) ? NW_MSG.NOT_SIGNED_IN : '올리지 못했어요. 잠시 후 다시 해 주세요.'; }
document.addEventListener('input', function(e){ if (e.target.closest && e.target.closest('#nwForm')) document.getElementById('nwErr').textContent = ''; });
document.addEventListener('change', function(e){
  if (e.target.id !== 'nwSt' || e.target.tagName !== 'SELECT') return;
  var o = e.target.form.st2; o.hidden = e.target.value !== '*'; if (!o.hidden) o.focus();
});
document.addEventListener('submit', function(e){
  if (e.target.id !== 'nwForm') return;
  e.preventDefault(); if (NW.busy) return;
  var f = e.target, kind = f.dataset.kind, er = document.getElementById('nwErr'), body = f.body.value.trim(), a = {p_item: NW.key, p_kind: kind, p_body: body || null};
  er.textContent = '';
  if (kind === 'seen') {
    var st = f.st && f.st.value !== '*' ? f.st.value : f.st2.value.trim(), sk = f.querySelector('[name=stock]:checked'), y = f.yen.value ? Math.round(Number(f.yen.value)) : null;
    if (!st) { er.textContent = '매장을 골라 주세요.'; (f.st && f.st.value !== '*' ? f.st : f.st2).focus(); return; }
    if (!sk) { er.textContent = '재고가 있었는지 골라 주세요.'; f.querySelector('[name=stock]').focus(); return; }
    if (y !== null && !(y >= 100 && y <= 5000000)) { er.textContent = '가격은 100엔에서 500만 엔 사이로 적어 주세요.'; f.yen.focus(); return; }
    a.p_store = st; a.p_stock = sk.value; a.p_seen_on = f.on.value || null; a.p_yen = y; a.p_sizes = f.sizes.value.trim() || null;
  } else if (body.length < 2) { er.textContent = '두 글자 이상 적어 주세요.'; f.body.focus(); return; }
  if (f.dataset.parent) a.p_parent = f.dataset.parent;
  NW.busy = true; var go = f.querySelector('.lnw-go'); go.disabled = true; go.textContent = '올리는 중';
  Promise.resolve(BE && BE.sb ? BE.sb.rpc('post_local_note', a) : {error: {message: 'NOT_SIGNED_IN'}}).then(function(r){
    if (r.error) throw r.error;
    track('local_note', {kind: kind});
    NW.busy = false; NW.open = ''; NW.rep = null; f.remove();
    return nwLoad().then(function(){ toast(kind === 'ask' ? '<b>질문을 올렸어요</b><span>답글은 이 상품 화면에서 볼 수 있어요.</span>' : kind === 'reply' ? '<b>답글을 올렸어요</b>' : '<b>소식을 올렸어요</b><span>다음에 가는 분들에게 큰 도움이 돼요.</span>'); });
  }).catch(function(x){ NW.busy = false; go.disabled = false; go.textContent = '올리기'; er.textContent = nwErr(x); });
});
document.addEventListener('click', function(e){
  var fb = e.target.closest('[data-nwflag]');
  if (fb) {
    fb.disabled = true;
    BE.sb.rpc('flag_local_note', {p_id: fb.dataset.id, p_reason: fb.dataset.nwflag}).then(function(r){ if (r.error) throw r.error; NW.flag = null; return nwLoad().then(function(){ toast('<b>신고를 받았어요</b><span>운영자가 확인할게요. 알려 주셔서 고마워요.</span>'); }); }).catch(function(x){ fb.disabled = false; toast('<b>신고하지 못했어요</b><span>' + esc(nwErr(x).replace('올리지', '보내지')) + '</span>', true); });
    return;
  }
  var b = e.target.closest('button[data-nw]'); if (!b) return;
  var a = b.dataset.nw, id = b.dataset.id;
  if (/^adm/.test(a)) return nwAdmAct(a, id, b);
  if ((a === 'rep' || a === 'flag') && !(RV.db && RV.uid)) { toast('<b>로그인이 필요해요</b><span>카카오로 로그인한 뒤 답글을 쓰거나 신고할 수 있어요.</span>'); return; }
  if (a === 'delok') {
    b.disabled = true;
    BE.sb.from('local_notes').delete().eq('id', id).then(function(r){ if (r.error) throw r.error; NW.del = null; return nwLoad().then(function(){ toast('<b>글을 지웠어요</b>'); }); }).catch(function(){ b.disabled = false; toast('<b>지우지 못했어요</b><span>잠시 후 다시 해 주세요.</span>', true); });
    return;
  }
  NW.del = a === 'del' ? id : null;
  if (a === 'del') { NW.open = ''; NW.rep = NW.flag = null; }
  if (a === 'seen' || a === 'ask') { NW.open = a; NW.rep = NW.flag = null; }
  if (a === 'rep') { NW.rep = id; NW.open = ''; NW.flag = null; }
  if (a === 'flag') { NW.flag = id; NW.rep = null; NW.open = ''; }
  if (a === 'flagx') NW.flag = null;
  if (a === 'x') { NW.open = ''; NW.rep = null; }
  if (a === 'all') NW.all = true;
  nwDraw();
  if (a === 'del') { var c = document.querySelector('#nwBody [data-nw=delx]'); if (c) c.focus({preventScroll: true}); return; }
  var f = document.getElementById('nwForm'); if (f && a !== 'x') { var n = f.querySelector('select,input:not([hidden]),textarea'); if (n) n.focus({preventScroll: true}); f.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }
});
/* 운영자 전용: 내 절약 화면 아래에 최근 글을 모아 보고 지우거나 다시 보이게 한다 */
function nwAdmin(){
  var box = document.getElementById('nwAdm'); if (!box || !RV.owner || !BE || !BE.sb || NW.none) return;
  BE.sb.from('local_notes').select('id,item_key,kind,store,body,hidden,flag_count,created_at').order('created_at', {ascending: false}).limit(40).then(function(r){
    if (r.error || !r.data) return;
    NW.adm = r.data.sort(function(a, b){ return (b.hidden - a.hidden) || (b.flag_count - a.flag_count); });
    nwAdmDraw();
  });
}
function nwAdmDraw(){
  var box = document.getElementById('nwAdm'), L = NW.adm || []; if (!box) return;
  box.innerHTML = '<div class="sh"><span class="no">운영자에게만 보여요</span><h2>최근 현지 소식</h2></div>' + (L.length ? L.map(function(n){
    var d = ALL.filter(function(x){ return ckey(x) === n.item_key; })[0];
    return '<div class="lnw-adm"><div><small>' + ({seen: '봤어요', ask: '질문', reply: '답글'})[n.kind] + ' · ' + nwAgo(n.created_at) + (n.flag_count ? ' · 신고 ' + n.flag_count + '번' : '') + (n.hidden ? ' · 가려짐' : '') + '</small>' + (d ? '<a href="' + itemHref(d.id) + '" data-item="' + d.id + '">' + esc(itemTitle(d)) + '</a>' : '<b>' + esc(n.item_key) + '</b>') + '<p>' + esc([n.store, n.body].filter(Boolean).join(' · ')) + '</p></div>' + (NW.adel === n.id ? nwAsk(n.id, '이 글을 지울까요?' + (n.kind === 'reply' ? '' : ' 달린 답글이 있으면 함께 지워져요.'), 'admdel') : '<div class="lnw-a">' + (n.hidden ? '<button type="button" data-nw="admshow" data-id="' + n.id + '">다시 보이기</button>' : '') + '<button type="button" data-nw="admdel" data-id="' + n.id + '">삭제</button></div>') + '</div>';
  }).join('') : '<p class="note">아직 올라온 글이 없어요.</p>');
}
function nwAdmAct(a, id, b){
  if (a === 'admdel' || a === 'admdelx') { NW.adel = a === 'admdel' ? id : null; nwAdmDraw(); var c = document.querySelector('#nwAdm [data-nw=admdelx]'); if (c) c.focus({preventScroll: true}); return; }
  NW.adel = null;
  var q = BE.sb.from('local_notes'); b.disabled = true; NW.key = '';
  (a === 'admdelok' ? q.delete() : q.update({hidden: false, kept: true})).eq('id', id).then(function(r){ if (r.error) { b.disabled = false; toast('<b>처리하지 못했어요</b><span>잠시 후 다시 해 주세요.</span>', true); return; } nwAdmin(); });
}

/* ===== 구매 후기 (리뷰·사진) ===== */
var RV = {db:null, user:null, assets:null, uid:null, owner:false, ready:false, err:'', all:{}, open:false, busy:false};
function rvList(k){ var out = []; Object.keys(RV.all).forEach(function(uid){ var m = RV.all[uid] || {}; var r = m[k]; if (r) out.push(Object.assign({uid: uid}, r)); }); return out.sort(function(a, b){ return (b.at || 0) - (a.at || 0); }); }
function stars(n){ var s = ''; for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? 'on' : '') + '">★</i>'; return '<span class="stars">' + s + '</span>'; }
var RL = ['', '별로예요', '그저 그래요', '괜찮아요', '좋아요', '최고예요'];
RV.sort = 'new'; RV.photoOnly = false; RV.rate = 0; RV.files = []; RV.keep = []; RV.authorKey = ''; RV.useView = false;
function sha256Hex16(str){
  var s = String(str || '').trim().toLowerCase();
  if (!s) return Promise.resolve('');
  if (window.crypto && crypto.subtle && typeof TextEncoder !== 'undefined') {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function(buf){
      var a = new Uint8Array(buf), out = '';
      for (var i = 0; i < 8; i++) out += ('0' + a[i].toString(16)).slice(-2);
      return out;
    }, function(){ return ''; });
  }
  return Promise.resolve('');
}
function myAuthorKey(){ return RV.useView ? (RV.authorKey || '') : (RV.uid || ''); }
function starBar(v){ return '<span class="sb" aria-label="5점 만점에 ' + (Math.round(v * 10) / 10) + '점"><span class="bg">★★★★★</span><span class="fg" style="width:' + Math.max(0, Math.min(100, v / 5 * 100)) + '%">★★★★★</span></span>'; }
function rvDate(r){ var t = r.at ? +new Date(r.at) : NaN; return isNaN(t) ? '' : dt(new Date(t + 324e5).toISOString()); }
function rvMonth(m){ var p = String(m || '').match(/^(\d{4})-(\d{2})/); return p ? p[1] + '년 ' + (+p[2]) + '월' : String(m || ''); }
function reviewsHtml(s){
  var k = ckey(s);
  if (!RV.ready) return '<div class="rv-off">' + (RV.err || '후기를 불러오는 중이에요…') + '</div>';
  if (RV.offline) return '<div class="rv-off">' + esc(RV.err || '후기 서버에 연결하지 못했어요.') + '<br><button type="button" class="rv-retry" data-retry="1">다시 연결하기</button></div>';
  var mk = myAuthorKey(), L = rvList(k), mine = mk && RV.all[mk] && RV.all[mk][k], n = L.length;
  var avg = n ? L.reduce(function(a, r){ return a + (r.rating || 0); }, 0) / n : 0;
  var h = '';
  if (n) {
    h += '<div class="kr-sum"><div class="ks-score"><b>' + avg.toFixed(1) + '</b>' + starBar(avg) + '<small>후기 ' + n + '개</small></div><div class="ks-dist">' +
      [5, 4, 3, 2, 1].map(function(v){ var c = L.filter(function(r){ return r.rating === v; }).length; return '<div class="kd"><em>' + v + '점</em><i><b style="width:' + (n ? c / n * 100 : 0) + '%"></b></i><small>' + c + '</small></div>'; }).join('') + '</div></div>';
    var fit = {small:0, true:0, big:0}; L.forEach(function(r){ if (fit[r.fit] != null) fit[r.fit]++; });
    var ft = Object.keys(fit).sort(function(a, b){ return fit[b] - fit[a]; })[0];
    var paid = L.filter(function(r){ return r.yen > 0; }).map(function(r){ return r.yen; });
    var x = [];
    if (fit[ft]) x.push('사이즈 <b>' + {small:'작게 나옴', true:'정사이즈', big:'크게 나옴'}[ft] + '</b> ' + Math.round(fit[ft] / n * 100) + '%');
    if (paid.length) x.push('실구매가 <b>¥' + Math.min.apply(null, paid).toLocaleString('ja-JP') + (paid.length > 1 ? ' ~ ¥' + Math.max.apply(null, paid).toLocaleString('ja-JP') : '') + '</b> (' + paid.length + '명)');
    if (x.length) h += '<div class="kx">' + x.map(function(t){ return '<span>' + t + '</span>'; }).join('') + '</div>';
    var ph = []; L.forEach(function(r){ (r.photos || []).forEach(function(p){ ph.push(p); }); });
    if (ph.length) h += '<div class="kph-strip" aria-label="사진 후기">' + ph.slice(0, 8).map(function(p, i){ return '<a href="' + esc(p.url) + '" target="_blank" rel="noopener"><img src="' + esc(p.url) + '" alt="사용자가 올린 상품 사진" loading="lazy">' + (i === 7 && ph.length > 8 ? '<span class="more">+' + (ph.length - 8) + '</span>' : '') + '</a>'; }).join('') + '</div>';
  }
  var taps = function(attr, on){ return '<div class="k-tap">' + [1, 2, 3, 4, 5].map(function(v){ return '<button type="button" ' + attr + ' data-rate="' + v + '" aria-label="' + v + '점" class="' + (v <= on ? 'on' : '') + '">★</button>'; }).join('') + '</div>'; };
  if (RV.db) {
    if (RV.open) h += formHtml(s, mine);
    else if (!n && !mine) h += '<div class="k-none k-empty"><p class="lnw-n">아직 후기가 없어요</p><button type="button" class="k-write" data-rvact="open">후기 쓰기</button></div>';
    else h += '<div class="k-cta"><span>' + (mine ? '내가 남긴 별점' : '이 상품, 어땠나요?') + '</span>' + taps('data-rvact="open"', mine ? mine.rating : 0) + (mine ? '<button type="button" class="k-edit" data-rvact="open" data-rate="' + mine.rating + '">내 후기 수정</button>' : '<small>별을 누르면 사진과 실구매 후기를 남길 수 있어요</small>') + '</div>';
  } else {
    h += n ? '<div class="k-cta"><span>이 상품, 어땠나요?</span>' + taps('data-login="1"', 0) + '<small>카카오로 로그인하면 별점과 사진 후기를 남길 수 있어요</small></div>'
      : '<div class="k-none k-empty"><p class="lnw-n">아직 후기가 없어요</p><button type="button" class="kakao-btn" data-login="1">' + KAKAO_SVG + '카카오 로그인</button></div>';
  }
  if (!n) return h;
  h += '<div class="k-sort" role="group" aria-label="후기 정렬">' + [['new', '최신순'], ['high', '별점 높은순'], ['low', '별점 낮은순']].map(function(o){ return '<button type="button" data-rvsort="' + o[0] + '" class="' + (RV.sort === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '<button type="button" data-rvsort="photo" class="' + (RV.photoOnly ? 'on' : '') + '">사진 후기만</button></div>';
  var V = L.slice();
  if (RV.photoOnly) V = V.filter(function(r){ return r.photos && r.photos.length; });
  if (RV.sort === 'high') V.sort(function(a, b){ return b.rating - a.rating || b.at - a.at; });
  if (RV.sort === 'low') V.sort(function(a, b){ return a.rating - b.rating || b.at - a.at; });
  h += V.length ? '<div class="rv-list k">' + V.map(function(r){
    var isMine = !!mk && r.uid === mk, canDel = RV.db && (isMine || (RV.owner && !RV.useView)), nm = r.nick || '익명';
    return '<article class="rvi k"><div class="rh"><div class="who"><span class="av" aria-hidden="true">' + (avImg((RV.all[r.uid] || {})._icon) || esc(nm.charAt(0))) + '</span><b>' + esc(nm) + '</b></div>' + (r.receipt ? '<span class="vb">영수증 있음</span>' : '') + (r.save > 0 ? '<span class="sv">' + fmt(r.save) + '원 아낌</span>' : '') + (canDel ? '<button type="button" class="rv-del" data-rvact="del"' + (isMine ? ' data-mine="1"' : ' data-uid="' + esc(r.uid) + '"') + ' style="margin-left:auto">삭제</button>' : '') + '</div>' +
      '<div class="kst">' + starBar(r.rating) + '<span>' + (r.month ? esc(rvMonth(r.month)) + ' 구매' : rvDate(r)) + '</span></div>' +
      (r.photos && r.photos.length ? '<div class="ph">' + r.photos.map(function(p){ return '<a href="' + esc(p.url) + '" target="_blank" rel="noopener"><img src="' + esc(p.url) + '" alt="사용자가 올린 상품 사진" loading="lazy"></a>'; }).join('') + '</div>' : '') +
      (r.text ? '<p>' + esc(r.text) + '</p>' : '') +
      '<div class="rm2">' + [r.size ? '사이즈 ' + esc(r.size) : '', r.fit ? {small:'작게 나옴', true:'정사이즈', big:'크게 나옴'}[r.fit] : '', r.store ? esc(r.store) : '', r.yen ? '¥' + Number(r.yen).toLocaleString('ja-JP') : ''].filter(Boolean).map(function(x){ return '<span>' + x + '</span>'; }).join('') + '</div></article>';
  }).join('') + '</div>' : '<p class="rv-empty">조건에 맞는 후기가 없어요.</p>';
  return h;
}
var CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
function photoTiles(){
  var keep = RV.keep || [], files = RV.files || [], h = '';
  keep.forEach(function(p, i){ h += '<div class="k-ph"><img src="' + esc(p.url) + '" alt="올린 사진"><button type="button" data-rmph="k' + i + '" aria-label="사진 빼기">✕</button></div>'; });
  files.forEach(function(f, i){ h += '<div class="k-ph"><img src="' + f._u + '" alt="고른 사진"><button type="button" data-rmph="f' + i + '" aria-label="사진 빼기">✕</button></div>'; });
  if (keep.length + files.length < 5) h += '<label class="k-add" for="rvPh">' + CAM + '<span>' + (keep.length + files.length) + '/5</span></label>';
  return h;
}
function formHtml(s, mine){
  var m = mine || {}, rate = RV.rate || m.rating || 0;
  var fits = [['small', '작게 나옴'], ['true', '정사이즈'], ['big', '크게 나옴'], ['', '잘 모름']];
  return '<form class="rv-form k" id="rvForm" data-k="' + esc(ckey(s)) + '" novalidate>' +
    '<div class="k-rate"><p>상품은 어떠셨나요?</p><div class="k-stars" role="radiogroup" aria-label="별점">' + [1, 2, 3, 4, 5].map(function(v){ return '<button type="button" role="radio" aria-checked="' + (rate === v) + '" aria-label="' + v + '점" data-setrate="' + v + '" class="' + (v <= rate ? 'on' : '') + '">★</button>'; }).join('') + '</div><b class="k-lbl" id="rvLbl">' + (rate ? RL[rate] : '별을 눌러 주세요') + '</b><input type="hidden" name="rating" value="' + rate + '"><p class="k-err" id="rvErrRate"></p></div>' +
    '<div class="fg"><label for="rvPh">사진 <small>(선택 · 최대 5장, 직접 찍은 사진만)</small></label><div class="k-photos" id="rvPhotos">' + photoTiles() + '</div><input id="rvPh" type="file" accept="image/*" multiple hidden></div>' +
    '<div class="fg"><label for="rvText">후기</label><textarea id="rvText" name="text" maxlength="600" rows="4" placeholder="착용감, 소재, 사이즈, 매장 분위기 등을 알려 주세요 (5자 이상)">' + esc(m.text || '') + '</textarea><div class="k-cnt"><span id="rvCnt">' + (m.text || '').length + '</span>/600</div><p class="k-err" id="rvErrText"></p></div>' +
    '<details class="more2"' + (m.yen || m.size ? ' open' : '') + '><summary>사이즈 · 산 가격 더하기 (선택 · 내 절약 금액에 쌓여요)</summary>' +
    '<div class="fg"><label>사이즈감</label><div class="seg4">' + fits.map(function(f){ return '<label><input type="radio" name="fit" value="' + f[0] + '"' + ((m.fit || '') === f[0] ? ' checked' : '') + '><span>' + f[1] + '</span></label>'; }).join('') + '</div></div>' +
    '<div class="fg"><label for="rvYen">실제 낸 가격 (엔, 세금 포함 영수증 금액)</label><input id="rvYen" name="yen" type="number" min="0" max="5000000" inputmode="numeric" placeholder="예: ' + (s.yen || 10000) + '" value="' + (m.yen || '') + '"></div>' +
    '<div class="prev" id="rvPrev">' + previewHtml(s, m.yen || '') + '</div>' +
    '<div class="g2"><div class="fg"><label for="rvSize">구매 사이즈</label><input id="rvSize" name="size" maxlength="20" placeholder="예: 32, M, 2" value="' + esc(m.size || '') + '"></div><div class="fg"><label for="rvStore">구매 매장</label><input id="rvStore" name="store" maxlength="40" placeholder="예: BEAMS 하라주쿠" value="' + esc(m.store || '') + '"></div></div>' +
    '<div class="g2"><div class="fg"><label for="rvMonth">구매 시기</label><input id="rvMonth" name="month" type="month" value="' + esc(m.month || '') + '"></div><div class="fg"><label for="rvNick">닉네임</label><input id="rvNick" name="nick" maxlength="16" placeholder="비워 두면 익명" value="' + esc(RV.prof ? myNick() : (m.nick || myNick())) + '"><small class="rv-nick-note">' + (RV.profOK && pfOpen() ? '바꾸면 내 후기 모두에 적용돼요. ' : '') + '카카오 이름은 공개되지 않아요</small></div></div>' +
    '<label class="ck"><input type="checkbox" name="receipt"' + (m.receipt ? ' checked' : '') + '> 영수증을 가지고 있습니다 (카드번호·이름이 보이는 영수증 사진은 올리지 마세요)</label></details>' +
    '<label class="ck"><input type="checkbox" name="agree"' + (mine ? ' checked' : '') + '> 직접 산 상품이고, 내 후기가 키라키라에 게시되는 것에 동의합니다.</label><p class="k-err" id="rvErrAgree"></p>' +
    '<div class="fa"><button type="button" class="rv-cancel" data-rvact="cancel">취소</button><button type="submit" class="rv-submit">' + (mine ? '후기 수정하기' : '후기 올리기') + '</button></div><p class="rv-msg" id="rvMsg" role="status"></p></form>';
}
function shrink(file){
  return new Promise(function(res){
    if (!window.createImageBitmap || !/^image\//.test(file.type) || /gif|svg/.test(file.type)) return res(file);
    createImageBitmap(file).then(function(bmp){
      var m = 1600, r = Math.min(1, m / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * r); c.height = Math.round(bmp.height * r);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      c.toBlob(function(b){ res(b ? new File([b], 'photo.jpg', {type: 'image/jpeg'}) : file); }, 'image/jpeg', 0.85);
    }, function(){ res(file); });
  });
}
document.addEventListener('click', function(e){
  var t = e.target.closest('[data-rvact="open"]');
  if (t) { var sec = app.querySelector('.rvw'), s0 = sec && ALL.filter(function(d){ return ckey(d) === sec.dataset.rv; })[0]; var mk0 = myAuthorKey(), mine = s0 && mk0 && RV.all[mk0] && RV.all[mk0][ckey(s0)]; RV.rate = Number(t.dataset.rate) || (mine ? mine.rating : 0); RV.files = []; RV.keep = mine && mine.photos ? mine.photos.slice() : []; }
  var c = e.target.closest('[data-rvact="cancel"]'); if (c) { RV.rate = 0; RV.files = []; RV.keep = []; }
  var sr = e.target.closest('[data-setrate]');
  if (sr) { var v = Number(sr.dataset.setrate), f = document.getElementById('rvForm'); RV.rate = v; f.rating.value = v; f.querySelectorAll('[data-setrate]').forEach(function(b){ var on = Number(b.dataset.setrate) <= v; b.classList.toggle('on', on); b.setAttribute('aria-checked', Number(b.dataset.setrate) === v); }); document.getElementById('rvLbl').textContent = RL[v]; document.getElementById('rvErrRate').textContent = ''; }
  var rm = e.target.closest('[data-rmph]');
  if (rm) { var id = rm.dataset.rmph, i = Number(id.slice(1)); if (id[0] === 'k') RV.keep.splice(i, 1); else RV.files.splice(i, 1); document.getElementById('rvPhotos').innerHTML = photoTiles(); }
  var so = e.target.closest('[data-rvsort]');
  if (so) { if (so.dataset.rvsort === 'photo') RV.photoOnly = !RV.photoOnly; else RV.sort = so.dataset.rvsort; rvRefresh(); }
}, true);
document.addEventListener('change', function(e){
  if (e.target.name === 'agree' && e.target.closest('#rvForm')) { var ea = document.getElementById('rvErrAgree'); if (ea && e.target.checked) ea.textContent = ''; }
  if (e.target.id !== 'rvPh') return;
  var room = 5 - RV.keep.length - RV.files.length;
  Array.prototype.slice.call(e.target.files || [], 0, Math.max(0, room)).forEach(function(f){ if (/^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name)) { f._u = URL.createObjectURL(f); RV.files.push(f); } });
  e.target.value = '';
  document.getElementById('rvPhotos').innerHTML = photoTiles();
});
document.addEventListener('input', function(e){
  if (e.target.id === 'rvText') { document.getElementById('rvCnt').textContent = e.target.value.length; if (e.target.value.trim().length >= 5) document.getElementById('rvErrText').textContent = ''; }
});
function paidWon(yen){ return yen * RATE / 100 / 1.1; }
function previewHtml(s, v){
  var y = Number(v) || 0;
  if (!y) return s.kr ? '산 가격을 넣으면 한국 판매가(' + fmt(s.kr) + '원)와 비교해 아낀 금액을 계산해요.' : '이 상품은 한국 판매가가 없어 「일본 득템」으로 적립돼요.';
  if (!s.kr) return '면세 환급 기준 ' + fmt(paidWon(y)) + '원 · <b>일본 득템 +1</b>';
  var sv = s.kr - paidWon(y);
  return sv > 0 ? '면세 환급 기준 ' + fmt(paidWon(y)) + '원 → <b>+' + fmt(sv) + '원 적립 예정</b>' : '한국보다 ' + fmt(-sv) + '원 더 냈어요. 후기는 다른 사람에게 큰 도움이 돼요.';
}
/* 프로필 아이콘. 이름은 supabase profiles.icon 에 저장되므로 이미 쓰는 이름은 바꾸거나 지우지 말 것 */
var AVATARS = [['pearl','진주 귀걸이를 한 소녀'],['ermine','흰 족제비를 안은 여인'],['veil','흰 베일을 쓴 여인'],['mona','모나리자'],['cat','고양이'],['jacket','재킷'],['denim','데님'],['shoes','신발'],['bag','가방'],['cap','모자']];
function avName(ic){ var a = AVATARS.filter(function(x){ return x[0] === ic; })[0]; return a ? a[1] : ''; }
function avImg(ic){ return avName(ic) ? '<img class="pf-av" src="' + absAsset('img/avatar/' + ic + '.webp') + '" alt="" width="240" height="240">' : ''; }
/* 개인정보처리방침을 바꾸면 7일 전부터 알리기로 했으므로 실제 사이트에서는 시행일부터 편집을 연다. 미리보기에서는 바로 열린다 */
var PF_FROM = Date.parse('2026-12-31T00:00:00+09:00');
/* 운영자가 먼저 시험할 때: 주소 뒤에 ?pf=1 을 붙여 한 번 들어온 브라우저에서는 시행일 전에도 편집 버튼이 보인다 */
var PF_EARLY = false;
try { if (/[?&]pf=1(&|$)/.test(location.search)) localStorage.setItem('jp_pf', '1'); PF_EARLY = localStorage.getItem('jp_pf') === '1'; } catch (e) {}
var LIVE = /^(www\.)?kirakira-jp\.shop$|^kirakira-3f0c2\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
function pfOpen(){ return !LIVE || (RV.profOK === true && (PF_EARLY || Date.now() >= PF_FROM)); }
function nickBad(n){
  if (Array.from(n).length > 16) return '닉네임은 16자까지 쓸 수 있어요.';
  if (/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFEFF]/.test(n)) return '보이지 않는 글자가 들어 있어요. 다시 입력해 주세요.';
  if (/(운영자|관리자|키라키라|kirakira|^admin|admin$)/.test(n.toLowerCase().replace(/[^0-9a-z가-힣]/g, ''))) return '운영자로 오해할 수 있는 닉네임은 쓸 수 없어요.';
  return '';
}
function loadProf(id){
  if (!BE || !BE.sb || !id) return;
  BE.sb.from('profiles').select('nick,icon').eq('user_id', id).maybeSingle().then(function(x){
    if (RV.uid !== id) return;
    RV.profOK = !x.error; RV.prof = x.data ? {nick: x.data.nick || '', icon: x.data.icon || ''} : null; rvRefresh();
  }, function(){});
}
function saveProf(nick, icon){
  return BE.sb.rpc('save_my_profile', {p_nick: nick, p_icon: icon}).then(function(x){
    if (x.error) throw x.error;
    RV.profOK = true; RV.prof = {nick: nick, icon: icon};
    return BE.load().catch(function(){});
  });
}
function profDialog(){
  var old = document.getElementById('pfDlg'); if (old) old.remove();
  var st = {nick: myNick(), icon: myIcon()}, d = document.createElement('dialog');
  d.id = 'pfDlg'; d.className = 'pf'; d.setAttribute('aria-labelledby', 'pfH');
  d.innerHTML = '<form novalidate><div class="pf-top"><h2 id="pfH" tabindex="-1" autofocus>프로필 편집</h2><button type="button" class="pf-x" data-pfx="1" aria-label="닫기">✕</button></div>' +
    '<div class="pf-now"><span id="pfAv"></span><div><b id="pfNm"></b><small id="pfIc"></small></div></div>' +
    '<label class="lb0" for="pfNick">닉네임</label><input id="pfNick" type="text" maxlength="16" autocomplete="off" placeholder="비워 두면 익명" value="' + esc(st.nick) + '"><p class="pf-h">16자까지 쓸 수 있고, 내가 쓴 후기 모두에 보여요. 카카오 이름은 공개되지 않아요.</p>' +
    '<span class="lb0" id="pfGl">아이콘</span><div class="pf-g" role="radiogroup" aria-labelledby="pfGl">' + AVATARS.map(function(a){ return '<label title="' + a[1] + '"><input type="radio" name="icon" value="' + a[0] + '" aria-label="' + a[1] + '"' + (st.icon === a[0] ? ' checked' : '') + '>' + avImg(a[0]) + '</label>'; }).join('') + '</div>' +
    '<button type="button" class="pf-no" data-pfno="1">아이콘 없이 쓰기</button><p class="pf-msg" id="pfMsg" role="alert"></p>' +
    '<div class="pf-a"><button type="button" data-pfx="1">취소</button><button type="submit" class="ok">저장</button></div>' +
    '<p class="pf-cr">명화 그림 4장: <a href="https://www.figma.com/community/file/984211592210370699" target="_blank" rel="noopener">Yan Liu</a> 작품을 잘라서 사용 (<a href="https://creativecommons.org/licenses/by/4.0/deed.ko" target="_blank" rel="noopener">CC BY 4.0</a>)</p></form>';
  document.body.appendChild(d);
  var f = d.querySelector('form'), inp = d.querySelector('#pfNick'), msg = d.querySelector('#pfMsg'), ok = d.querySelector('.ok'), busy = false;
  function draw(){ d.querySelector('#pfAv').innerHTML = avImg(st.icon) || USER_SVG; d.querySelector('#pfNm').textContent = inp.value.trim() || '익명'; d.querySelector('#pfIc').textContent = avName(st.icon) || '아이콘 없음'; }
  draw();
  inp.addEventListener('input', function(){ msg.textContent = ''; draw(); });
  d.addEventListener('change', function(e){ if (e.target.name === 'icon') { st.icon = e.target.value; draw(); } });
  d.addEventListener('click', function(e){
    if (e.target.closest('[data-pfx]') && !busy) return d.close();
    if (e.target.closest('[data-pfno]')) { st.icon = ''; d.querySelectorAll('[name=icon]').forEach(function(x){ x.checked = false; }); draw(); }
  });
  d.addEventListener('cancel', function(e){ if (busy) e.preventDefault(); });
  d.addEventListener('close', function(){ d.remove(); var b = app.querySelector('[data-pfopen]'); if (b) b.focus({preventScroll: true}); });
  f.addEventListener('submit', function(e){
    e.preventDefault(); if (busy) return;
    var n = inp.value.trim().replace(/\s+/g, ' '), bad = nickBad(n);
    if (bad) { msg.textContent = bad; inp.focus(); return; }
    busy = true; ok.disabled = true; ok.textContent = '저장 중…'; msg.textContent = '';
    saveProf(n, st.icon).then(function(){ busy = false; d.close(); rvRefresh(); toast('<b>프로필을 저장했어요</b><span>내가 쓴 후기와 절약 순위에도 바로 보여요.</span>'); }, function(err){
      busy = false; ok.disabled = false; ok.textContent = '저장'; console.warn('JP profile', err);
      var t = String((err && err.code) || '') + ' ' + String((err && err.message) || '');
      msg.textContent = /PGRST202|42883|42P01|PGRST205/.test(t) ? '프로필 저장 준비가 아직 끝나지 않았어요. (Supabase 설정 필요)' : /23514/.test(t) ? '쓸 수 없는 닉네임이에요. 다르게 적어 주세요.' : /JWT|28000|42501|not signed/i.test(t) ? '로그인이 풀렸어요. 다시 로그인해 주세요.' : '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
    });
  });
  if (d.showModal) d.showModal(); else d.setAttribute('open', '');
}
function myIcon(){ if (RV.prof) return RV.prof.icon; var mk = myAuthorKey(), m = mk && RV.all[mk]; return (m && m._icon) || ''; }
function myNick(){ if (RV.prof) return RV.prof.nick; var mk = myAuthorKey(), m = mk && RV.all[mk]; return (m && m._profile && m._profile.nick) || ''; }
function meId(){
  var n = myNick(), can = BE && BE.mode === 'sb' && pfOpen();
  return '<div class="me-id"><span class="me-av" aria-hidden="true">' + (avImg(myIcon()) || USER_SVG) + '</span><div class="me-idt"><span class="kick">MY SAVINGS</span><b class="me-nm' + (n ? '' : ' none') + '">' + esc(n || (can ? '닉네임을 정해 주세요' : '내 계정')) + '</b></div>' + (can ? '<button type="button" class="me-ed" data-pfopen="1">프로필 편집</button>' : '') + '</div>';
}
var USER_SVG = '<svg class="uico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4.5 20c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7" fill="currentColor"/></svg>';
var KAKAO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8s-4.5-8-10-8z"/></svg>';
function loginCta(label){ return '<button type="button" class="kakao-btn" data-login="1">' + KAKAO_SVG + esc(label) + '</button><p class="rv-note">로그인하면 후기를 남길 때마다 아낀 금액이 「내 절약 금액」에 쌓여요.</p>'; }
function userStats(uid){
  var m = RV.all[uid] || {}, list = [];
  Object.keys(m).forEach(function(k){ if (k.charAt(0) === '_') return; var r = m[k]; var d = ALL.filter(function(x){ return ckey(x) === k; })[0]; list.push({k: k, r: r, d: d}); });
  var total = list.reduce(function(a, x){ return a + Math.max(0, x.r.save || 0); }, 0);
  return {list: list.sort(function(a, b){ return (b.r.at || 0) - (a.r.at || 0); }), total: total, n: list.length, nick: (m._profile && m._profile.nick) || ''};
}
var LEVELS = [[0,'새싹 쇼퍼'],[30000,'득템러'],[100000,'환율 헌터'],[300000,'일본 쇼핑 고수'],[1000000,'키라키라 마스터']];
function levelOf(total){ var cur = LEVELS[0], next = null; LEVELS.forEach(function(l, i){ if (total >= l[0]) { cur = l; next = LEVELS[i + 1] || null; } }); return {name: cur[1], at: cur[0], next: next}; }
function drawMyBtn(){
  var b = document.getElementById('myBtn'); if (!b) return;
  var lb = document.getElementById('loginBtn'); if (lb) lb.hidden = !(!RV.uid && /^https?:$/.test(location.protocol));
  if (!RV.db || !RV.uid) { b.hidden = true; return; }
  var st = userStats(myAuthorKey()); b.hidden = false;
  b.setAttribute('aria-label', '내 절약 금액 ' + fmt(st.total) + '원');
  b.innerHTML = (avImg(myIcon()) || USER_SVG) + '<span>내 절약</span><b>' + fmt(st.total) + '원</b>';
}
/* bad: 하지 못한 일을 알릴 때만. 그때만 빨간 글씨와 느낌표를 쓴다 */
function toast(html, bad){
  var t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.setAttribute('role', bad ? 'alert' : 'status'); t.innerHTML = html; document.body.appendChild(t);
  setTimeout(function(){ t.classList.add('out'); }, 3600); setTimeout(function(){ t.remove(); }, 4200);
}
function mePage(){
  var h = '<div class="wrap me"><button type="button" class="back" data-back="1">← 뒤로</button>';
  if (!BE && !RV.offline && /^https?:$/.test(location.protocol)) { ensureSupabase().catch(function(){}); }
  if (!RV.ready) { app.innerHTML = h + '<p class="rv-off">불러오는 중이에요…</p></div>'; return; }
  if (!RV.db || !RV.uid) { app.innerHTML = h + '<div class="me-hero"><span class="kick">MY SAVINGS</span><h1>내 절약 금액</h1>' + (RV.offline ? '<p>' + esc(RV.err || '로그인 서버에 연결하지 못했어요.') + '</p><button type="button" class="rv-retry" data-retry="1">다시 연결하기</button>' : '<p>카카오로 로그인하고 후기를 남기면 아낀 금액이 계속 쌓여요.</p>' + loginCta('카카오로 시작하기')) + '</div></div>'; return; }
  var mk = myAuthorKey(), st = userStats(mk), lv = levelOf(st.total), pct = lv.next ? Math.min(100, (st.total - lv.at) / (lv.next[0] - lv.at) * 100) : 100;
  if (st.n === 0) {
    h += '<div class="me-hero me-hero-empty">' + meId() + '<h1 class="me-empty-h">아직 기록이 없어요</h1><p class="me-empty-p">첫 후기를 남기면 여기에 절약 금액이 쌓여요</p></div>';
  } else {
    h += '<div class="me-hero">' + meId() + '<h1>지금까지 <em>' + fmt(st.total) + '원</em> 아꼈어요</h1>' +
      '<div class="lv"><span class="lvb">' + lv.name + '</span>' + (lv.next ? '<span>' + lv.next[1] + '까지 ' + fmt(lv.next[0] - st.total) + '원</span>' : '<span>최고 등급이에요</span>') + '</div><div class="lvbar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="me-stat"><div><b>' + st.n + '</b><span>남긴 후기</span></div><div><b>' + st.list.filter(function(x){ return !x.d || !x.d.kr; }).length + '</b><span>일본 득템</span></div><div><b>' + fmt(st.total / st.n) + '원</b><span>한 개당 평균 절약</span></div></div></div>';
  }
  if (st.n === 0) {
    var ico1 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>';
    var ico2 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>';
    var ico3 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.9L12 16.4 6.8 19.2l1-5.9-4.3-4.1 5.9-.9L12 3z"/></svg>';
    var arr3 = '<div class="me-sarr" aria-hidden="true"><span class="arr-h">→</span><span class="arr-v">↓</span></div>';
    h += '<section class="me-empty"><h2>일본에서 산 상품을 기록해 보세요</h2>' +
      '<div class="me-steps">' +
      '<div class="me-step"><span class="me-sico" aria-hidden="true">' + ico1 + '</span><div class="me-stxt"><small>STEP 01</small><b>상품 찾기</b></div></div>' + arr3 +
      '<div class="me-step"><span class="me-sico" aria-hidden="true">' + ico2 + '</span><div class="me-stxt"><small>STEP 02</small><b>일본에서 구매</b></div></div>' + arr3 +
      '<div class="me-step"><span class="me-sico" aria-hidden="true">' + ico3 + '</span><div class="me-stxt"><small>STEP 03</small><b>후기 남기면 절약 금액이 쌓여요</b></div></div>' +
      '</div><div class="me-acts"><a class="me-btn pri" href="#/ranking">절약률 순위 보기</a><a class="me-btn sec" href="#/saved">관심 상품 보기</a></div></section>';
  } else {
    h += '<section class="blk"><div class="sh"><span class="no">MY HAUL · 내가 산 것</span><h2>내가 산 것</h2></div><div class="haul">' + st.list.map(function(x){
      var d = x.d, r = x.r; return '<a class="hl" href="' + (d ? itemHref(d.id) : '#/me') + '"' + (d ? ' data-item="' + d.id + '"' : '') + '><div><small>' + esc(d ? d.ko : '') + (r.month ? ' · ' + esc(rvMonth(r.month)) : '') + '</small><b>' + esc(d ? itemTitle(d) : '삭제된 상품') + '</b><span>' + (r.yen ? '¥' + Number(r.yen).toLocaleString('ja-JP') : '가격 미입력') + (r.store ? ' · ' + esc(r.store) : '') + '</span></div><em>' + (r.save > 0 ? '+' + fmt(r.save) + '원' : (d && !d.kr ? '일본 득템' : '0원')) + '</em></a>';
    }).join('') + '</div></section>';
    var board = Object.keys(RV.all).map(function(uid){ var s2 = userStats(uid); return {uid: uid, nick: s2.nick, icon: (RV.all[uid] || {})._icon, total: s2.total, n: s2.n}; }).filter(function(x){ return x.n; }).sort(function(a, b){ return b.total - a.total; }).slice(0, 10);
    if (board.length >= 3) {
      h += '<section class="blk"><div class="sh"><span class="no">LEADERBOARD · 득템왕</span><h2>절약 순위</h2></div><ol class="board">' + board.map(function(x, i){ return '<li class="' + (mk && x.uid === mk ? 'me1' : '') + '"><span class="bk1">' + (i + 1) + '</span><span class="bk-av" aria-hidden="true">' + (avImg(x.icon) || USER_SVG) + '</span><b>' + esc(x.nick || '익명') + (mk && x.uid === mk ? ' (나)' : '') + '</b><small>후기 ' + x.n + '개</small><em>' + fmt(x.total) + '원</em></li>'; }).join('') + '</ol></section>';
    }
  }
  if (RV.owner) h += '<section class="blk" id="nwAdm"></section>';
  h += (BE && BE.mode === 'sb' ? '<section class="me-acct"><h3 class="me-acct-h">계정</h3><div class="me-acct-btns"><button type="button" class="logout" data-logout="1">로그아웃</button><button type="button" class="withdraw" data-withdraw="1">회원 탈퇴</button></div></section>' : '') + '</div>';
  app.innerHTML = h; window.scrollTo(0, 0); nwAdmin();
}
app.addEventListener('input', function(e){ if (e.target.id === 'rvYen') { var sec = app.querySelector('.rvw'), s = sec && ALL.filter(function(d){ return ckey(d) === sec.dataset.rv; })[0]; if (s) document.getElementById('rvPrev').innerHTML = previewHtml(s, e.target.value); } });
function totalSaved(){ var sum = 0, n = 0; Object.keys(RV.all || {}).forEach(function(uid){ var m = RV.all[uid] || {}; Object.keys(m).forEach(function(k){ if (k.charAt(0) === '_') return; n++; sum += Math.max(0, m[k].save || 0); }); }); return {sum: Math.round(sum), n: n}; }
function saveBarInner(){
  var ts = totalSaved();
  if (ts.n > 0 && ts.sum > 0) {
    return '<div class="sb-l"><div class="sb-t">사용자들이 지금까지 <em><span class="totSave" data-v="' + ts.sum + '">' + fmt(ts.sum) + '</span>원</em> 아꼈어요</div><div class="sb-s">실구매 후기 <span class="totN">' + ts.n + '</span>건에 기록된 절약 금액 합계예요.</div></div><a class="sb-a" href="#/me">내 절약 금액 보기 →</a>';
  }
  return '<div class="sb-l"><div class="sb-t">일본에서 산 상품, 얼마나 아꼈는지 기록해 보세요</div><div class="sb-s">카카오 로그인 후 후기를 남기면 개인·전체 누적 절약 금액이 자동으로 쌓여요.</div></div><a class="sb-a" href="#/me">내 절약 기록 시작하기 →</a>';
}
function drawTotal(){
  var sb = document.getElementById('saveBar'), prevEl = sb && sb.querySelector('.totSave'), prevV = prevEl ? Number(prevEl.dataset.v || 0) : 0;
  if (sb) { sb.innerHTML = saveBarInner(); var ne = sb.querySelector('.totSave'); if (ne) ne.dataset.v = prevV; }
  var ts = totalSaved();
  app.querySelectorAll('.totSave').forEach(function(el){ var from = Number(el.dataset.v || 0), to = ts.sum; el.dataset.v = to; if (RM || from === to) { el.textContent = fmt(to); return; } var t0 = null; (function step(now){ if (!t0) t0 = now; var k = Math.min(1, (now - t0) / 1200), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); })(performance.now()); });
  app.querySelectorAll('.totN').forEach(function(el){ el.textContent = ts.n; });
}
function rvRefresh(){
  drawTotal();
  drawMyBtn(); if (/^#\/me/.test(location.hash)) { mePage(); return; }
  var sec = app.querySelector('.rvw'); if (sec) { var s = ALL.filter(function(d){ return ckey(d) === sec.dataset.rv; })[0]; if (s) { syncRvFold(s); if (!app.querySelector('#rvForm')) document.getElementById('rvBody').innerHTML = reviewsHtml(s); } }
  paintPhotos(); nwPaint();
}
var KMAP = null;
function itemByKey(k){ if (!KMAP) { KMAP = {}; ALL.forEach(function(d){ KMAP[ckey(d)] = d; }); } return KMAP[k]; }
function photoUrl(u, w){
  var s = String(u || '').replace(/["\\)]/g, '');
  if (!s) return '';
  if (w && /cdn\.shopify\.com|\/cdn\/shop\//i.test(s) && s.indexOf('width=') < 0) return s + (s.indexOf('?') >= 0 ? '&' : '?') + 'width=' + w;
  return s;
}
/* 상품 화면 사진 바로 아래의 「사진 출처」. 사진이 여러 장이면 지금 보이는 사진의 출처를 적는다 */
/* 영업시간 글 속의 전화번호가 중간에서 줄이 바뀌지 않게 한 덩어리로 묶는다 */
function telKeep(t){ return esc(t).replace(/\(?TEL\s*[\d-]+\)?/g, '<span class="ib">$&</span>'); }
function setSrc(el, text, href){
  var a = el.classList.contains('dimg') && el.parentNode && el.parentNode.querySelector('.dsrc'); if (!a) return;
  a.hidden = !text; a.innerHTML = esc(text || '').replace(/^사진 출처:/, '사진<i> 출처</i>:'); if (text) a.setAttribute('aria-label', text); else a.removeAttribute('aria-label');
  if (text && href && href !== '#') a.href = href; else a.removeAttribute('href');
}
function clearPhoto(el){ Array.prototype.slice.call(el.children).forEach(function(c){ if (/(^| )(rkt-c|egw|pimg|dgal|dgal-cnt|dgal-dots|photo-wait)( |$)/.test(c.className)) c.remove(); }); }
/* 라쿠텐 제휴 사진(12/30). 라쿠텐 링크 작성 화면이 준 HTML 코드(products.json 의 rkt.code)를 한 글자도 바꾸지 않고 그대로 넣는다.
   규칙: 코드에서 주소만 꺼내 쓰거나 태그·속성을 고치지 않는다. 사진을 자르거나 위에 글자를 얹지 않는다. 누르면 라쿠텐으로 가야 하므로,
   누르면 우리 상품 화면이 열리는 목록·순위와 공유 이미지에는 쓰지 않고 상품 화면 아래쪽에만 둔다 */
var NPH = '<span class="ib">사진을 아직 못 구했습니다.</span> <span class="ib">죄송합니다.</span>', NPH_R = '<span class="ib">실제 사진은</span> <span class="ib">화면 아래쪽에 있습니다.</span>';
function rktSection(d){
  return '<section class="blk rkt-b" id="rkt"><h2>라쿠텐에서 실제 사진 보기</h2><div class="rkt-r"><span class="rkt-c" role="group" aria-label="' + esc(d.ko + ' ' + itemTitle(d)) + ' 사진. 누르면 라쿠텐 이치바가 새 창으로 열려요(제휴 링크)">' + d.rkt.code + '</span>' +
    '<div class="rkt"><p><b><span class="ib">사진을 누르면</span> <span class="ib">라쿠텐 이치바의</span> <span class="ib">이 상품 페이지로 가요.</span></b></p><p>사진: 라쿠텐 이치바 · ' + esc(d.rkt.shop) + (d.rkt.note ? ' <span class="ib">(' + esc(d.rkt.note) + ')</span>' : '') + '</p><p><b>제휴 링크 안내</b> <span class="ib">이 링크로 구매하시면</span> <span class="ib">키라키라가 수수료를</span> <span class="ib">받을 수 있어요.</span></p></div></div></section>';
}
/* 라쿠텐 사진이 뜨지 않으면 빈 칸을 남기지 않는다 */
app.addEventListener('error', function(e){ var b = e.target && e.target.closest && e.target.closest('.rkt-b'), n = b && app.querySelector('.nph'); if (b) b.hidden = true; if (n) n.innerHTML = NPH; }, true);
/* 캐시에 이미 들어 있는 사진과 나중에 도착하는 사진에 똑같이 적용한다. */
function watchPhoto(box, img, fail){
  var wait = document.createElement('span'), ended = false;
  wait.className = 'photo-wait'; wait.setAttribute('aria-hidden','true');
  function end(ok){
    if (ended) return;
    ended = true; wait.remove();
    if (!box.contains(img)) return;
    if (!ok) fail();
  }
  img.addEventListener('load', function(){ end(true); }, {once:true});
  img.addEventListener('error', function(){ end(false); }, {once:true});
  if (img.complete) end(img.naturalWidth > 0);
  else box.appendChild(wait);
}
/* 제품을 재현하지 않고 가방 종류만 구별하는 선 아이콘. */
function bagExample(d){
  if (!d || d.it !== 'bag') return '';
  var name = d.name_ko || d.name || '', line = '';
  if (/헬멧백/.test(name)) line = 'M36 53V37Q36 15 60 15T84 37V53M42 53V36Q42 21 60 21T78 36V53 M19 46Q60 49 101 46L104 120Q103 135 90 136H30Q17 135 16 120Z M22 53H98M24 68H55V123Q39 129 24 123ZM65 68H96V123Q81 129 65 123ZM24 76H55M65 76H96M38 68V82H42V68M78 68V82H82V68';
  else if (/도큐먼트백/.test(name)) line = 'M39 55V44Q39 34 50 34H70Q81 34 81 44V55M44 54V45Q44 39 50 39H70Q76 39 76 45V54M12 54H108Q115 54 115 62V116Q115 124 107 124H13Q5 124 5 116V62Q5 54 12 54ZM9 116V64Q9 59 15 59H105Q111 59 111 64V116Q111 120 105 120H15Q9 120 9 116ZM16 78H104M16 81H104M88 81V92H92V81';
  else if (/롤백/.test(name)) line = 'M22 65Q56 1 97 62M28 65Q57 12 91 62M22 64L91 60C121 56 123 118 94 122L27 127C0 130 -3 70 22 64ZM25 69C46 66 50 117 29 121C9 123 5 73 25 69ZM25 64C55 60 57 125 27 127M40 70L103 66M44 74L106 70M84 72V83H88V72';
  else if (/버티컬백/.test(name)) line = 'M30 63Q31 12 60 12T90 63M35 63Q36 17 60 17T85 63M30 59H90Q93 59 93 65V133Q93 139 87 139H33Q27 139 27 133V65Q27 59 30 59ZM32 66H88M34 89H86V130H34ZM34 95H86M46 95V104';
  else if (/큐브백/.test(name)) line = 'M38 47V37Q38 19 56 19H64Q82 19 82 37V45M44 47V36Q44 25 56 25H64Q76 25 76 36V45M14 60L33 44H105V115L86 132H14ZM14 60H86V132M86 60L105 44M14 70H86L105 54M65 70V83H69V70';
  if (!line) return '';
  return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 152"><path d="' + line + '" fill="none" stroke="#525257" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>');
}
function showExample(el, d, failed){
  var kind = d && d.cat, art = CATIMG[el.dataset.cat || (d && d.it)] || (kind === '니트' && CATIMG.knit);
  /* 색을 아는 상품은 같은 그림에 그 색을 입힌 것을 쓴다(scripts/color_art.py) */
  art = bagExample(d) || (d && d.tone && CATIMG[d.tone]) || art;
  var label = art ? (kind ? kind + ' 예시 그림' : '예시 그림') : '사진을 불러오지 못했어요';
  if (el.classList.contains('dimg') && art) label = failed ? '사진을 불러오지 못했어요 · 예시 그림' : label + ' · 실물과 다를 수 있어요';
  el.dataset.example = label;
  el.classList.add('exph');
  el.style.backgroundImage = art ? 'url("' + absAsset(art) + '")' : '';
}
function applyFallbackPhoto(el){
  el.classList.remove('hasph', 'shopph', 'rkph', 'rktp', 'bg-gray', 'bg-soft');
  clearPhoto(el); setSrc(el, '');
  if (el.dataset.nodraw) { el.classList.remove('exph'); el.style.backgroundImage = ''; }
  else showExample(el, itemByKey(el.dataset.rk), !!(el.dataset.imgErr || el.dataset.failedGallery));
}
/* 사진과 칸의 비율이 다를 때 남는 빈칸(양옆 또는 위아래)을 사진 맨 가장자리(1%)로 이어 채워, 사진의 네모 경계가 비치지 않게 한다. 사진은 자르지 않는다 */
function edgeWrap(el, img, url){
  var w = document.createElement('span'); w.className = 'egw'; w.innerHTML = '<i></i><i></i>';
  w.insertBefore(img, w.lastChild);
  img.onload = function(){
    var box = el.clientHeight ? el.clientWidth / el.clientHeight : 1, r = img.naturalWidth / img.naturalHeight;
    w.classList.toggle('v', r > box + .01); // v: 빈칸이 위아래
    if (Math.abs(r - box) > .01) w.firstChild.style.backgroundImage = w.lastChild.style.backgroundImage = 'url("' + url + '")';
  };
  el.insertBefore(w, el.firstChild);
}
function mountImg(el, url, alt, cls, capText, capHref){
  if (el.dataset.imgSrc === url && el.querySelector('.pimg') && !el.querySelector('.dgal')) return;
  el.dataset.imgSrc = url;
  el.classList.remove('exph', 'hasph', 'shopph', 'rkph', 'rktp', 'bg-gray', 'bg-soft');
  el.style.backgroundImage = '';
  el.classList.add('hasph');
  if (cls) cls.split(/\s+/).filter(Boolean).forEach(function(c){ el.classList.add(c); });
  clearPhoto(el);
  var img = document.createElement('img');
  img.className = 'pimg';
  img.src = url;
  img.alt = alt || '';
  img.loading = el.classList.contains('dimg') ? 'eager' : 'lazy';
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  if (el.dataset.edge) edgeWrap(el, img, url); else el.insertBefore(img, el.firstChild);
  setSrc(el, capText, capHref);
  watchPhoto(el, img, function(){ el.dataset.imgErr = url; applyFallbackPhoto(el); });
}
/* items: {url, cls(배경 처리), fill(빈칸 채우기), cap, href}. 장마다 한 장짜리 사진과 똑같이 처리한다 */
function mountGallery(el, items, alt){
  var key = items.map(function(x){ return x.url; }).join('|');
  if (el.dataset.galKey === key && el.querySelector('.dgal')) return;
  el.dataset.galKey = key;
  el.classList.remove('exph', 'hasph', 'shopph', 'rkph', 'rktp', 'bg-gray', 'bg-soft');
  el.style.backgroundImage = '';
  el.classList.add('hasph');
  clearPhoto(el);
  var gal = document.createElement('div');
  gal.className = 'dgal';
  gal.setAttribute('aria-label', '상품 사진 갤러리');
  items.forEach(function(it, idx){
    var sl = document.createElement('div'); sl.className = ('dgal-slide ' + (it.cls || '')).trim(); sl._it = it;
    var img = document.createElement('img');
    img.className = 'pimg';
    img.src = it.url;
    img.alt = (alt || '상품 사진') + ' ' + (idx + 1);
    img.loading = idx === 0 ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    function failedSlide(){
      if (el.dataset.galKey !== key || !el.contains(gal)) return;
      sl.remove();
      var left = gal.querySelectorAll('.dgal-slide').length;
      if (!left) { el.dataset.failedGallery = key; applyFallbackPhoto(el); return; }
      updateDots();
    }
    if (it.fill) edgeWrap(sl, img, it.url); else sl.appendChild(img);
    gal.appendChild(sl);
    sl._watch = function(){ watchPhoto(sl, img, failedSlide); };
  });
  el.insertBefore(gal, el.firstChild);
  var cnt = document.createElement('span'); cnt.className = 'dgal-cnt'; cnt.textContent = '1 / ' + items.length; el.appendChild(cnt);
  var dots = document.createElement('div'); dots.className = 'dgal-dots';
  items.forEach(function(_, idx){ var i = document.createElement('i'); if (idx === 0) i.className = 'on'; dots.appendChild(i); });
  el.appendChild(dots);
  function updateDots(){
    var sls = gal.querySelectorAll('.dgal-slide'), n = sls.length;
    var w = gal.clientWidth || 1, cur = Math.max(0, Math.min(n - 1, Math.round(gal.scrollLeft / w)));
    if (n) setSrc(el, sls[cur]._it.cap, sls[cur]._it.href);
    cnt.hidden = n <= 1; dots.hidden = n <= 1 || n > 8; // 점이 많으면 장수 표시와 닿으므로 숫자만
    if (n <= 1) return;
    cnt.textContent = (cur + 1) + ' / ' + n;
    while (dots.children.length > n) dots.lastChild.remove();
    Array.prototype.forEach.call(dots.children, function(d, idx){ d.classList.toggle('on', idx === cur); });
  }
  gal.addEventListener('scroll', updateDots, {passive: true});
  updateDots();
  Array.prototype.slice.call(gal.children).forEach(function(sl){ sl._watch(); delete sl._watch; });
}
function shopBgClass(d){
  var sh = String((d && (d.phs || d.urlShop)) || '');
  return /아마노자쿠|amanojak/i.test(sh) ? 'shopph bg-gray' : (/coverchord/i.test(sh) ? 'shopph bg-soft' : 'shopph');
}
function shopPhoto(el){
  var d = itemByKey(el.dataset.rk); if (!d || !d.ph) return false;
  if (!ALLOW_SHOP_PHOTO && !(d.phs && ALLOWED_PHOTO_SHOPS[d.phs])) return false;
  var L = rvList(el.dataset.rk); if (L.some(function(r){ return r.photos && r.photos.length; })) return false;
  var url = photoUrl(d.ph, el.classList.contains('dimg') || el.classList.contains('big') ? 900 : 500);
  if (el.dataset.imgErr === url) return false;
  mountImg(el, url, d.ko + ' ' + nameOf(d), shopBgClass(d));
  return true;
}
function paintPhotos(){
  var hasY = false, hasR = hasBannerRakuten();
  Object.keys(RKC).forEach(function(k){ var v = RKC[k]; if (v && v.img) { if (v.source === 'rakuten') hasR = true; else hasY = true; } });
  var rkc = document.getElementById('rkCredit'); if (rkc) rkc.hidden = !hasY;
  var rakc = document.getElementById('rakCredit'); if (rakc) rakc.hidden = !hasR;
  app.querySelectorAll('[data-rk]').forEach(function(el){
    var d = itemByKey(el.dataset.rk);
    var alt = d ? (d.ko + ' ' + nameOf(d)) : '';
    var L = rvList(el.dataset.rk), rvPhotos = [];
    L.forEach(function(r){ (r.photos || []).forEach(function(p){ if (p && p.url) rvPhotos.push(String(p.url)); }); });
    var rk = rkGet(el.dataset.rk);
    if (el.classList.contains('dimg')) {
      var list = [], seen = {};
      function addP(u, o){ u = photoUrl(u, 900); if (u && !seen[u] && el.dataset.imgErr !== u) { seen[u] = 1; o.url = u; list.push(o); } }
      rvPhotos.forEach(function(u){ addP(u, {cls: ''}); });
      if (d && d.ph && (ALLOW_SHOP_PHOTO || (d.phs && ALLOWED_PHOTO_SHOPS[d.phs]))) addP(d.ph, {cls: shopBgClass(d), fill: d.pf, cap: '사진 출처: ' + (d.phs || '판매처'), href: d.phu || d.url});
      if (rk && rk.img) addP(rk.img, {cls: 'rkph', cap: '사진: ' + (rk.source === 'rakuten' ? '楽天市場' : 'Yahoo!ショッピング') + (rk.shop ? ' · ' + rk.shop : ''), href: rk.url});
      if (!rk) rkWant(el.dataset.rk, true);
      if (list.length > 1) {
        if (el.dataset.failedGallery === list.map(function(x){ return x.url; }).join('|')) applyFallbackPhoto(el);
        else mountGallery(el, list, alt);
        return;
      }
      if (list.length === 1) {
        var o1 = list[0]; if (o1.fill) el.dataset.edge = '1'; else delete el.dataset.edge;
        mountImg(el, o1.url, alt, o1.cls, o1.cap, o1.href);
        return;
      }
      applyFallbackPhoto(el);
      return;
    }
    if (shopPhoto(el)) return;
    if (rk && rk.img) {
      var rku = photoUrl(rk.img);
      if (el.dataset.imgErr !== rku) { mountImg(el, rku, alt, 'rkph'); return; }
    }
    if (!rk) rkWant(el.dataset.rk, el.getBoundingClientRect().top < innerHeight);
    if (rvPhotos.length && el.dataset.imgErr !== rvPhotos[0]) {
      mountImg(el, rvPhotos[0], alt, '');
      return;
    }
    applyFallbackPhoto(el);
  });
}
new MutationObserver(function(){ paintPhotos(); }).observe(app, {childList:true});
app.addEventListener('click', function(e){
  var b = e.target.closest('[data-rvact]'); if (!b) return;
  var sec = app.querySelector('.rvw'), s = sec && ALL.filter(function(d){ return ckey(d) === sec.dataset.rv; })[0]; if (!s) return;
  var act = b.dataset.rvact;
  if (act === 'open' || act === 'cancel') { RV.open = act === 'open'; document.getElementById('rvBody').innerHTML = reviewsHtml(s); if (RV.open) { var f = document.getElementById('rvForm'); if (f) f.scrollIntoView({behavior:'smooth', block:'center'}); } return; }
  var art = b.closest('.rvi');
  if (act === 'del') askOn(b, art, askBox('후기 삭제 확인', '이 후기를 지울까요?' + (art.querySelector('.ph') ? ' 올린 사진도 함께 지워져요.' : '') + ' 지우면 되돌릴 수 없어요.', 'data-rvact="delx"', 'data-rvact="delok"', '삭제'));
  if (act === 'delx') askOff(art, '.rv-del');
  if (act === 'delok') {
    var o = art.querySelector('.rv-del'), targetUid = o.dataset.mine === '1' ? RV.uid : o.dataset.uid;
    b.disabled = true;
    BE.del(targetUid, ckey(s)).then(function(){ rvRefresh(); toast('<b>후기를 지웠어요</b>'); }, function(){ b.disabled = false; toast('<b>지우지 못했어요</b><span>잠시 후 다시 해 주세요.</span>', true); });
  }
});
app.addEventListener('submit', function(e){
  if (e.target.id === 'rpForm') {
    e.preventDefault();
    if (RP.busy) return;
    var f2 = e.target, msg2 = document.getElementById('rpMsg');
    if (f2.hp && f2.hp.value) return;
    var lastRp = 0; try { lastRp = Number(localStorage.getItem('jp_rp_ts') || 0); } catch (x) {}
    if (Date.now() - lastRp < 30000) { msg2.style.color = 'var(--red)'; msg2.textContent = '잠시 후(30초 뒤)에 다시 제보해 주세요.'; return; }
    var brand = f2.brand.value.trim(), itemName = f2.item_name.value.trim();
    if (!brand || !itemName) { msg2.style.color = 'var(--red-txt)'; msg2.textContent = '브랜드명과 상품명을 모두 입력해 주세요.'; return; }
    var kind = (f2.querySelector('input[name=kind]:checked') || {}).value || 'missing_item';
    var row = {
      kind: kind,
      brand: brand.slice(0, 80),
      item_name: itemName.slice(0, 160),
      code: f2.code.value.trim().slice(0, 80) || null,
      jp_yen: f2.jp_yen.value ? Math.max(0, Math.round(Number(f2.jp_yen.value))) : null,
      kr_won: f2.kr_won.value ? Math.max(0, Math.round(Number(f2.kr_won.value))) : null,
      source_url: f2.source_url.value.trim().slice(0, 500) || null,
      note: f2.note.value.trim().slice(0, 1000) || null,
      item_key: RP.item_key || null,
      user_id: RV.uid || null,
      status: 'pending'
    };
    RP.busy = true; f2.querySelector('.rp-sub').disabled = true; msg2.style.color = '#595959'; msg2.textContent = '제보를 보내는 중이에요…';
    var sendReq = (BE && BE.mode === 'sb' && BE.sb)
      ? BE.sb.from('submissions').insert(row).then(function(res){ if (res.error) throw res.error; })
      : fetch(SB_URL + '/rest/v1/submissions', {
          method:'POST',
          headers:{'apikey': SB_KEY, 'Authorization':'Bearer ' + SB_KEY, 'Content-Type':'application/json', 'Prefer':'return=minimal'},
          body: JSON.stringify(row)
        }).then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); });
    sendReq.then(function(){
      RP.busy = false;
      try { localStorage.setItem('jp_rp_ts', String(Date.now())); } catch (x) {}
      RP.done = true; reportPage();
      track('submit_report', {kind: kind, brand: row.brand});
      toast('<b>제보가 접수됐어요</b><span>확인 후 공식 출처와 함께 반영할게요.</span>');
    }, function(err){
      RP.busy = false; f2.querySelector('.rp-sub').disabled = false;
      msg2.style.color = 'var(--red-txt)'; msg2.textContent = '접수하지 못했어요. 잠시 후 다시 시도해 주세요.';
      console.warn('JP submission err', err);
    });
    return;
  }
  if (e.target.id !== 'rvForm') return; e.preventDefault();
  if (RV.busy) return; var f = e.target, msg = document.getElementById('rvMsg');
  var bad = false;
  if (!Number(f.rating.value)) { document.getElementById('rvErrRate').textContent = '별점을 선택해 주세요.'; bad = true; }
  if (f.text.value.trim().length < 5) { document.getElementById('rvErrText').textContent = '후기를 5자 이상 적어 주세요.'; bad = true; }
  if (!f.agree.checked) { document.getElementById('rvErrAgree').textContent = '게시 동의에 체크해 주세요.'; bad = true; } else document.getElementById('rvErrAgree').textContent = '';
  var nb = nickBad(f.nick.value.trim()); if (nb) { var dt = f.nick.closest('details'); if (dt) dt.open = true; msg.textContent = nb; f.nick.focus(); return; }
  if (bad) { msg.textContent = ''; var first = f.querySelector('.k-err:not(:empty)'); if (first) first.scrollIntoView({behavior:'smooth', block:'center'}); return; }
  var files = (RV.files || []).slice(0, Math.max(0, 5 - (RV.keep || []).length));
  if (files.some(function(x){ return x.size > 25 * 1024 * 1024; })) { msg.textContent = '사진 한 장은 25MB 이하로 올려 주세요.'; return; }
  RV.busy = true; f.querySelector('.rv-submit').disabled = true; msg.textContent = files.length ? '사진을 올리는 중이에요…' : '저장하는 중이에요…';
  var k = f.dataset.k;
  Promise.all(files.map(function(x){ return shrink(x).then(function(b){ return BE.upload(b); }); })).then(function(ups){
    var r = {rating: Number(f.rating.value) || 5, size: f.size.value.trim(), fit: f.fit.value, store: f.store.value.trim(), yen: Math.max(0, Math.round(Number(f.yen.value) || 0)), month: f.month.value, nick: f.nick.value.trim(), text: f.text.value.trim(), receipt: f.receipt.checked, photos: (RV.keep || []).concat(ups.map(function(u){ return {id: u.id, url: u.url}; })), at: Date.now()};
    var d0 = ALL.filter(function(d){ return ckey(d) === k; })[0];
    if (r.yen && d0) { r.paidWon = Math.round(paidWon(r.yen)); r.save = d0.kr ? Math.round(d0.kr - r.paidWon) : 0; r.krAt = d0.kr || 0; }
    var before = userStats(myAuthorKey()).total;
    RV.lastGain = {gain: Math.max(0, r.save || 0), total: before + Math.max(0, r.save || 0), jp: d0 && !d0.kr && r.yen};
    return BE.save(k, r).then(function(){ if (BE.mode === 'sb' && RV.profOK && pfOpen() && r.nick !== (RV.prof ? RV.prof.nick : '')) return saveProf(r.nick, myIcon()).catch(function(e){ console.warn('JP profile', e); }); });
  }).then(function(){ RV.open = false; RV.busy = false; RV.rate = 0; RV.files = []; RV.keep = []; rvRefresh(); var g = RV.lastGain || {}; var lv2 = levelOf(g.total || 0); toast(g.gain ? '<b>+' + fmt(g.gain) + '원 절약 저장!</b><span>내 절약 금액 ' + fmt(g.total) + '원 · ' + lv2.name + (lv2.next ? ' · ' + lv2.next[1] + '까지 ' + fmt(lv2.next[0] - g.total) + '원' : '') + '</span><a href="#/me">내 절약 금액 보기 →</a>' : (g.jp ? '<b>일본 득템 +1</b><span>후기가 등록됐어요.</span><a href="#/me">내 절약 금액 보기 →</a>' : '<b>후기가 등록됐어요</b><span>고맙습니다. 다른 여행자에게 큰 도움이 돼요.</span>')); var s2 = ALL.filter(function(d){ return ckey(d) === k; })[0]; if (s2) document.getElementById('rvBody').innerHTML = reviewsHtml(s2); }, function(err){
    RV.busy = false; f.querySelector('.rv-submit').disabled = false;
    if (err && BE.mode === 'sb') console.warn('JP save', err);
    msg.textContent = err && BE.mode === 'sb' && /JWT|auth|row-level|permission/i.test(String(err.message || '')) ? '로그인이 풀렸어요. 다시 로그인한 뒤 올려 주세요.' : err && err.code === 'invalid_argument' ? '이 링크에서는 후기를 쓸 권한이 없어요. (참여자 이상 권한 필요)' : err && err.code === 'quota_exceeded' ? '저장 공간이 가득 찼어요.' : '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
  });
});
function claudeInit(){
  BE = {mode:'claude', upload:function(x){ return RV.assets.upload(x); }, save:function(k, r){ var m = Object.assign({}, RV.all[RV.uid] || {}); m[k] = r; if (r.nick) m._profile = {nick: r.nick}; return RV.db.doc('reviews/' + RV.uid).set(m); }, del:function(uid, k){ var m = Object.assign({}, RV.all[uid] || {}); delete m[k]; return RV.db.doc('reviews/' + uid).set(m); }};
  if (!window.claude || !window.claude.use) { RV.ready = true; RV.err = '아직 등록된 후기가 없어요. 후기 기능은 로그인 서비스가 연결된 사이트에서 열려요.'; rvRefresh(); return; }
  var t = setTimeout(function(){ if (!RV.ready) { RV.ready = true; RV.err = '후기를 아직 불러오지 못했어요. 잠시 후 다시 열어 주세요.'; rvRefresh(); } }, 10000);
  Promise.all([window.claude.use('db'), window.claude.use('user'), window.claude.use('assets')]).then(function(x){
    RV.db = x[0]; RV.user = x[1]; RV.assets = x[2];
    if (!RV.db) { clearTimeout(t); RV.ready = true; RV.err = '후기는 로그인한 상태에서 볼 수 있어요.'; rvRefresh(); return; }
    return Promise.resolve(RV.user ? RV.user.id() : null).then(function(id){
      RV.uid = id; RV.owner = RV.user ? RV.user.isOwner() : false; if (!id) RV.db = null;
      (x[0]).collection('reviews').onSnapshot(function(snap){
        if (!snap.metadata.fromCache) clearTimeout(t);
        var all = {}; snap.docs.forEach(function(d){ all[d.id] = d.data() || {}; }); RV.all = all; RV.ready = true; RV.err = ''; rvRefresh();
      }, function(){ clearTimeout(t); RV.ready = true; RV.err = '후기를 불러오지 못했어요.'; rvRefresh(); });
    });
  }, function(){ clearTimeout(t); RV.ready = true; RV.err = '후기를 불러오지 못했어요.'; rvRefresh(); });
}

/* 연결할 Supabase: 서울 실서비스 프로젝트 (jp-morgan-seoul) */
var SB_CFG = window.__JP_SB__ || {};
var SB_URL = SB_CFG.url || 'https://oulpjwjubcbcgsvwxodr.supabase.co';
var SB_KEY = SB_CFG.key || 'sb_publishable_yW76WyxHSH4a_JAVd1Q7Jg_7Y7JwcHo';
function sbInit(){
  if (!window.supabase || !window.supabase.createClient) return Promise.reject('nolib');
  var sb = window.supabase.createClient(SB_URL, SB_KEY, {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, flowType:'pkce'}});
  var web = /^https?:$/.test(location.protocol);
  function load(){
    return sb.from('reviews_public').select('*').order('created_at', {ascending:false}).limit(5000).then(function(res){
      if (!res.error) {
        RV.useView = true;
        RV.all = mapReviews(res.data || [], true);
        RV.ready = true; RV.err = '';
        return;
      }
      return sb.from('reviews').select('*').order('created_at', {ascending:false}).limit(5000).then(function(res2){
        if (res2.error) throw res2.error;
        RV.useView = false;
        RV.all = mapReviews(res2.data || [], false);
        RV.ready = true; RV.err = '';
      });
    });
  }
  function setUser(sess){
    var u = sess && sess.user;
    RV.uid = u ? u.id : null; RV.authorKey = ''; RV.db = u ? BE : null; RV.assets = u ? BE : null; RV.owner = false; if (!u) { RV.prof = null; SY.ok = null; syPaint(); }
    if (u) {
      sha256Hex16(u.id).then(function(k){ if (RV.uid === u.id) { RV.authorKey = k; rvRefresh(); } });
      setTimeout(function(){ loadProf(u.id); syPaint(); syNow(); sb.from('admins').select('user_id').eq('user_id', u.id).maybeSingle().then(function(r){ RV.owner = !!(r && r.data); rvRefresh(); }); }, 0);
    }
  }
  BE = {
    mode:'sb', sb:sb, load:load,
    upload:function(file){
      var ext = String((file.name || '').split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
      var path = RV.uid + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      return sb.storage.from('review-photos').upload(path, file, {contentType:file.type || 'image/jpeg', upsert:false}).then(function(r){
        if (r.error) throw r.error; return {id:path, url:sb.storage.from('review-photos').getPublicUrl(path).data.publicUrl};
      });
    },
    save:function(k, r){
      var row = {user_id:RV.uid, item_key:k, rating:r.rating || 5, fit:r.fit || '', size:r.size || null, store:r.store || null, month:r.month || null, nick:r.nick || null, body:r.text || null, yen:r.yen || 0, receipt:!!r.receipt, photos:r.photos || [], paid_won:r.paidWon || null, save_won:r.save || null, kr_at:r.krAt || null};
      return sb.from('reviews').upsert(row, {onConflict:'user_id,item_key'}).then(function(x){ if (x.error) throw x.error; return load(); });
    },
    del:function(uid, k){ return sb.from('reviews').delete().eq('user_id', uid).eq('item_key', k).then(function(x){ if (x.error) throw x.error; return load(); }); },
    login:function(){
      if (!web) { alert('카카오 로그인은 인터넷 주소(http/https)로 사이트를 열었을 때만 돼요.'); return; }
      if (RV.offline) { toast('<b>서버에 연결할 수 없어요</b><span>잠시 후 다시 시도하거나, 운영자에게 서버 상태를 알려 주세요.</span>', true); return; }
      try { sessionStorage.setItem('jp_after', JSON.stringify({k: routeKey(), t: Date.now(), f: openFoldNames()})); } catch (e) {}
      track('kakao_login_click', {});
      sb.auth.signInWithOAuth({provider:'kakao', options:{redirectTo:location.origin + '/'}}).then(function(r){ if (r && r.error) toast('<b>카카오 로그인 실패</b><span>' + esc(r.error.message) + '</span>', true); });
    },
    withdraw:function(){
      var uid = RV.uid; if (!uid) return;
      sb.storage.from('review-photos').list(uid, {limit:1000}).then(function(r){
        var files = ((r && r.data) || []).map(function(f){ return uid + '/' + f.name; });
        return files.length ? sb.storage.from('review-photos').remove(files) : null;
      }).then(function(){ return sb.rpc('delete_my_account'); }).then(function(x){
        if (x && x.error) throw x.error;
        return sb.auth.signOut();
      }).then(function(){ try { localStorage.removeItem('jp_sync'); } catch (e) {} setUser(null); return load(); }).then(function(){ goHash('#/'); rvRefresh(); toast('<b>탈퇴가 끝났어요</b><span>후기와 사진, 현지 소식, 프로필, 계정에 저장한 목록이 모두 삭제됐어요. 그동안 고마웠어요.</span>'); }, function(err){
        console.warn('JP withdraw', err); alert('탈퇴를 끝내지 못했어요. 잠시 후 다시 시도하거나 icamin343@gmail.com으로 요청해 주세요.'); mePage();
      });
    },
    logout:function(){ sb.auth.signOut().then(function(){ setUser(null); rvRefresh(); toast('<b>로그아웃했어요</b><span>다음에 또 만나요.</span>'); }); }
  };
  var q = new URLSearchParams(location.search), herr = q.get('error_description') || new URLSearchParams(location.hash.replace(/^#/, '')).get('error_description');
  if (herr) {
    var hmsg = /email|KOE205/i.test(herr) ? '카카오 동의항목(이메일/프로필) 설정 확인이 필요해요. (' + herr + ')' : /redirect|KOE006/i.test(herr) ? '카카오 로그인 리다이렉트 주소 설정을 확인해 주세요. (' + herr + ')' : herr;
    setTimeout(function(){ toast('<b>카카오 로그인 실패</b><span>' + esc(hmsg) + '</span>', true); }, 600);
    try { history.replaceState(history.state, '', location.pathname + (location.hash && /^#\//.test(location.hash) ? location.hash : '')); } catch (e) {}
  }
  var timeout = new Promise(function(res){ setTimeout(function(){ res('T'); }, window.claude ? 2500 : 7000); });
  return Promise.race([sb.auth.getSession().then(function(s){ setUser(s.data && s.data.session); var wk = RV.uid ? sha256Hex16(RV.uid).then(function(k){ if (RV.uid) RV.authorKey = k; }) : Promise.resolve(); return Promise.all([wk, load()]); }), timeout]).then(function(v){
    if (v === 'T') throw {network:true};
    RV.offline = false;
    if (q.get('code')) { try { history.replaceState(history.state, '', location.pathname + (location.hash || (location.pathname === '/' ? '#/' : ''))); } catch (e) {} }
    sb.auth.onAuthStateChange(function(ev, sess){
      if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'USER_UPDATED') {
        var was = RV.uid; setUser(sess); rvRefresh();
        if (ev === 'SIGNED_IN' && !was) {
          toast('<b>환영해요</b><span>이제 후기를 남기면 절약 금액이 쌓여요.</span><a href="/#/me">내 절약 금액 보기 →</a>');
        }
      }
    });
    document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'visible') load().then(rvRefresh, function(){}); });
    rkLoadAll();
    rvRefresh();
  }, function(err){
    var msg = String((err && (err.message || err.code)) || '');
    if ((err && err.network) || /fetch|network|Load failed|NetworkError/i.test(msg)) {
      if (window.claude && window.claude.use) throw err;
      RV.ready = true; RV.offline = true; RV.err = '로그인·후기 서버(Supabase)에 연결하지 못했어요. 서버가 일시 중지 상태일 수 있어요.'; rvRefresh(); return;
    }
    RV.ready = true; RV.offline = false; RV.err = /reviews|relation|PGRST205|42P01|schema cache/i.test(msg) ? '후기 저장소를 준비하고 있어요. (Supabase SQL 4단계 실행 필요)' : '후기를 불러오지 못했어요.'; rvRefresh();
  });
}
var BE = null, sbLoadP = null;
function mapReviews(rows, fromView){
  var all = {};
  (rows || []).forEach(function(x){
    var ak = fromView ? x.author_key : (x.author_key || x.user_id);
    if (!ak) return;
    var m = all[ak] || (all[ak] = {});
    m[x.item_key] = {rating:x.rating || 0, size:x.size || '', fit:x.fit || '', store:x.store || '', yen:x.yen || 0, month:x.month || '', nick:x.nick || '', text:x.body || '', receipt:!!x.receipt, photos:Array.isArray(x.photos) ? x.photos : [], at:Date.parse(x.created_at) || 0, paidWon:x.paid_won || 0, save:x.save_won || 0, krAt:x.kr_at || 0};
    if (x.nick && !m._profile) m._profile = {nick:x.nick};
    if (x.icon) m._icon = x.icon;
  });
  return all;
}
function loadReviewsLite(){
  var hdr = {'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY};
  return fetch(SB_URL + '/rest/v1/reviews_public?select=*&order=created_at.desc&limit=5000', {headers: hdr}).then(function(r){
    if (r.ok) return r.json().then(function(rows){ return {rows: rows, fromView: true}; });
    return fetch(SB_URL + '/rest/v1/reviews?select=*&order=created_at.desc&limit=5000', {headers: hdr}).then(function(r2){
      if (!r2.ok) throw new Error('HTTP ' + r2.status);
      return r2.json().then(function(rows){ return {rows: rows, fromView: false}; });
    });
  }).then(function(out){
    RV.useView = out.fromView; RV.all = mapReviews(out.rows, out.fromView); RV.ready = true; RV.offline = false; RV.err = ''; rvRefresh();
  }, function(){
    RV.ready = true; RV.offline = true; RV.err = '로그인·후기 서버(Supabase)에 연결하지 못했어요.'; rvRefresh();
  });
}
function ensureSupabase(){
  if (BE && BE.mode === 'sb') return Promise.resolve(BE);
  if (sbLoadP) return sbLoadP;
  var sbSrc = (window.__JP_BOOT__ && window.__JP_BOOT__.sbUrl) || '';
  sbLoadP = new Promise(function(resolve, reject){
    if (window.supabase && window.supabase.createClient) return resolve();
    if (!sbSrc) return reject('nolib');
    var sc = document.createElement('script');
    sc.src = sbSrc;
    sc.onload = function(){ resolve(); };
    sc.onerror = function(){ reject('loadfail'); };
    document.head.appendChild(sc);
  }).then(function(){ return sbInit(); }).then(function(){ return BE; }, function(err){ sbLoadP = null; throw err; });
  return sbLoadP;
}
function needsAuthNow(){
  if (/[?&](code|error_description)=/.test(location.search) || /access_token=|error_description=/.test(location.hash)) return true;
  if (/^#\/me/.test(location.hash)) return true;
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i) || '';
      if (/^sb-.*-auth-token$/.test(k) && localStorage.getItem(k)) return true;
    }
  } catch (e) {}
  return false;
}
document.addEventListener('click', function(e){
  if (e.target.closest('[data-retry]')) { e.preventDefault(); RV.ready = false; RV.offline = false; RV.err = ''; rvRefresh(); (BE ? sbInit() : loadReviewsLite()).catch(function(){}); return; }
  if (e.target.closest('[data-login]')) {
    e.preventDefault();
    ensureSupabase().then(function(b){ if (b && b.login) b.login(); }, function(){ toast('<b>로그인 모듈을 불러오지 못했어요</b><span>잠시 후 다시 시도해 주세요.</span>', true); });
    return;
  }
  if (e.target.closest('[data-pfopen]')) { e.preventDefault(); profDialog(); return; }
  if (e.target.closest('[data-logout]')) { e.preventDefault(); if (BE && BE.logout) BE.logout(); return; }
  var wd = e.target.closest('[data-withdraw]'), box = wd && wd.closest('.me-acct');
  if (wd && box && BE && BE.withdraw) {
    if (wd.dataset.withdraw === 'x') return askOff(box, '[data-withdraw="1"]');
    if (wd.dataset.withdraw === '1') return askOn(wd, box, askBox('회원 탈퇴 확인', '<b>정말 탈퇴할까요?</b> 후기와 사진, 현지 소식, 프로필, 계정에 저장한 목록이 모두 삭제돼요. 탈퇴하면 되돌릴 수 없어요.', 'data-withdraw="x"', 'data-withdraw="ok"', '탈퇴하기'));
    box.querySelectorAll('.lnw-ask button').forEach(function(x){ x.disabled = true; }); wd.textContent = '탈퇴 처리 중…'; BE.withdraw();
  }
});
if (needsAuthNow()) {
  ensureSupabase().catch(function(){ loadReviewsLite(); });
} else if (/^https?:$/.test(location.protocol)) {
  drawMyBtn();
  loadReviewsLite();
} else {
  RV.ready = true; rvRefresh();
}
if (window.JP_HOOK) window.JP_HOOK({RV: RV, ALL: ALL, refresh: function(){ rvRefresh(); }, setBE: function(b){ BE = b; }});

var mqBrands = PJ.brands.map(function(b){ return b.key; });
if (document.getElementById('mqT')) document.getElementById('mqT').innerHTML = (function(){ var s = mqBrands.map(function(k){ return '<span>' + esc(k) + '</span><i>·</i>'; }).join(''); return s + s; })();
var lastView = null, RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function enhance(){
  var view = pathItemId() != null ? 'item' : (pathBrandSlug() != null ? 'brand' : (location.hash.replace(/^#\/(item|search)\/.*/, '$1') || '#/'));
  var isDetail = view === 'item' || view === 'brand';
  var fresh = view !== lastView; lastView = view;
  var els = app.querySelectorAll('.sh, .lead, .card, .cr, .lb, .bt, .gd, .panel, .st, .sbtn, .toolbar, .mapwrap');
  if (isDetail || !fresh || RM || !('IntersectionObserver' in window)) { els.forEach(function(el){ el.classList.add('rv','in'); }); return; }
  var io = new IntersectionObserver(function(es){ es.forEach(function(en){ if (!en.isIntersecting) return; var el = en.target; el.classList.add('in'); io.unobserve(el); }); }, {rootMargin:'0px 0px -8% 0px'});
  els.forEach(function(el){ var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0; el.classList.add('rv'); el.style.transitionDelay = Math.min(sib % 8, 7) * 55 + 'ms'; io.observe(el); });
  var hero = app.querySelector('.hero'); if (hero) hero.classList.add('go');
  setTimeout(function(){ els.forEach(function(el){ el.classList.add('in'); }); }, 1400);
}
new MutationObserver(function(){ enhance(); syncHscroll(); }).observe(app, {childList:true});
var slTimer = null;
var RACK = [['coat','#1c1c1c','#0e0e0e','#3c3c3c'],['shirt','#EDE9E1','#CFC8BB','#B5AC9C'],['denim','#2E4466','#1B2A42','#7C93B4'],['jacket','#C0101E','#8A050C','#5E0308'],['down','#2a2a2a','#141414','#444444'],['tee','#F4F1EA','#D8D2C6','#BDB5A6'],['jacket','#4B4A3A','#2F2E24','#22211A'],['shirt','#9DB3C9','#7690AA','#5A7088'],['coat','#B9A58A','#8F7C63','#6E5E48'],['denim','#1C2433','#10151F','#56657E'],['down','#C0101E','#8A050C','#5E0308'],['tee','#2a2a2a','#141414','#444444']];
function rackHtml(keys){
  var ks = keys.slice(0, 12);
  return ks.map(function(k, i){
    var c = RACK[i % RACK.length], ko = (B[k] && B[k].ko) || k;
    return '<button type="button" class="hg" data-q="' + esc(ko) + '" aria-label="' + esc(k.toUpperCase()) + ' ' + esc(ko) + ' 상품 보기" style="--d:' + (4 + (i * 7) % 3) + 's;--dl:-' + (i * 0.7).toFixed(1) + 's"><span class="tl"><span class="sg">' + GARMENT(c[0], c[1], c[2], c[3], esc(k.toUpperCase())) + '</span></span></button>';
  }).join('');
}
function rackSwing(el, amp, delay){
  var sg = el.querySelector('.sg'); if (!sg || RM) return;
  sg.classList.remove('go'); void sg.offsetWidth;
  sg.style.setProperty('--amp', amp + 'deg'); sg.style.setProperty('--sd', (delay || 0) + 'ms'); sg.classList.add('go');
}
app.addEventListener('mouseover', function(e){ var hg = e.target.closest && e.target.closest('.hg'); if (hg && !hg.contains(e.relatedTarget)) rackSwing(hg, 9, 0); });
app.addEventListener('animationend', function(e){ if (e.target.classList && e.target.classList.contains('sg')) e.target.classList.remove('go'); });
(function(){
  var raf = null, mx = 0;
  app.addEventListener('mousemove', function(e){
    var rk = e.target.closest && e.target.closest('.hero.hc'); if (!rk || RM) return; mx = e.clientX;
    if (raf) return; raf = requestAnimationFrame(function(){ raf = null;
      app.querySelectorAll('.hero .hg').forEach(function(h){ var r = h.getBoundingClientRect(), cx = r.left + r.width / 2, d = Math.max(-1, Math.min(1, (mx - cx) / 500)); h.querySelector('.tl').style.setProperty('--tilt', (d * 3.5).toFixed(2) + 'deg'); });
    });
  });
  app.addEventListener('mouseleave', function(){ app.querySelectorAll('.hero .tl').forEach(function(t){ t.style.setProperty('--tilt', '0deg'); }); }, true);
})();
function slideTo(n){
  var sl = app.querySelectorAll('.hero .slide'); if (!sl.length) return;
  var c = S.slide || 0, L = sl.length;
  c = n === 'next' ? c + 1 : n === 'prev' ? c - 1 + L : Number(n); c = ((c % L) + L) % L; S.slide = c;
  sl.forEach(function(s, i){ s.classList.toggle('on', i === c); });
  app.querySelectorAll('.hero .dot').forEach(function(s, i){ s.classList.toggle('on', i === c); });
  var pn = app.querySelector('.hero .panels'); if (pn) pn.style.setProperty('--shift', c);
  var hs = app.querySelector('.hero .hangers');
  if (hs) { var prev = Number(hs.style.getPropertyValue('--shift') || 0); hs.style.setProperty('--shift', c); if (prev !== c) { var dir = c > prev || (prev === L - 1 && c === 0) ? 1 : -1; hs.querySelectorAll('.hg').forEach(function(h, i){ rackSwing(h, 7 * dir, i * 55); }); } }
  clearInterval(slTimer); slTimer = setInterval(function(){ if (document.visibilityState === 'visible') slideTo('next'); }, 5500);
}
function syncPlaceholders(){
  var mob = (window.innerWidth || document.documentElement.clientWidth || 1024) <= 760;
  var stQ = document.getElementById('stQ');
  if (stQ) stQ.placeholder = '도시·브랜드·매장명 검색';
}
new MutationObserver(function(){ syncPlaceholders(); lbSync(); if (app.querySelector('.hero .slide')) slideTo(S.slide || 0); else clearInterval(slTimer); }).observe(app, {childList:true});
window.addEventListener('resize', syncPlaceholders, {passive:true});

window.addEventListener('scroll', function(){ document.body.classList.toggle('scrolled', window.scrollY > 24); }, {passive:true});
(function(){
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('offscreen', !e.isIntersecting); }); });
  function watch(){ app.querySelectorAll('.hero.hc').forEach(function(el){ if (!el.dataset.io) { el.dataset.io = 1; io.observe(el); } }); var mq = document.querySelector('.marq'); if (mq && !mq.dataset.io) { mq.dataset.io = 1; io.observe(mq); } }
  new MutationObserver(watch).observe(app, {childList:true}); watch();
})();
/* 로그인하고 막 돌아온 때(주소에 code·error 가 있음)에만, 첫 화면을 그리기 전에 보던 화면으로 바꾼다.
   그 밖에는 기억을 지운다. 로그인을 누르다 만 기억이 남아 있다가 보던 화면이 저절로 바뀌는 일을 막는다 */
(function(){
  var raw = '', o = null;
  try { raw = sessionStorage.getItem('jp_after') || ''; sessionStorage.removeItem('jp_after'); o = JSON.parse(raw); } catch (e) {}
  if (!o || !/[?&](code|error)=/.test(location.search) || Date.now() - o.t > 30 * 60 * 1000 || (location.pathname !== '/' || /^#\/./.test(location.hash))) return;
  var k = String(o.k || ''), u = /^\/(p\/\d+|b\/[^\/?#]+)\/$/.test(k) ? k + location.search : /^#\/[\w\/%.-]*$/.test(k) ? '/' + location.search + k : '';
  if (Array.isArray(o.f) && o.f.length) S.restoreFolds = {k: k, f: o.f};
  if (u) try { history.replaceState(null, '', u); } catch (e) {}
})();
/* 약관·방침 변경 예고는 마지막 시행일이 지나면 숨긴다. 새로 바꿀 때 글과 날짜를 함께 고친다 */
if (Date.now() >= Date.parse('2027-01-23T00:00:00+09:00')) { var ntc = document.getElementById('ntc'); if (ntc) ntc.remove(); }
favSync();
route(); favDot();
/* 첫 방문 감사 인사: 첫 화면에서만. 「닫기」는 오늘 하루, 「다시 보지 않기」는 계속 보이지 않는다 */
var hiDone = /[?&](code|error|error_description)=/.test(location.search); /* 로그인하고 돌아온 때에는 띄우지 않는다 */
/* 휴대폰 빈 화면(내 쇼핑·검색 결과 없음)의 그림 */
function hiArt(){ return '<img class="hia x-m" src="' + absAsset('img/hi/welcome.webp') + '" alt="" width="448" height="635" loading="lazy">'; }
function hiToday(){ var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function welcome(){
  if (innerWidth <= 760) { hiDone = true; return; } /* 휴대폰은 인트로가 끝나면 바로 검색 화면이다(12/30). 그림은 빈 화면에서 쓴다 */
  if (window.__jpIntro && !window.__jpIntro.done) return; /* 인트로가 끝나기를 기다린다. 끝나면(jp-intro-end) 다시 불려 인사 창을 띄운다 */
  if (hiDone || routeKey() !== '#/' || document.querySelector('dialog[open], .drawer.open')) return;
  var seen = ''; try { seen = localStorage.getItem('jp_hi') || ''; } catch (e) {}
  if (seen === 'off' || seen === hiToday()) { hiDone = true; return; }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return; /* 검색하는 중에는 끼어들지 않는다 */
  helloDlg();
}
/* 움직임을 줄인 기기에는 이미 숙인 멈춘 그림을 준다. 그림을 고치면 파일 이름도 바꾼다(img 는 1년 저장된다) */
function hiPic(){ return absAsset('img/hi/greet' + (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? '-still' : '') + '.svg'); }
/* 첫 방문 인사(12/29, 피그마 시안). 그림은 운영자가 AI 도구로 만든 것이라 「그림 출처」에 적어 둔다. 「쇼핑 시작하기」를 누르면 다시 보이지 않고, 바깥을 눌러 닫으면 다음 날 한 번 더 나온다 */
var HI_ART = 'img/hi/welcome.webp';
function helloDlg(){
  var d = document.createElement('dialog'); if (!d.showModal || document.querySelector('dialog[open]')) return;
  hiDone = true; d.className = 'pf hi hello'; d.id = 'hiDlg'; d.setAttribute('aria-labelledby', 'hiH');
  d.innerHTML = '<img src="' + absAsset(HI_ART) + '" alt="데님 재킷을 입은 사람이 손을 흔들며 인사하는 그림" width="448" height="635"><h2 id="hiH" tabindex="-1" autofocus>키라키라에 오신 걸 환영해요!</h2><p>일본에서 사고 싶은 상품을 검색하고 <span class="ib">한국보다 얼마나 저렴한지 확인해 보세요.</span></p><button type="button">쇼핑 시작하기</button>';
  var keep = hiToday();
  d.addEventListener('click', function(e){
    if (e.target.closest('button')) { keep = 'off'; d.close(); } else if (e.target === d) { var r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }
  });
  d.addEventListener('close', function(){ try { localStorage.setItem('jp_hi', keep); } catch (e) {} d.remove(); });
  document.body.appendChild(d); d.showModal();
}
/* 화면 아래 「사용 방법」을 눌러 여는 창 */
function guideDlg(){
  var d = document.createElement('dialog'); if (!d.showModal || document.querySelector('dialog[open]')) return;
  hiDone = true; d.className = 'pf hi'; d.id = 'hiDlg'; d.setAttribute('aria-labelledby', 'hiH');
  var ST = [['찾아보기', '브랜드나 품번을 검색하거나, 절약률 순위에서 골라 보세요.'], ['비교하기', '상품을 누르면 한국가와 세금을 돌려받은 일본가가 나란히 나와요.'], ['담아 두기', '내 여행에 담으면 면세 한도 $800와 세금까지 계산해 드려요.'], ['일본에서 쓰기', '매장 지도로 찾아가서, 재고를 묻는 일본어 문장을 직원에게 보여 주세요.']];
  if (innerWidth <= 760) ST = [['찾기', '브랜드나 품번을 검색하세요.'], ['비교', '어디가 얼마나 싼지 바로 알려 드려요.'], ['담기', '면세 한도와 세금까지 계산해 드려요.'], ['매장', '길 찾기와 재고를 묻는 일본어 문구가 있어요.']];
  d.innerHTML = '<div class="hi-bow"><img src="' + hiPic() + '" alt="여행 가방을 든 사람이 고개 숙여 인사하는 그림" width="260" height="295"></div>' +
    '<h2 id="hiH" tabindex="-1" autofocus>키라키라 사용 방법</h2>' +
    '<div class="hi-what"><b>키라키라는 이런 사이트예요</b><span>일본 브랜드 옷과 가방을 일본에서 사면 한국보다 얼마나 아끼는지 비교해 드려요. <span class="ib">물건을 팔지는 않아요.</span></span></div>' +
    '<ol class="hi-how">' + ST.map(function(x, i){ return '<li><i aria-hidden="true">' + (i + 1) + '</i><div><b>' + x[0] + '</b><span>' + x[1] + '</span></div></li>'; }).join('') + '</ol>' +
    '<div class="pf-a one"><button type="button" class="ok" data-hi="1">닫기</button></div>';
  d.addEventListener('click', function(e){
    var b = e.target.closest('[data-hi]');
    if (b) d.close(); else if (e.target === d) { var r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }
  });
  d.addEventListener('close', function(){ d.remove(); });
  document.body.appendChild(d); d.showModal();
}
document.addEventListener('click', function(e){ if (e.target.closest('[data-guide]')) { e.preventDefault(); guideDlg(); } });
/* 그림을 먼저 받아 두고 창을 연다. 2.5초 안에 오지 않으면 그림 없이라도 연다 */
var hiReady = (function(){
  var seen = ''; try { seen = localStorage.getItem('jp_hi') || ''; } catch (e) {}
  if (hiDone || innerWidth <= 760 || seen === 'off' || seen === hiToday() || !window.fetch || routeKey() !== '#/') return Promise.resolve();
  return Promise.race([fetch(absAsset(HI_ART)).then(function(r){ return r.blob(); }).catch(function(){}), new Promise(function(ok){ setTimeout(ok, 2500); })]);
})();
setTimeout(function(){ hiReady.then(welcome); }, 900);
window.addEventListener('jp-intro-end', function(){ setTimeout(function(){ hiReady.then(welcome); }, 1200); });
window.addEventListener('hashchange', function(){ setTimeout(welcome, 900); });
window.__jpApplyFx = function(newFx){
  if (!newFx || !(Number(newFx.rate) >= 500 && Number(newFx.rate) <= 1500)) return;
  if (FX && String(FX.date) > String(newFx.date)) return;
  if (FX && Number(FX.rate) === Number(newFx.rate) && String(FX.date) === String(newFx.date)) return;
  FX = newFx; RATE = FX.rate; var u2 = validUsd(FX.usd); if (u2) { USD = u2; LIMIT = 800 * USD; }
  ALL = buildAll(); KMAP = null;
  paintFxChrome(); drawCartBtn();
  if (!app.querySelector('#rvForm, #rpForm')) { var y = window.scrollY; route(); if (y > 0) window.scrollTo(0, y); }
};
}
(function(){
  var boot = window.__JP_BOOT__ || {};
  FX = boot.fx || FX;
  function start(bundle){
    if (bundle) {
      PJ = bundle.products || PJ;
      SJ = bundle.stores || SJ;
      SM = bundle.storeMap || SM;
      LOGO_R = bundle.logoRatio || LOGO_R;
      LEGAL = bundle.legal || LEGAL;
      POSTS = bundle.posts || POSTS;
      LOGOS = bundle.logos || LOGOS;
      CATIMG = bundle.catimg || CATIMG;
      BANNERS = Array.isArray(bundle.banners) ? bundle.banners : BANNERS;
      if (!FX && bundle.fx) FX = bundle.fx;
    }
    bootJP();
  }
  if (PJ && SJ) return start(null);
  var url = boot.dataUrl || '/products.json';
  fetch(url, {cache: boot.dataUrl ? 'force-cache' : 'no-cache'}).then(function(r){
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(start).catch(function(){
    var el = document.getElementById('app');
    if (el) el.innerHTML = '<div class="wrap"><div class="nf-wrap"><div class="nf-code">!</div><h1>데이터를 불러오지 못했어요</h1><p>잠시 후 새로고침해 주세요.</p><div class="nf-acts"><button type="button" class="pri" onclick="location.reload()">새로고침</button></div></div></div>';
  });
})();