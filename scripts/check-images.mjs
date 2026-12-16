#!/usr/bin/env node
/**
 * data/products.json에 등록된 모든 외부 상품 이미지 URL(ph)에 HEAD 요청을 보내
 * 깨진 이미지(4xx/5xx/네트워크 오류/비이미지 Content-Type)를 찾아 출력합니다.
 *
 * 사용법 (Node 18+):
 *   node scripts/check-images.mjs
 *   node scripts/check-images.mjs --concurrency=12 --timeout=8000
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.resolve(__dirname, '../data/products.json');

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? 'true'];
  }),
);
const CONCURRENCY = Math.max(1, Number(args.concurrency || 10));
const TIMEOUT_MS = Math.max(1000, Number(args.timeout || 10000));

async function checkOne(entry) {
  const { id, brand, name, url } = entry;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    let res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'User-Agent': 'KIRAKIRA-ImageCheck/1.0' },
    });
    // 일부 CDN은 HEAD에 405/403을 반환하므로 GET(Range: bytes=0-0)으로 재확인
    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: ctrl.signal,
        headers: { 'User-Agent': 'KIRAKIRA-ImageCheck/1.0', Range: 'bytes=0-0' },
      });
    }
    const ct = res.headers.get('content-type') || '';
    const ok = res.ok && (!ct || /^image\//i.test(ct) || /octet-stream/i.test(ct));
    return { id, brand, name, url, ok, status: res.status, contentType: ct };
  } catch (err) {
    return {
      id,
      brand,
      name,
      url,
      ok: false,
      status: 0,
      error: err?.name === 'AbortError' ? `TIMEOUT(${TIMEOUT_MS}ms)` : String(err?.message || err),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const raw = await fs.readFile(DATA_PATH, 'utf8');
  const data = JSON.parse(raw);
  const targets = (data.items || [])
    .map((it, id) => ({ id, brand: it.brand, name: it.name, url: it.ph }))
    .filter((x) => typeof x.url === 'string' && /^https?:\/\//i.test(x.url));

  console.log(`총 ${targets.length}개 외부 이미지 URL 점검 시작 (동시 요청 ${CONCURRENCY}개)…`);

  const broken = [];
  let cursor = 0;

  async function worker() {
    while (cursor < targets.length) {
      const idx = cursor++;
      const res = await checkOne(targets[idx]);
      if (!res.ok) broken.push(res);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  if (!broken.length) {
    console.log(`✅ 정상: ${targets.length}/${targets.length}개 모두 접근 가능합니다.`);
    return;
  }

  console.log(`\n❌ 깨진 이미지 ${broken.length}개 발견 (전체 ${targets.length}개 중):`);
  for (const b of broken) {
    const reason = b.error || `HTTP ${b.status}${b.contentType ? ` (${b.contentType})` : ''}`;
    console.log(`- [#${b.id}] ${b.brand} | ${b.name} | ${reason} | ${b.url}`);
  }
  process.exitCode = 1;
}

main().catch((err) => {
  console.error('이미지 점검 중 오류:', err);
  process.exit(2);
});
