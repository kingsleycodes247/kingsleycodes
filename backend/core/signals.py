from django.core.cache import cache
from django.db.models.signals import post_delete, post_save


def bust(**kwargs):
    cache.delete("bootstrap")


# Model signals accept "app_label.ModelName" strings, so this works while apps are loading.
for label in ("core.SiteSettings", "core.Service", "core.Project", "core.Product",
              "core.Testimonial", "core.FAQ", "blog.Post", "blog.Category"):
    post_save.connect(bust, sender=label, weak=False, dispatch_uid=f"bust-save-{label}")
    post_delete.connect(bust, sender=label, weak=False, dispatch_uid=f"bust-del-{label}")
