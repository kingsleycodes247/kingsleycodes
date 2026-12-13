import time

from django.contrib.auth import authenticate, get_user, login, logout
from django.core.cache import cache
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from analytics.utils import client_ip
from core.permissions import IsSuperUser

MAX_FAILURES, LOCK_SECONDS = 6, 15 * 60


def _failures(key):
    return cache.get(f"loginfail:{key}", 0)


def _fail(key):
    k = f"loginfail:{key}"
    cache.set(k, cache.get(k, 0) + 1, LOCK_SECONDS)


class MeView(APIView):
    """Tells the Studio whether a superuser session exists, and sets the CSRF cookie."""

    authentication_classes = []
    permission_classes = [AllowAny]

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        u = get_user(request._request)  # read the session directly; DRF overwrites request.user when auth is disabled
        ok = bool(u.is_authenticated and u.is_active and u.is_superuser)
        return Response({"authenticated": ok, "username": u.get_username() if ok else None})


@method_decorator(csrf_protect, name="dispatch")
class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        username = str(request.data.get("username", "")).strip()[:150]
        password = str(request.data.get("password", ""))[:256]
        ip_key, user_key = f"ip:{client_ip(request)}", f"user:{username.lower()}"
        if _failures(ip_key) >= MAX_FAILURES or _failures(user_key) >= MAX_FAILURES:
            return Response({"detail": "Too many attempts. Try again in 15 minutes."}, status=429)
        user = authenticate(request._request, username=username, password=password)
        if user is None or not user.is_active or not user.is_superuser:
            _fail(ip_key)
            _fail(user_key)
            time.sleep(0.5)  # slows down brute force without hurting real use
            return Response({"detail": "Access denied. Check your credentials."}, status=400)
        cache.delete_many([f"loginfail:{ip_key}", f"loginfail:{user_key}"])
        login(request._request, user)
        return Response({"authenticated": True, "username": user.get_username(), "csrf": get_token(request._request)})


class LogoutView(APIView):
    permission_classes = [IsSuperUser]

    def post(self, request):
        logout(request._request)
        return Response({"authenticated": False})