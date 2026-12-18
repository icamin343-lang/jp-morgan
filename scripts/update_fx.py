#!/usr/bin/env python3
"""JP · Japan Morgan 환율 자동 갱신 스크립트.

우선순위:
1) 한국수출입은행 Open API (환경변수 EXIM_API_KEY가 있을 때)
2) 하나은행 고시 매매기준율 (네이버 금융, 키 불필요)
3) 유럽중앙은행(ECB) 기준 환율 (Frankfurter API, 비상 폴백)

원칙:
- 어떤 소스에서 가져왔든 실제 출처와 확인 날짜를 정확하게 기록합니다.
- 비정상 범위의 환율이나 실패 응답은 절대 저장하지 않습니다.
- 갱신 성공 시 data/fx.json 저장 후 src/build.py를 실행해 site/까지 동기화합니다.
"""

from __future__ import annotations

import json
import os
import re
import ssl
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FX = ROOT / "data" / "fx.json"
KST = timezone(timedelta(hours=9))
UA = "JP-JapanMorgan-FxUpdater/1.0 (+https://github.com/icamin343-lang/jp-morgan)"


def fetch_json(url: str, timeout: int = 15, verify_ssl: bool = True):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    ctx = None if verify_ssl else ssl._create_unverified_context()
    with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
    return json.loads(raw)


def parse_num(val: str | float | int) -> float:
    return float(str(val).replace(",", "").strip())


def require_iso_date(val: object, label: str = "고시 날짜") -> str:
    s = str(val or "").strip()[:10]
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", s):
        raise ValueError(f"{label}를 확인할 수 없습니다: {val!r}")
    datetime.strptime(s, "%Y-%m-%d")
    return s


def validate_rates(jpy100: float, usd: float) -> None:
    if not (500.0 <= jpy100 <= 1500.0):
        raise ValueError(f"JPY(100) 환율이 정상 범위를 벗어났습니다: {jpy100}")
    if not (900.0 <= usd <= 2000.0):
        raise ValueError(f"USD 환율이 정상 범위를 벗어났습니다: {usd}")


def try_koreaexim(api_key: str, now_kst: datetime) -> dict | None:
    """1순위: 한국수출입은행 Open API (영업일 기준 최대 7일 역순 탐색)."""
    for delta in range(8):
        dt = now_kst - timedelta(days=delta)
        ymd = dt.strftime("%Y%m%d")
        iso = dt.strftime("%Y-%m-%d")
        params = urllib.parse.urlencode({"authkey": api_key, "searchdate": ymd, "data": "AP01"})
        url = f"https://oapi.koreaexim.go.kr/site/program/financial/exchangeJSON?{params}"
        try:
            rows = fetch_json(url, timeout=15)
        except Exception as exc:
            print(f"[koreaexim] {iso} 조회 실패: {exc}", file=sys.stderr)
            continue
        if not isinstance(rows, list) or not rows:
            continue
        jpy_row = next((r for r in rows if r.get("cur_unit") in ("JPY(100)", "JPY")), None)
        usd_row = next((r for r in rows if r.get("cur_unit") == "USD"), None)
        if not (jpy_row and usd_row):
            continue
        jpy100 = parse_num(jpy_row["deal_bas_r"])
        if jpy_row.get("cur_unit") == "JPY" and jpy100 < 100:
            jpy100 *= 100.0
        usd = parse_num(usd_row["deal_bas_r"])
        validate_rates(jpy100, usd)
        iso = require_iso_date(iso, "한국수출입은행 고시일")
        return {
            "rate": round(jpy100, 2),
            "date": iso,
            "source": "한국수출입은행 매매기준율",
            "updatedAt": now_kst.isoformat(timespec="seconds"),
            "usd": round(usd, 2),
            "usdDate": iso,
            "usdSource": "한국수출입은행 매매기준율",
        }
    return None


