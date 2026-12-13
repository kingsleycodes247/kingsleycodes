from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path

from core import spa

urlpatterns = [
    path(settings.ADMIN_URL, admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/blog/", include("blog.urls")),
    path("api/analytics/", include("analytics.urls")),
    path("api/", include("leads.urls")),
    path("api/", include("core.urls")),
    path("sitemap.xml", spa.sitemap, name="sitemap"),
    path("robots.txt", spa.robots, name="robots"),
    path("blog/rss.xml", spa.rss, name="rss"),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# React app: every other path is rendered by the SPA view (with per-page SEO tags injected).
urlpatterns += [re_path(r"^(?P<path>.*)$", spa.spa_view, name="spa")]
