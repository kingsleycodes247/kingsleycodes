"""Aggregations for the Studio analytics dashboard."""
from collections import Counter
from datetime import datetime, time, timedelta
from datetime import timezone as dt_tz

from django.db.models import Avg, Count
from django.db.models.functions import TruncDate
from django.utils import timezone

from leads.models import Lead

from .models import Event, PageView, WebVital


def _delta(cur, prev):
    if not prev:
        return None if not cur else 100.0
    return round((cur - prev) / prev * 100, 1)


def _totals(pv, ev):
    views = pv.count()
    visitors = pv.values("visitor").distinct().count()
    engaged = pv.filter(engaged_ms__gt=0).aggregate(a=Avg("engaged_ms"))["a"] or 0
    per_visitor = dict(pv.values_list("visitor").annotate(c=Count("id")))
    evt = set(ev.values_list("visitor", flat=True).distinct())
    bounces = sum(1 for v, c in per_visitor.items() if c == 1 and v not in evt)
    return {
        "views": views,
        "visitors": visitors,
        "engaged_s": round(engaged / 1000),
        "bounce": round(bounces / len(per_visitor) * 100, 1) if per_visitor else 0,
        "pages_per_visit": round(views / visitors, 2) if visitors else 0,
    }


def _group(qs, field, limit=8, empty="Unknown"):
    rows = qs.values(field).annotate(views=Count("id"), visitors=Count("visitor", distinct=True)).order_by("-visitors", "-views")[:limit]
    return [{"label": r[field] or empty, "visitors": r["visitors"], "views": r["views"]} for r in rows]


def _vitals(since):
    out = {}
    for name in ("LCP", "INP", "CLS", "FCP", "TTFB"):
        rows = list(WebVital.objects.filter(name=name, created_at__gte=since).order_by("value").values_list("value", "rating")[:5000])
        if not rows:
            out[name] = None
            continue
        values = [r[0] for r in rows]
        ratings = Counter(r[1] for r in rows)
        out[name] = {
            "p75": values[int(0.75 * (len(values) - 1))], "n": len(values),
            "good": ratings.get("good", 0), "ni": ratings.get("needs-improvement", 0), "poor": ratings.get("poor", 0),
        }
    return out


def overview(days):
    days = max(1, min(int(days), 365))
    now = timezone.now()
    dates = [now.date() - timedelta(days=i) for i in range(days - 1, -1, -1)]
    start = datetime.combine(dates[0], time.min, tzinfo=dt_tz.utc)
    prev_start = start - timedelta(days=days)

    pv, ev = PageView.objects.filter(created_at__gte=start), Event.objects.filter(created_at__gte=start)
    ppv = PageView.objects.filter(created_at__gte=prev_start, created_at__lt=start)
    pev = Event.objects.filter(created_at__gte=prev_start, created_at__lt=start)
    cur, prev = _totals(pv, ev), _totals(ppv, pev)

    by_day = {r["d"]: r for r in pv.annotate(d=TruncDate("created_at")).values("d").annotate(
        views=Count("id"), visitors=Count("visitor", distinct=True))}
    series = [{"date": d.isoformat(), "views": by_day[d]["views"] if d in by_day else 0,
               "visitors": by_day[d]["visitors"] if d in by_day else 0} for d in dates]

    pages = [{"path": r["path"], "views": r["views"], "visitors": r["visitors"],
              "engaged_s": round((r["eng"] or 0) / 1000)}
             for r in pv.values("path").annotate(views=Count("id"), visitors=Count("visitor", distinct=True),
                                                 eng=Avg("engaged_ms")).order_by("-views")[:10]]

    contact_visitors = pv.filter(path__startswith="/contact").values("visitor").distinct().count()
    project_visitors = pv.filter(path__startswith="/projects").values("visitor").distinct().count()
    sent = ev.filter(name="contact_submit").values("visitor").distinct().count()
    leads = Lead.objects.filter(created_at__gte=start)

    return {
        "days": days,
        "totals": cur,
        "deltas": {k: _delta(cur[k], prev[k]) for k in ("views", "visitors", "engaged_s", "pages_per_visit")},
        "series": series,
        "pages": pages,
        "sources": _group(pv, "source", empty="Direct"),
        "regions": _group(pv, "region"),
        "countries": _group(pv.exclude(country=""), "country"),
        "devices": _group(pv, "device"),
        "browsers": _group(pv, "browser", 6),
        "events": [{"name": r["name"], "count": r["n"], "visitors": r["v"]} for r in
                   ev.values("name").annotate(n=Count("id"), v=Count("visitor", distinct=True)).order_by("-n")],
        "funnel": [
            {"label": "Visitors", "value": cur["visitors"]},
            {"label": "Viewed projects", "value": project_visitors},
            {"label": "Opened contact", "value": contact_visitors},
            {"label": "Sent a message", "value": sent},
        ],
        "leads": {
            "total": leads.count(),
            "by_region": [{"label": r["region"] or "Not given", "value": r["n"]} for r in leads.values("region").annotate(n=Count("id")).order_by("-n")],
            "by_type": [{"label": r["project_type"] or "Not given", "value": r["n"]} for r in leads.values("project_type").annotate(n=Count("id")).order_by("-n")],
        },
        "vitals": _vitals(start),
    }


def realtime():
    since = timezone.now() - timedelta(minutes=3)
    live = PageView.objects.filter(last_seen__gte=since)
    return {
        "online": live.values("visitor").distinct().count(),
        "pages": [{"path": r["path"], "visitors": r["v"]} for r in
                  live.values("path").annotate(v=Count("visitor", distinct=True)).order_by("-v")[:6]],
        "recent": [{"path": p.path, "source": p.source or "Direct", "device": p.device, "region": p.region,
                    "at": p.created_at.isoformat()} for p in PageView.objects.all()[:8]],
    }
