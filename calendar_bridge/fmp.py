# FinancialModelingPrep economic-calendar adapter.
#
# Docs: https://site.financialmodelingprep.com/developer/docs#economic-calendar
#
# Auth: a free-tier key (250 requests/day) passed as the `apikey` query
# parameter. One request pulls the whole from/to window in UTC-native
# ISO timestamps — no timezone acrobatics, no scraping.
#
# Response shape (per https://financialmodelingprep.com/api/v3/economic_calendar):
#
#   {
#     "event": "15-Year Mortgage Rate",
#     "date": "2026-12-11 17:00:00",       # UTC, naive
#     "country": "US",
#     "currency": "USD",
#     "previous": 5.59,
#     "estimate": null,
#     "actual": null,
#     "change": null,
#     "impact": "Low",                      # Low / Medium / High / None
#     "changePercentage": null
#   }

import os
import json
import urllib.request
import urllib.error
import urllib.parse
from datetime import datetime, timedelta, timezone


BASE = "https://financialmodelingprep.com/stable/economic-calendar"

IMPACT_MAP = {
    "High": "high", "high": "high",
    "Medium": "medium", "medium": "medium",
    "Low": "low", "low": "low",
    "None": "low", "none": "low", "": "low",
}


def _key():
    k = (os.environ.get("FMP_API_KEY") or "").strip()
    if not k:
        raise SystemExit(
            "FMP_API_KEY is not set. Grab a free key at "
            "https://site.financialmodelingprep.com/developer/docs and add "
            "it as a repo secret named FMP_API_KEY."
        )
    return k


def _get(from_date, to_date):
    params = {
        "from": from_date.isoformat(),
        "to": to_date.isoformat(),
        "apikey": _key(),
    }
    url = f"{BASE}?{urllib.parse.urlencode(params)}"
    req = urllib.request.Request(url, headers={
        "Accept": "application/json",
        "User-Agent": "forexgreek-journal/1.0",
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = resp.read().decode("utf-8")
            return json.loads(body) if body else []
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")[:400]
        # Hide the key from the surfaced URL on error so it doesn't end up
        # in a screenshot or GitHub Actions log.
        safe = url.replace(_key(), "***")
        raise SystemExit(f"fmp {e.code} at {safe}: {detail}")


def _parse_time(value):
    """FMP returns naive UTC strings ('2026-12-11 17:00:00'). Stamp them
    as UTC and emit ISO 8601 so downstream code treats them consistently."""
    if not value:
        return None
    s = str(value).strip()
    for fmt in ("%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M:%S"):
        try:
            dt = datetime.strptime(s, fmt)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
        except ValueError:
            continue
    return s


def _normalise(item):
    event_at = _parse_time(item.get("date"))
    impact = (item.get("impact") or "").strip()
    return {
        "event_at": event_at,
        "currency": (item.get("currency") or "").strip().upper(),
        "title": (item.get("event") or "").strip(),
        "impact": IMPACT_MAP.get(impact, "low"),
        "actual": item.get("actual"),
        "forecast": item.get("estimate"),
        "previous": item.get("previous"),
        # Day-level external_id so a re-import with a nudged timestamp or
        # a published actual value updates the same row.
        "external_id": f"{item.get('currency','')}:{(event_at or '')[:10]}:{item.get('event','')}",
        "source": "fmp",
    }


def fetch(days=14, dump=False, dataset_id=None):
    """One request pulls the whole ±window. Default window: 2 days of
    history (so already-released figures update once actuals land) and
    `days` ahead of now."""
    _ = dataset_id

    today = datetime.now(timezone.utc).date()
    date_from = today - timedelta(days=2)
    date_to = today + timedelta(days=max(1, days))

    items = _get(date_from, date_to) or []

    if dump and items:
        print("[fmp] first record:")
        print(json.dumps(items[0], indent=2, default=str))

    # De-dupe on the same key we use for the DB.
    seen = set()
    out = []
    for raw in items:
        row = _normalise(raw)
        # Skip rows with no currency (FMP includes some global/holiday
        # entries without one; our UI is keyed by currency).
        if not row["currency"] or not row["title"] or not row["event_at"]:
            continue
        key = row["external_id"]
        if key in seen:
            continue
        seen.add(key)
        out.append(row)

    print(f"[fmp] {len(items)} raw / {len(out)} unique between {date_from} and {date_to}")
    return out
