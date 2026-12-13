from django.db.models import Count, Q
from django.http import Http404
from rest_framework import viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from analytics import stats
from blog.models import Category, Post
from blog.rendering import render_markdown
from blog.serializers import CategorySerializer, StudioPostSerializer
from leads.models import Lead

from .models import FAQ, Product, Project, Service, SiteSettings, Testimonial
from .permissions import IsSuperUser
from .serializers import (ProjectDetailSerializer, StudioFAQSerializer, StudioLeadSerializer,
                          StudioProductSerializer, StudioProjectSerializer, StudioServiceSerializer,
                          StudioSettingsSerializer, StudioTestimonialSerializer, OptimizedImageField)
from .services import bootstrap_payload


# ---------- public ----------
class BootstrapView(APIView):
    def get(self, request):
        return Response(bootstrap_payload())


class ProjectDetailView(APIView):
    def get(self, request, slug):
        obj = Project.objects.filter(slug=slug, is_published=True).first()
        if not obj:
            raise Http404
        return Response(ProjectDetailSerializer(obj).data)


class HealthView(APIView):
    def get(self, request):
        return Response({"ok": True})


# ---------- studio (superusers only) ----------
class StudioViewSet(viewsets.ModelViewSet):
    permission_classes = [IsSuperUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]


class ProjectStudioViewSet(StudioViewSet):
    queryset = Project.objects.all()
    serializer_class = StudioProjectSerializer


class ProductStudioViewSet(StudioViewSet):
    queryset = Product.objects.all()
    serializer_class = StudioProductSerializer


class ServiceStudioViewSet(StudioViewSet):
    queryset = Service.objects.all()
    serializer_class = StudioServiceSerializer


class TestimonialStudioViewSet(StudioViewSet):
    queryset = Testimonial.objects.all()
    serializer_class = StudioTestimonialSerializer


class FAQStudioViewSet(StudioViewSet):
    queryset = FAQ.objects.all()
    serializer_class = StudioFAQSerializer


class CategoryStudioViewSet(StudioViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class PostStudioViewSet(StudioViewSet):
    queryset = Post.objects.select_related("category")
    serializer_class = StudioPostSerializer


class LeadStudioViewSet(StudioViewSet):
    queryset = Lead.objects.all()
    serializer_class = StudioLeadSerializer
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action != "list":
            return qs
        status = self.request.query_params.get("status")
        return qs.filter(status=status)[:500] if status else qs[:500]


class SettingsStudioView(APIView):
    permission_classes = [IsSuperUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        return Response(StudioSettingsSerializer(SiteSettings.load()).data)

    def patch(self, request):
        ser = StudioSettingsSerializer(SiteSettings.load(), data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)


class UploadView(APIView):
    """Image upload used by the Markdown editor."""

    permission_classes = [IsSuperUser]
    parser_classes = [MultiPartParser]

    def post(self, request):
        from django.core.files.storage import default_storage

        file = request.FILES.get("file")
        if not file:
            return Response({"detail": "No file."}, status=400)
        field = OptimizedImageField()
        processed = field.run_validation(file)
        name = default_storage.save(f"uploads/{processed.name}", processed)
        return Response({"url": default_storage.url(name)}, status=201)


class PreviewView(APIView):
    permission_classes = [IsSuperUser]

    def post(self, request):
        return Response({"html": render_markdown(str(request.data.get("markdown", "")))})


class SummaryView(APIView):
    """Sidebar badges."""

    permission_classes = [IsSuperUser]

    def get(self, request):
        return Response({
            "new_leads": Lead.objects.filter(status="new").count(),
            "draft_posts": Post.objects.exclude(status="published").count(),
            "online": stats.realtime()["online"],
        })


class AnalyticsOverviewView(APIView):
    permission_classes = [IsSuperUser]

    def get(self, request):
        try:
            days = int(request.query_params.get("days", 30))
        except ValueError:
            days = 30
        return Response(stats.overview(days))


class AnalyticsRealtimeView(APIView):
    permission_classes = [IsSuperUser]

    def get(self, request):
        return Response(stats.realtime())
