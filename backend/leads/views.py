import logging

from django.conf import settings
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from analytics.utils import client_ip, ip_fingerprint
from core.utils import rate_limit, run_in_background

from .emails import notify
from .models import BUDGETS, PROJECT_TYPES, REGIONS, Lead

log = logging.getLogger(__name__)


class ContactSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    email = serializers.EmailField(max_length=254)
    company = serializers.CharField(max_length=160, required=False, allow_blank=True)
    project_type = serializers.ChoiceField(choices=PROJECT_TYPES, required=False, allow_blank=True)
    budget = serializers.ChoiceField(choices=BUDGETS, required=False, allow_blank=True)
    region = serializers.ChoiceField(choices=REGIONS, required=False, allow_blank=True)
    message = serializers.CharField(min_length=10, max_length=5000)
    website = serializers.CharField(required=False, allow_blank=True)  # honeypot
    elapsed_ms = serializers.IntegerField(required=False)


class ContactView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        ser = ContactSerializer(data=request.data)
        if not ser.is_valid():
            return Response({"errors": ser.errors}, status=400)
        d = ser.validated_data
        ip = ip_fingerprint(client_ip(request))
        if not rate_limit(f"contact:ip:{ip}", 5, 3600) or not rate_limit(f"contact:mail:{d['email'].lower()}", 3, 3600):
            return Response({"detail": "Too many messages. Please try again later."}, status=429)
        # Honeypot filled or form submitted impossibly fast: pretend success, store nothing.
        if d.get("website") or d.get("elapsed_ms", 5000) < 1500:
            return Response({"ok": True}, status=201)
        lead = Lead.objects.create(
            name=d["name"], email=d["email"], company=d.get("company", ""), project_type=d.get("project_type", ""),
            budget=d.get("budget", ""), region=d.get("region", ""), message=d["message"], source="contact",
        )
        run_in_background(notify, lead)
        return Response({"ok": True}, status=201)


class WaitlistView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = serializers.EmailField().run_validation(request.data.get("email", "")) if request.data.get("email") else None
        if not email:
            return Response({"errors": {"email": ["Enter a valid email address."]}}, status=400)
        product = str(request.data.get("product", ""))[:120]
        if not rate_limit(f"waitlist:ip:{ip_fingerprint(client_ip(request))}", 8, 3600):
            return Response({"detail": "Too many requests. Please try again later."}, status=429)
        lead, created = Lead.objects.get_or_create(
            email=email, product=product, source="waitlist",
            defaults={"name": email.split("@")[0], "message": f"Joined the waitlist for {product}."},
        )
        if created:
            run_in_background(notify, lead)
        return Response({"ok": True}, status=201)