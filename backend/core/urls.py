from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("projects", views.ProjectStudioViewSet, basename="studio-project")
router.register("products", views.ProductStudioViewSet, basename="studio-product")
router.register("services", views.ServiceStudioViewSet, basename="studio-service")
router.register("testimonials", views.TestimonialStudioViewSet, basename="studio-testimonial")
router.register("faqs", views.FAQStudioViewSet, basename="studio-faq")
router.register("categories", views.CategoryStudioViewSet, basename="studio-category")
router.register("posts", views.PostStudioViewSet, basename="studio-post")
router.register("leads", views.LeadStudioViewSet, basename="studio-lead")

urlpatterns = [
    path("bootstrap/", views.BootstrapView.as_view()),
    path("health/", views.HealthView.as_view()),
    path("projects/<slug:slug>/", views.ProjectDetailView.as_view()),
    path("studio/settings/", views.SettingsStudioView.as_view()),
    path("studio/uploads/", views.UploadView.as_view()),
    path("studio/preview/", views.PreviewView.as_view()),
    path("studio/summary/", views.SummaryView.as_view()),
    path("studio/analytics/overview/", views.AnalyticsOverviewView.as_view()),
    path("studio/analytics/realtime/", views.AnalyticsRealtimeView.as_view()),
    path("studio/", include(router.urls)),
]
