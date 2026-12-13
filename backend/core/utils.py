import threading
from io import BytesIO
from pathlib import Path

from django.core.cache import cache
from django.core.files.base import ContentFile
from django.utils.text import slugify


def split_lines(text):
    return [line.strip(" \t-•") for line in (text or "").splitlines() if line.strip(" \t-•")]


def split_csv(text):
    return [p.strip() for p in (text or "").split(",") if p.strip()]


def unique_slug(model, text, instance=None, max_len=140):
    base = (slugify(text) or "item")[: max_len - 8]
    slug, i = base, 2
    qs = model.objects.all()
    if instance is not None and instance.pk:
        qs = qs.exclude(pk=instance.pk)
    while qs.filter(slug=slug).exists():
        slug = f"{base}-{i}"
        i += 1
    return slug


def optimize_upload(upload, max_width=1800, quality=82):
    """Resize and convert an uploaded raster image to WebP (faster pages, better PageSpeed)."""
    from PIL import Image, ImageOps

    try:
        upload.seek(0)
        img = ImageOps.exif_transpose(Image.open(upload))
        has_alpha = img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info)
        img = img.convert("RGBA" if has_alpha else "RGB")
        if img.width > max_width:
            img = img.resize((max_width, round(img.height * max_width / img.width)), Image.LANCZOS)
        buf = BytesIO()
        img.save(buf, "WEBP", quality=quality, method=6)
    except Exception:  # fall back to the original file if Pillow cannot process it
        upload.seek(0)
        return upload
    stem = Path(getattr(upload, "name", "image")).stem[:60] or "image"
    return ContentFile(buf.getvalue(), name=f"{stem}.webp")


def rate_limit(key, limit, window):
    """Return True while under the limit. Counters live in the shared file cache."""
    k = f"rl:{key}"
    if cache.add(k, 1, window):
        return limit >= 1
    try:
        n = cache.incr(k)
    except ValueError:
        cache.set(k, 1, window)
        n = 1
    return n <= limit


def run_in_background(fn, *args, **kwargs):
    threading.Thread(target=fn, args=args, kwargs=kwargs, daemon=True).start()
