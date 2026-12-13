from django.db import models as dj_models
from rest_framework import serializers

from leads.models import Lead

from .models import FAQ, Product, Project, Service, SiteSettings, Testimonial
from .utils import optimize_upload


class OptimizedImageField(serializers.ImageField):
    """Validates raster uploads, converts them to WebP, and returns relative /media URLs."""

    def __init__(self, **kwargs):
        kwargs.setdefault("required", False)
        kwargs.setdefault("allow_null", True)
        super().__init__(**kwargs)

    def to_internal_value(self, data):
        return optimize_upload(super().to_internal_value(data))

    def to_representation(self, value):
        if not value:
            return None
        try:
            return value.url
        except ValueError:
            return None


class BaseModelSerializer(serializers.ModelSerializer):
    serializer_field_mapping = {**serializers.ModelSerializer.serializer_field_mapping,
                                dj_models.ImageField: OptimizedImageField}


def _file_url(f):
    try:
        return f.url if f else None
    except ValueError:
        return None


# ---------- public ----------
class PublicSettingsSerializer(BaseModelSerializer):
    hero_words = serializers.ListField(source="words_list", child=serializers.CharField(), read_only=True)
    about_paragraphs = serializers.ListField(child=serializers.CharField(), read_only=True)
    languages = serializers.ListField(source="languages_list", child=serializers.CharField(), read_only=True)
    resume_url = serializers.SerializerMethodField()

    class Meta:
        model = SiteSettings
        exclude = ["id", "resume_file", "about_body"]

    def get_resume_url(self, obj):
        return _file_url(obj.resume_file)


class ServiceSerializer(BaseModelSerializer):
    bullets = serializers.ListField(source="bullets_list", child=serializers.CharField(), read_only=True)

    class Meta:
        model = Service
        fields = ["id", "title", "icon", "description", "bullets"]


class ProjectCardSerializer(BaseModelSerializer):
    tech = serializers.ListField(source="tech_list", child=serializers.CharField(), read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    category_label = serializers.CharField(source="get_category_display", read_only=True)

    class Meta:
        model = Project
        fields = ["id", "slug", "title", "tagline", "summary", "category", "category_label", "status",
                  "status_label", "year", "tech", "cover_image", "live_url", "featured"]


class ProjectDetailSerializer(ProjectCardSerializer):
    results = serializers.ListField(source="results_list", child=serializers.CharField(), read_only=True)

    class Meta(ProjectCardSerializer.Meta):
        fields = ProjectCardSerializer.Meta.fields + ["role", "client", "repo_url", "challenge", "solution",
                                                      "results", "updated_at"]


class ProductSerializer(BaseModelSerializer):
    features = serializers.ListField(source="features_list", child=serializers.CharField(), read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Product
        fields = ["id", "slug", "name", "tagline", "description", "status", "status_label", "url", "features",
                  "cover_image", "waitlist_enabled"]


class TestimonialSerializer(BaseModelSerializer):
    class Meta:
        model = Testimonial
        fields = ["id", "name", "role", "company", "quote", "avatar"]


class FAQSerializer(BaseModelSerializer):
    class Meta:
        model = FAQ
        fields = ["id", "question", "answer"]


# ---------- studio (raw, editable) ----------
class StudioSettingsSerializer(BaseModelSerializer):
    resume_file = serializers.FileField(required=False, allow_null=True)

    class Meta:
        model = SiteSettings
        exclude = ["id"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["resume_file"] = _file_url(instance.resume_file)
        return data


class StudioProjectSerializer(BaseModelSerializer):
    class Meta:
        model = Project
        fields = "__all__"
        read_only_fields = ["created_at", "updated_at"]


class StudioProductSerializer(BaseModelSerializer):
    class Meta:
        model = Product
        fields = "__all__"


class StudioServiceSerializer(BaseModelSerializer):
    class Meta:
        model = Service
        fields = "__all__"


class StudioTestimonialSerializer(BaseModelSerializer):
    class Meta:
        model = Testimonial
        fields = "__all__"


class StudioFAQSerializer(BaseModelSerializer):
    class Meta:
        model = FAQ
        fields = "__all__"


class StudioLeadSerializer(BaseModelSerializer):
    project_type_label = serializers.CharField(source="get_project_type_display", read_only=True)
    budget_label = serializers.CharField(source="get_budget_display", read_only=True)
    region_label = serializers.CharField(source="get_region_display", read_only=True)

    class Meta:
        model = Lead
        fields = "__all__"
        read_only_fields = ["name", "email", "company", "project_type", "budget", "region", "message",
                            "source", "product", "created_at"]
