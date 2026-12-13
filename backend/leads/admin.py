from django.contrib import admin

from .models import Lead


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "project_type", "region", "status", "created_at")
    list_filter = ("status", "source", "region")
    search_fields = ("name", "email", "message")
