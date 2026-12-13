from rest_framework import serializers

from core.serializers import BaseModelSerializer

from .models import Category, Post


class CategorySerializer(BaseModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug"]


class PostCardSerializer(BaseModelSerializer):
    category = CategorySerializer(read_only=True)
    tags = serializers.ListField(source="tag_list", child=serializers.CharField(), read_only=True)

    class Meta:
        model = Post
        fields = ["id", "slug", "title", "excerpt", "cover_image", "category", "tags", "published_at", "reading_time"]


class PostDetailSerializer(PostCardSerializer):
    class Meta(PostCardSerializer.Meta):
        fields = PostCardSerializer.Meta.fields + ["content_html", "meta_title", "meta_description", "updated_at"]


class StudioPostSerializer(BaseModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True, default="")
    is_live = serializers.BooleanField(read_only=True)

    class Meta:
        model = Post
        fields = ["id", "title", "slug", "excerpt", "content_md", "content_html", "cover_image", "category",
                  "category_name", "tags", "status", "published_at", "meta_title", "meta_description",
                  "reading_time", "is_live", "created_at", "updated_at"]
        read_only_fields = ["content_html", "reading_time", "created_at", "updated_at"]
