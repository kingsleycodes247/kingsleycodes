from django.conf import settings


class SecurityHeadersMiddleware:
    """Adds a Content-Security-Policy and a few other hardening headers."""

    def __init__(self, get_response):
        self.get_response = get_response
        x = settings.CSP_EXTRA
        self.csp = "; ".join(
            [
                "default-src 'self'",
                "script-src 'self' " + " ".join(x["script"]),
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data: blob: https:",
                "font-src 'self' data:",
                "connect-src 'self' " + " ".join(x["connect"]),
                "frame-src " + (" ".join(x["frame"]) or "'none'"),
                "frame-ancestors 'none'",
                "base-uri 'self'",
                "form-action 'self'",
                "object-src 'none'",
            ]
        )

    def __call__(self, request):
        response = self.get_response(request)
        if not request.path.startswith("/" + settings.ADMIN_URL):
            response.headers.setdefault("Content-Security-Policy", self.csp)
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        if request.path.startswith(("/studio", "/api/studio", "/api/auth")):
            response.headers["X-Robots-Tag"] = "noindex, nofollow"
            response.headers["Cache-Control"] = "no-store"
        return response
