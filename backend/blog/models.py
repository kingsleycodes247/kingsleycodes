import re

from django.db import models
from django.utils import timezone

from core.utils import split_csv, unique_slug

from .rendering import render_markdown


class Category(models.Model):
    name = models.CharField(max_length=60)
    slug = models.SlugField(max_length=80, unique=True, blank=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(Category, self.name, self, 80)
        super().save(*args, **kwargs)


class PostQuerySet(models.QuerySet):
    def published(self):
        return self.filter(status="published", published_at__lte=timezone.now())


class Post(models.Model):
    STATUSES = [("draft", "Draft"), ("published", "Published")]

    title = models.CharField(max_length=160)
    slug = models.SlugField(max_length=170, unique=True, blank=True)
    excerpt = models.TextField(blank=True, max_length=400)
    content_md = models.TextField(blank=True)
    content_html = models.TextField(blank=True, editable=False)
    cover_image = models.ImageField(upload_to="blog/", blank=True, null=True)
    category = models.ForeignKey(Category, null=True, blank=True, on_delete=models.SET_NULL, related_name="posts")
    tags = models.CharField(max_length=200, blank=True, help_text="Comma separated.")
    status = models.CharField(max_length=12, choices=STATUSES, default="draft")
    published_at = models.DateTimeField(null=True, blank=True, help_text="A future date schedules the post.")
    meta_title = models.CharField(max_length=70, blank=True)
    meta_description = models.CharField(max_length=170, blank=True)
    reading_time = models.PositiveSmallIntegerField(default=1, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = PostQuerySet.as_manager()

    class Meta:
        ordering = ["-published_at", "-created_at"]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(Post, self.title, self, 170)
        self.content_html = render_markdown(self.content_md)
        words = len(re.findall(r"\w+", self.content_md or ""))
        self.reading_time = max(1, round(words / 210))
        if self.status == "published" and not self.published_at:
            self.published_at = timezone.now()
        super().save(*args, **kwargs)

    @property
    def tag_list(self):
        return split_csv(self.tags)

    @property
    def is_live(self):
        return self.status == "published" and self.published_at and self.published_at <= timezone.now()
