// JP · Japan Morgan 실시간 환율 자동 갱신 (Supabase Edge Function: update-fx)
// 우선순위: 1) 한국수출입은행(EXIM_API_KEY) -> 2) 하나은행(네이버 금융) -> 3) ECB(Frankfurter)
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

const parseNum = (v: unknown) => Number(String(v ?? "").replace(/,/g, "").trim());

function kstNow(): Date {
  return new Date(Date.now() + 9 * 60 * 60 * 1000);
}

function isoDateKst(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function koDate(iso: string): string {
  const [, m, day] = iso.split("-");
  return `${Number(m)}월 ${Number(day)}일`;
}

function validate(rate: number, usd: number) {
  if (!Number.isFinite(rate) || rate < 500 || rate > 1500) {
    throw new Error(`JPY(100) out of range: ${rate}`);
  }
  if (!Number.isFinite(usd) || usd < 900 || usd > 2000) {
    throw new Error(`USD out of range: ${usd}`);
  }
}

async function tryKoreaExim(apiKey: string) {
  const now = kstNow();
  for (let delta = 0; delta <= 7; delta++) {
    const d = new Date(now.getTime() - delta * 86400_000);
    const iso = isoDateKst(d);
    const ymd = iso.replace(/-/g, "");
    const u = `https://oapi.koreaexim.go.kr/site/program/financial/exchangeJSON?authkey=${encodeURIComponent(apiKey)}&searchdate=${ymd}&data=AP01`;
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(12000) });
      if (!r.ok) continue;
      const rows = await r.json();
      if (!Array.isArray(rows) || !rows.length) continue;
      const jpyRow = rows.find((x: any) => x.cur_unit === "JPY(100)" || x.cur_unit === "JPY");
      const usdRow = rows.find((x: any) => x.cur_unit === "USD");
      if (!jpyRow || !usdRow) continue;
      let rate = parseNum(jpyRow.deal_bas_r);
      if (jpyRow.cur_unit === "JPY" && rate < 100) rate *= 100;
      const usd = parseNum(usdRow.deal_bas_r);
      validate(rate, usd);
      return {
        rate: Math.round(rate * 100) / 100,
        date: iso,
        source: `한국수출입은행 매매기준율 (${koDate(iso)} 기준)`,
        usd: Math.round(usd * 100) / 100,
        usd_date: iso,
        usd_source: "한국수출입은행 매매기준율",
      };
    } catch {
      continue;
    }
  }
  return null;
}

async function tryHanaNaver() {
  const base =
    "https://m.search.naver.com/p/csearch/content/qapirender.nhn?key=calculator&pkid=141&q=%ED%99%98%EC%9C%A8&where=m&u1=keb&u6=standardUnit&u7=0&u4=KRW&u8=down";
  const [rj, ru] = await Promise.all([
    fetch(`${base}&u3=JPY&u2=100`, { signal: AbortSignal.timeout(12000) }),
    fetch(`${base}&u3=USD&u2=1`, { signal: AbortSignal.timeout(12000) }),
  ]);
  if (!rj.ok || !ru.ok) throw new Error(`Naver HTTP ${rj.status}/${ru.status}`);
  const [dj, du] = await Promise.all([rj.json(), ru.json()]);
  const rate = parseNum(dj?.country?.[1]?.value);
  const usd = parseNum(du?.country?.[1]?.value);
  validate(rate, usd);
  const iso = isoDateKst(kstNow());
  return {
    rate: Math.round(rate * 100) / 100,
    date: iso,
    source: `하나은행 고시 매매기준율 (${koDate(iso)} 기준)`,
    usd: Math.round(usd * 100) / 100,
    usd_date: iso,
    usd_source: "하나은행 고시 매매기준율",
  };
}

async function tryFrankfurter() {
  const r = await fetch("https://api.frankfurter.dev/v1/latest?base=JPY&symbols=KRW,USD", {
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw new Error(`Frankfurter HTTP ${r.status}`);
  const d = await r.json();
  const krwPerJpy = parseNum(d?.rates?.KRW);
  const usdPerJpy = parseNum(d?.rates?.USD);
  const rate = krwPerJpy * 100;
  const usd = krwPerJpy / usdPerJpy;
  validate(rate, usd);
  const iso = String(d?.date || isoDateKst(kstNow()));
  return {
    rate: Math.round(rate * 100) / 100,
    date: iso,
    source: `유럽중앙은행(ECB) 기준 환율 (${koDate(iso)} 기준)`,
    usd: Math.round(usd * 100) / 100,
    usd_date: iso,
    usd_source: "유럽중앙은행(ECB) 기준 환율",
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const sb = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // 10분 쿨다운: 외부 환율 API 남용 방지
  const { data: existing } = await sb
    .from("fx_rates")
    .select("*")
    .eq("id", "latest")
    .maybeSingle();

  if (existing && Date.now() - Date.parse(existing.updated_at) < 10 * 60 * 1000) {
    return json({ cached: true, ...existing });
  }

  let fx = null;
  const eximKey = (Deno.env.get("EXIM_API_KEY") || "").trim();
  if (eximKey) {
    try {
      fx = await tryKoreaExim(eximKey);
    } catch {
      fx = null;
    }
  }
  if (!fx) {
    try {
      fx = await tryHanaNaver();
    } catch {
      fx = null;
    }
  }
  if (!fx) {
    try {
      fx = await tryFrankfurter();
    } catch (e) {
      return json({ error: `all sources failed: ${String(e)}` }, 502);
    }
  }

  const row = {
    id: "latest",
    ...fx,
    updated_at: new Date().toISOString(),
  };

  const { error } = await sb.from("fx_rates").upsert(row);
  if (error) return json({ error: error.message }, 500);
  return json({ cached: false, ...row });
});
