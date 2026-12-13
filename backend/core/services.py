from django.core.cache import cache
from rest_framework.utils.encoders import JSONEncoder
import json

from .models import FAQ, Product, Project, Service, SiteSettings, Testimonial
from .serializers import (FAQSerializer, ProductSerializer, ProjectCardSerializer, PublicSettingsSerializer,
                          ServiceSerializer, TestimonialSerializer)


def bootstrap_payload():
    """Everything the home page needs in one cached payload (also inlined into the HTML)."""
    data = cache.get("bootstrap")
    if data is not None:
        return data
    from blog.models import Post
    from blog.serializers import PostCardSerializer

    posts = Post.objects.published()
    data = {
        "settings": PublicSettingsSerializer(SiteSettings.load()).data,
        "services": ServiceSerializer(Service.objects.filter(is_active=True), many=True).data,
        "projects": ProjectCardSerializer(Project.objects.filter(is_published=True), many=True).data,
        "products": ProductSerializer(Product.objects.filter(is_published=True), many=True).data,
        "testimonials": TestimonialSerializer(Testimonial.objects.filter(is_published=True), many=True).data,
        "faqs": FAQSerializer(FAQ.objects.filter(is_published=True), many=True).data,
        "latest_posts": PostCardSerializer(posts.select_related("category")[:3], many=True).data,
        "stats": {"projects": Project.objects.filter(is_published=True).count(), "posts": posts.count()},
    }
    data = json.loads(json.dumps(data, cls=JSONEncoder))  # plain dicts, ISO dates
    cache.set("bootstrap", data, 300)
    return data
