from django.contrib import admin

from .models import FAQ, Product, Project, Service, SiteSettings, Testimonial


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "status", "featured", "order", "is_published")
    list_editable = ("order", "featured", "is_published")
    prepopulated_fields = {"slug": ("title",)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "status", "order", "is_published")
    prepopulated_fields = {"slug": ("name",)}


admin.site.register(Service)
admin.site.register(Testimonial)
admin.site.register(FAQ)
