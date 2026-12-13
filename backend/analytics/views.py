from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from core.utils import rate_limit

from .models import Event, PageView, WebVital
from .utils import (classify_source, client_ip, country_for, is_bot, parse_ua, referrer_host,
                    tz_to_region, visitor_hash)

EVENT_NAMES = {"contact_submit", "cta_click", "project_click", "product_click", "waitlist_join",
               "resume_download", "email_click", "whatsapp_click", "calendar_click", "social_click"}
VITALS = {"LCP", "INP", "CLS", "FCP", "TTFB"}


class CollectView(APIView):
    """First-party, cookie-less analytics beacon. Always answers 204/200 quickly."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        ua = request.META.get("HTTP_USER_AGENT", "")
        if is_bot(ua) or request.META.get("HTTP_DNT") == "1" or request.META.get("HTTP_SEC_GPC") == "1":
            return Response(status=204)
        user = getattr(request, "_request", request)
        if getattr(getattr(user, "user", None), "is_superuser", False):
            return Response(status=204)  # never count the site owner
        ip = client_ip(request)
        vh = visitor_hash(ip, ua)
        if not rate_limit(f"collect:{vh}", 240, 60):
            return Response(status=204)

        d = request.data if isinstance(request.data, dict) else {}
        kind = d.get("type")
        path = str(d.get("path", ""))[:300]
        if kind != "ping" and (not path.startswith("/") or path.startswith("/studio")):
            return Response(status=204)

        if kind == "pageview":
            device, browser, os_name = parse_ua(ua)
            tz = str(d.get("tz", ""))[:64]
            ref = referrer_host(str(d.get("referrer", ""))[:500], request.get_host().split(":")[0])
            pv = PageView.objects.create(
                visitor=vh, path=path.split("?")[0], referrer_host=ref,
                source=classify_source(str(d.get("utm_source", ""))[:60], ref),
                utm_campaign=str(d.get("utm_campaign", ""))[:80], device=device, browser=browser, os=os_name,
                country=country_for(request, ip), region=tz_to_region(tz), tz=tz,
                screen_w=min(int(d.get("w") or 0), 10000) if str(d.get("w", "")).isdigit() else 0,
            )
            return Response({"id": pv.id})

        if kind == "ping":
            try:
                pk, ms = int(d.get("id")), int(d.get("ms", 0))
            except (TypeError, ValueError):
                return Response(status=204)
            PageView.objects.filter(pk=pk, visitor=vh).update(
                last_seen=timezone.now(), engaged_ms=min(max(ms, 0), 3_600_000))
            return Response(status=204)

        if kind == "event" and d.get("name") in EVENT_NAMES:
            Event.objects.create(visitor=vh, name=d["name"], label=str(d.get("label", ""))[:120], path=path)
            return Response(status=204)

        if kind == "vital" and d.get("name") in VITALS:
            try:
                value = float(d.get("value"))
            except (TypeError, ValueError):
                return Response(status=204)
            WebVital.objects.create(name=d["name"], value=value, rating=str(d.get("rating", ""))[:20],
                                    path=path, device=parse_ua(ua)[0])
            return Response(status=204)
        return Response(status=204)
