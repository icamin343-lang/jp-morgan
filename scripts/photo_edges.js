/* 상품 사진의 가장자리를 재서 data/photo_fill.json 에 넣을 사진을 고른다.
   쓰는 법: 사이트를 연 브라우저의 개발자 도구 콘솔에 이 파일 내용을 붙여 넣는다. 아무것도 저장하거나 보내지 않는다.
   fill  : 배경이 흰색이 아니고, 위아래 가장자리가 고르다 → 목록에 넣는다
   touch : 배경이 흰색이 아니지만 옷이 위아래 끝에 닿는다 → 채우면 번지므로 넣지 않는다
   나머지(흰 배경)는 그대로 둔다. */
(async () => {
  const html = await (await fetch('/')).text();
  const data = await (await fetch('/' + html.match(/assets\/data\.[0-9a-f]+\.json/)[0])).json();
  const list = data.products.items.map((d, i) => ({ i, brand: d.brand, name: d.name, url: d.ph })).filter((x) => x.url);
  const out = { fill: [], touch: [], broken: [] };
  const edge = (g, y, w, h) => {
    const p = g.getImageData(0, y, w, h).data, L = [], c = [0, 0, 0];
    for (let x = 0; x < w; x++) {
      const m = [0, 0, 0];
      for (let k = 0; k < h; k++) for (let n = 0; n < 3; n++) m[n] += p[4 * (k * w + x) + n] / h;
      for (let n = 0; n < 3; n++) c[n] += m[n] / w;
      L.push((m[0] * 3 + m[1] * 6 + m[2]) / 10);
    }
    let jump = 0;
    for (let x = 4; x < w; x++) jump = Math.max(jump, Math.abs(L[x] - L[x - 4]));
    return { low: Math.min(...c), jump };
  };
  const one = async (x) => {
    try {
      const r = await fetch(x.url + (x.url.includes('?') ? '&' : '?') + 'width=240', { mode: 'cors', referrerPolicy: 'no-referrer' });
      const im = await createImageBitmap(await r.blob());
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0);
      const t = Math.max(2, Math.round(c.height * 0.02)), a = edge(g, 0, c.width, t), b = edge(g, c.height - t, c.width, t);
      if (Math.min(a.low, b.low) >= 248) return;
      (Math.max(a.jump, b.jump) <= 7 ? out.fill : out.touch).push(x);
    } catch (e) { out.broken.push(x); }
  };
  const q = list.slice();
  await Promise.all(Array.from({ length: 10 }, async () => { while (q.length) await one(q.shift()); }));
  Object.keys(out).forEach((k) => { out[k].sort((a, b) => a.i - b.i); console.log(k, out[k].length); console.table(out[k]); });
  console.log(JSON.stringify(out.fill.map((x) => x.url.split('?')[0]), null, 2));
  return out;
})();
