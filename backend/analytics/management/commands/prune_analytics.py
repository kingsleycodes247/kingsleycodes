from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from analytics.models import Event, PageView, WebVital


class Command(BaseCommand):
    help = "Delete analytics rows older than N days (default 400)."

    def add_arguments(self, parser):
        parser.add_argument("--days", type=int, default=400)

    def handle(self, *args, **opts):
        cutoff = timezone.now() - timedelta(days=opts["days"])
        for model in (PageView, Event, WebVital):
            n, _ = model.objects.filter(created_at__lt=cutoff).delete()
            self.stdout.write(f"{model.__name__}: removed {n}")
