// JP · Japan Morgan 공식 상품 사진 검색 (Supabase Edge Function: product-photo)
// 지원 공식 API (어느 쪽이든 Supabase Secrets에 키를 넣으면 자동 활성화):
//   1) Rakuten Ichiba Item Search API — Secret: RAKUTEN_APP_ID (선택: RAKUTEN_AFFILIATE_ID)
//   2) Yahoo!ショッピング V3 API — Secret: YAHOO_CLIENT_ID
// 중고·구매대행·병행수입 상품은 제외하고, 품번이 일치하는 신품 사진과 판매점 출처만 캐싱합니다.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), {
    status: s,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

const norm = (s: string) => String(s || "").toLowerCase().replace(/[^0-9a-z]/g, "");
const BAD = /中古|USED|ユーズド|古着|レンタル|購入代行|代理購入|並行輸入|訳あり|ジャンク/i;

type PhotoMatch = {
  img: string;
  url: string;
  shop: string;
  price: number | null;
  source: "rakuten" | "yahoo";
};

async function searchRakuten(appId: string, brand: string, code: string): Promise<PhotoMatch | null> {
  const q = new URL("https://app.rakuten.co.jp/services/api/IchibaItem/Search/20220601");
  q.searchParams.set("applicationId", appId);
  q.searchParams.set("keyword", `${brand} ${code}`);
  q.searchParams.set("hits", "20");
  q.searchParams.set("imageFlag", "1");
  q.searchParams.set("availability", "1");
  q.searchParams.set("formatVersion", "2");
  const affId = (Deno.env.get("RAKUTEN_AFFILIATE_ID") || "").trim();
  if (affId) q.searchParams.set("affiliateId", affId);

  const r = await fetch(q, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) return null;
  const j = await r.json();
  const nc = norm(code);
  const items = Array.isArray(j.Items) ? j.Items : [];
  const hit = items.find((h: any) => {
    const title = String(h.itemName || "");
    const imgUrl = Array.isArray(h.mediumImageUrls) ? h.mediumImageUrls[0] : "";
    return nc.length >= 3 && norm(title).includes(nc) && !BAD.test(title) && !!imgUrl;
  });
  if (!hit) return null;
  const rawImg = String(hit.mediumImageUrls[0] || "");
  const hiImg = rawImg.includes("_ex=") ? rawImg.replace(/_ex=\d+x\d+/, "_ex=600x600") : rawImg;
  return {
    img: hiImg,
    url: String(hit.affiliateUrl || hit.itemUrl || ""),
    shop: String(hit.shopName || ""),
    price: Number(hit.itemPrice) || null,
    source: "rakuten",
  };
}

async function searchYahoo(appId: string, brand: string, code: string): Promise<PhotoMatch | null> {
  const q = new URL("https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch");
  q.searchParams.set("appid", appId);
  q.searchParams.set("query", `${brand} ${code}`);
  q.searchParams.set("results", "20");
  q.searchParams.set("image_size", "600");
  q.searchParams.set("condition", "new");

  const r = await fetch(q, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) return null;
  const j = await r.json();
  const nc = norm(code);
  const hit = (j.hits || []).find(
    (h: any) =>
      nc.length >= 3 &&
      norm(h.name).includes(nc) &&
      !BAD.test(h.name || "") &&
      (h.exImage?.url || h.image?.medium),
  );
  if (!hit) return null;
  return {
    img: String(hit.exImage?.url || hit.image?.medium),
    url: String(hit.url || ""),
    shop: String(hit.seller?.name || ""),
    price: Number(hit.price) || null,
    source: "yahoo",
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  let body: { key?: string; brand?: string; code?: string; force?: boolean };
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad json" }, 400);
  }

  const key = String(body.key || "").slice(0, 120);
  const brand = String(body.brand || "").slice(0, 60);
  const code = String(body.code || "").slice(0, 60);
  if (!key || !brand || !code || key !== `${brand}|${code}`) {
    return json({ error: "bad request" }, 400);
  }

  const sb = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // 1) 캐시 확인 (사진 있음 30일, 없음 7일)
  if (!body.force) {
    const { data: c } = await sb.from("product_photos").select("*").eq("item_key", key).maybeSingle();
    if (c && Date.now() - Date.parse(c.checked_at) < (c.img ? 30 : 7) * 864e5) {
      return json({ configured: true, cached: true, ...c });
    }
  }

  const rakutenKey = (Deno.env.get("RAKUTEN_APP_ID") || "").trim();
  const yahooKey = (Deno.env.get("YAHOO_CLIENT_ID") || "").trim();

  // API 키 미등록 시 에러 대신 깔끔한 상태 반환 (DB에 null 캐싱하지 않음)
  if (!rakutenKey && !yahooKey) {
    return json({ configured: false, img: null, source: null });
  }

  // 2) 공식 API 순차 검색 (Rakuten -> Yahoo)
  let match: PhotoMatch | null = null;
  if (rakutenKey) {
    try {
      match = await searchRakuten(rakutenKey, brand, code);
    } catch {
      match = null;
    }
  }
  if (!match && yahooKey) {
    try {
      match = await searchYahoo(yahooKey, brand, code);
    } catch {
      match = null;
    }
  }

  const row = {
    item_key: key,
    img: match ? match.img : null,
    url: match ? match.url : null,
    shop: match ? match.shop : null,
    price: match ? match.price : null,
    source: match ? match.source : rakutenKey ? "rakuten" : "yahoo",
    checked_at: new Date().toISOString(),
  };

  await sb.from("product_photos").upsert(row);
  return json({ configured: true, cached: false, ...row });
});
