from django.db import models
from django.utils import timezone


class PageView(models.Model):
    visitor = models.CharField(max_length=24, db_index=True)  # daily-rotating anonymous hash
    path = models.CharField(max_length=300, db_index=True)
    referrer_host = models.CharField(max_length=120, blank=True)
    source = models.CharField(max_length=60, blank=True, db_index=True)
    utm_campaign = models.CharField(max_length=80, blank=True)
    device = models.CharField(max_length=12, blank=True)
    browser = models.CharField(max_length=24, blank=True)
    os = models.CharField(max_length=24, blank=True)
    country = models.CharField(max_length=2, blank=True)
    region = models.CharField(max_length=24, blank=True)
    tz = models.CharField(max_length=64, blank=True)
    screen_w = models.PositiveSmallIntegerField(default=0)
    engaged_ms = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    last_seen = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        ordering = ["-created_at"]


class Event(models.Model):
    visitor = models.CharField(max_length=24, db_index=True)
    name = models.CharField(max_length=40, db_index=True)
    label = models.CharField(max_length=120, blank=True)
    path = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        ordering = ["-created_at"]


class WebVital(models.Model):
    name = models.CharField(max_length=8, db_index=True)
    value = models.FloatField()
    rating = models.CharField(max_length=20, blank=True)
    path = models.CharField(max_length=300, blank=True)
    device = models.CharField(max_length=12, blank=True)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        ordering = ["-created_at"]
