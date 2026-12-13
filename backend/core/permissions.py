from rest_framework.permissions import BasePermission


class IsSuperUser(BasePermission):
    """Studio access: only active superusers (created with `manage.py createsuperuser`)."""

    def has_permission(self, request, view):
        u = getattr(request, "user", None)
        return bool(u and u.is_authenticated and u.is_active and u.is_superuser)