def try_hana_naver(now_kst: datetime) -> dict | None:
    """2순위: 하나은행 고시 매매기준율 (네이버 금융 일별 시세 — 실제 은행 고시일 포함)."""
    jpy_url = "https://m.stock.naver.com/front-api/marketIndex/prices?category=exchange&reutersCode=FX_JPYKRW&page=1"
    usd_url = "https://m.stock.naver.com/front-api/marketIndex/prices?category=exchange&reutersCode=FX_USDKRW&page=1"
    jpy_data = fetch_json(jpy_url, timeout=15)
    usd_data = fetch_json(usd_url, timeout=15)

    jpy_rows = jpy_data.get("result") or []
    usd_rows = usd_data.get("result") or []
    if not jpy_rows or not usd_rows:
        raise ValueError("네이버 금융 환율 일별 시세 응답이 비어 있습니다.")

    jpy_row = jpy_rows[0]
    usd_row = usd_rows[0]
    jpy_iso = require_iso_date(jpy_row.get("localTradedAt"), "하나은행 JPY 고시일")
    usd_iso = require_iso_date(usd_row.get("localTradedAt"), "하나은행 USD 고시일")

    jpy100 = parse_num(jpy_row["closePrice"])
    usd = parse_num(usd_row["closePrice"])
    validate_rates(jpy100, usd)

    return {
        "rate": round(jpy100, 2),
        "date": jpy_iso,
        "source": "하나은행 고시 매매기준율",
        "updatedAt": now_kst.isoformat(timespec="seconds"),
        "usd": round(usd, 2),
        "usdDate": usd_iso,
        "usdSource": "하나은행 고시 매매기준율",
    }


def try_frankfurter(now_kst: datetime) -> dict | None:
    """3순위: 유럽중앙은행(ECB) 기준 환율 (비상 폴백)."""
    data = fetch_json("https://api.frankfurter.dev/v1/latest?base=JPY&symbols=KRW,USD", timeout=15)
    rates = data.get("rates") or {}
    krw_per_jpy = parse_num(rates["KRW"])
    usd_per_jpy = parse_num(rates["USD"])
    jpy100 = krw_per_jpy * 100.0
    usd = krw_per_jpy / usd_per_jpy
    validate_rates(jpy100, usd)

    iso = require_iso_date(data.get("date"), "ECB 고시일")
    return {
        "rate": round(jpy100, 2),
        "date": iso,
        "source": "유럽중앙은행(ECB) 기준 환율",
        "updatedAt": now_kst.isoformat(timespec="seconds"),
        "usd": round(usd, 2),
        "usdDate": iso,
        "usdSource": "유럽중앙은행(ECB) 기준 환율",
    }


def main() -> int:
    now_kst = datetime.now(KST)
    result = None

    exim_key = os.environ.get("EXIM_API_KEY", "").strip()
    if exim_key:
        try:
            result = try_koreaexim(exim_key, now_kst)
            if result:
                print("[fx] 한국수출입은행 Open API에서 환율을 가져왔습니다.")
        except Exception as exc:
            print(f"[fx] 한국수출입은행 조회 실패, 다음 소스로 전환합니다: {exc}", file=sys.stderr)

    if result is None:
        try:
            result = try_hana_naver(now_kst)
            if result:
                print("[fx] 하나은행 고시 매매기준율에서 환율을 가져왔습니다.")
        except Exception as exc:
            print(f"[fx] 하나은행 조회 실패, 비상 폴백으로 전환합니다: {exc}", file=sys.stderr)

    if result is None:
        try:
            result = try_frankfurter(now_kst)
            if result:
                print("[fx] 유럽중앙은행(Frankfurter)에서 환율을 가져왔습니다.")
        except Exception as exc:
            print(f"[fx] 모든 환율 소스 조회 실패: {exc}", file=sys.stderr)
            return 1

    old = {}
    if DATA_FX.is_file():
        try:
            old = json.loads(DATA_FX.read_text(encoding="utf-8"))
        except Exception:
            old = {}

    if (
        "--skip-unchanged" in sys.argv
        and old
        and old.get("rate") == result["rate"]
        and old.get("date") == result["date"]
        and old.get("usd") == result["usd"]
        and old.get("source") == result["source"]
    ):
        print(
            f"[fx] 환율 변동 없음: 100엔={result['rate']}원, 1달러={result['usd']}원 ({result['date']}) — 기존 값을 유지합니다."
        )
        return 0

    DATA_FX.write_text(json.dumps(result, ensure_ascii=False) + "\n", encoding="utf-8")
    print(
        f"[fx] 갱신 완료: 100엔={result['rate']}원 (이전 {old.get('rate')}), "
        f"1달러={result['usd']}원 ({result['date']} · {result['source']})"
    )

    if "--no-build" not in sys.argv:
        sys.path.insert(0, str(ROOT / "src"))
        import build as site_build  # type: ignore

        site_build.build(skip_seo="--with-seo" not in sys.argv)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
