from django.contrib import admin

from .models import Event, PageView, WebVital

admin.site.register(PageView)
admin.site.register(Event)
admin.site.register(WebVital)
