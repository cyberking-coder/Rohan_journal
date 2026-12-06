# ForexFactory calendar adapter via faireconomy's public XML mirror.
#
# No API key, no quota, no account — faireconomy publishes the FF calendar
# as a weekly XML file that anyone can fetch. The catch is that the window
# is fixed at "this week" (and "next week" via a sibling file), so we walk
# both to cover ~14 days.
#
# Feed shape (<event> repeats):
#   <title>Non-Farm Employment Change</title>
#   <country>USD</country>            # already a currency code, despite the tag
#   <date>12-05-2026</date>           # US format MM-DD-YYYY
#   <time>8:30am</time>               # New York local time (FF default)
#   <impact>High</impact>             # High / Medium / Low / Holiday
#   <forecast>200K</forecast>
#   <previous>180K</previous>
#
# Times are published in New York local — FF's own convention. We localise
# via America/New_York (DST-aware) before converting to UTC. "All Day" and
# "Tentative" entries pin to midnight NY so holidays and un-timed releases
# still show on the calendar.

import json
import os
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

MIRRORS = {
    "thisweek": "https://nfs.faireconomy.media/ff_calendar_thisweek.xml",
    "nextweek": "https://nfs.faireconomy.media/ff_calendar_nextweek.xml",
}

IMPACT_MAP = {
    "High": "high",
    "Medium": "medium",
    "Low": "low",
    "Holiday": "low",
    "Non-Economic": "low",
}


def _fetch_xml(url):
    req = urllib.request.Request(url, headers={
        "Accept": "application/xml, text/xml, */*",
        "User-Agent": "forexgreek-journal/1.0",
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")[:200]
        raise SystemExit(f"forexfactory {e.code} at {url}: {detail}")


def _ny_to_utc(date_str, time_str):
    """`date_str` like '12-05-2026' (MM-DD-YYYY), `time_str` like '8:30am',
    'All Day' or 'Tentative'. Returns an ISO 8601 UTC string, or None if
    the date can't be parsed."""
    try:
        d = datetime.strptime(date_str, "%m-%d-%Y").date()
    except (ValueError, TypeError):
        return None

    t = (time_str or "").strip().lower()
    if not t or t in ("all day", "tentative", "day 1", "day 2"):
        hour, minute = 0, 0
    else:
        for fmt in ("%I:%M%p", "%I%p"):
            try:
                parsed = datetime.strptime(t.replace(" ", ""), fmt)
                hour, minute = parsed.hour, parsed.minute
                break
            except ValueError:
                continue
        else:
            hour, minute = 0, 0

    try:
        from zoneinfo import ZoneInfo
        tz = ZoneInfo("America/New_York")
    except Exception:
        tz = timezone.utc

    dt = datetime(d.year, d.month, d.day, hour, minute, tzinfo=tz)
    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def _text(el, tag):
    child = el.find(tag)
    if child is None or child.text is None:
        return ""
    return child.text.strip()


def _normalise(el):
    date = _text(el, "date")
    time = _text(el, "time")
    event_at = _ny_to_utc(date, time)
    currency = _text(el, "country").upper()      # tag is "country" but holds currency
    title = _text(el, "title")
    impact = _text(el, "impact")
    return {
        "event_at": event_at,
        "currency": currency,
        "title": title,
        "impact": IMPACT_MAP.get(impact, "low"),
        "actual": _text(el, "actual") or None,
        "forecast": _text(el, "forecast") or None,
        "previous": _text(el, "previous") or None,
        # Day-level key so a re-fetch with the published actual replaces
        # the earlier row rather than piling up alongside it.
        "external_id": f"{currency}:{(event_at or '')[:10]}:{title}",
        "source": "forexfactory",
    }


def fetch(days=14, dump=False, dataset_id=None):
    """Walks this week + next week mirrors. `days` is accepted for
    interface parity but doesn't drive the window — the feed is fixed."""
    _ = (days, dataset_id)

    events = []
    for name, url in MIRRORS.items():
        try:
            xml_text = _fetch_xml(url)
        except SystemExit as e:
            # Next week might not be posted yet — don't fail the run over it.
            if name == "nextweek":
                print(f"[forexfactory] {name} unavailable: {e}")
                continue
            raise
        root = ET.fromstring(xml_text)
        batch = [_normalise(el) for el in root.findall("event")]
        print(f"[forexfactory] {name}: {len(batch)} events")
        events.extend(batch)

    if dump and events:
        print("[forexfactory] first record:")
        print(json.dumps(events[0], indent=2, default=str))

    # De-dupe on external_id.
    seen = set()
    out = []
    for row in events:
        if not row["currency"] or not row["title"] or not row["event_at"]:
            continue
        if row["external_id"] in seen:
            continue
        seen.add(row["external_id"])
        out.append(row)

    print(f"[forexfactory] {len(events)} raw / {len(out)} unique")
    return out
