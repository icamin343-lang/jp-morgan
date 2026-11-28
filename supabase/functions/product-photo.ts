// JP 상품 사진 찾기 (Supabase Edge Function: product-photo)
// Yahoo!ショッピング 상품 검색으로 품번이 맞는 상품 사진을 찾아 product_photos 표에 저장합니다.
// 필요한 비밀 값: YAHOO_CLIENT_ID (Supabase > Edge Functions > Secrets 에 넣기)
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const norm = (s: string) => String(s || "").toLowerCase().replace(/[^0-9a-z]/g, "");
const BAD = /中古|USED|ユーズド|古着|レンタル|購入代行|代理購入|並行輸入/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let body: { key?: string; brand?: string; code?: string };
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  const key = String(body.key || "").slice(0, 120);
  const brand = String(body.brand || "").slice(0, 60);
  const code = String(body.code || "").slice(0, 60);
  if (!key || !brand || !code || key !== brand + "|" + code) return json({ error: "bad request" }, 400);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // 1) 이미 찾아 둔 결과가 있으면 그대로 돌려주기 (사진 있음 30일, 없음 7일)
  const { data: c } = await sb.from("product_photos").select("*").eq("item_key", key).maybeSingle();
  if (c && Date.now() - Date.parse(c.checked_at) < (c.img ? 30 : 7) * 864e5) return json(c);

  // 2) Yahoo!ショッピング 검색
  const appid = Deno.env.get("YAHOO_CLIENT_ID");
  if (!appid) return json({ error: "YAHOO_CLIENT_ID missing" }, 500);
  const q = new URL("https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch");
  q.searchParams.set("appid", appid);
  q.searchParams.set("query", `${brand} ${code}`);
  q.searchParams.set("results", "20");
  q.searchParams.set("image_size", "600");
  q.searchParams.set("condition", "new");
  const r = await fetch(q);
  if (!r.ok) return json({ error: "yahoo " + r.status }, 502);
  const j = await r.json();

  // 3) 상품명에 품번이 들어 있고, 중고·대행 상품이 아닌 첫 결과
  const nc = norm(code);
  const hit = (j.hits || []).find((h: any) =>
    nc.length >= 3 && norm(h.name).includes(nc) && !BAD.test(h.name || "") && (h.exImage?.url || h.image?.medium)
  );
  const row = {
    item_key: key,
    img: hit ? (hit.exImage?.url || hit.image?.medium) : null,
    url: hit ? hit.url : null,
    shop: hit ? (hit.seller?.name || "") : null,
    price: hit ? hit.price : null,
    source: "yahoo",
    checked_at: new Date().toISOString(),
  };
  await sb.from("product_photos").upsert(row);
  return json(row);
});
