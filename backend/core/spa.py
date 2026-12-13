"""Serves the built React app with per-page SEO tags, JSON-LD, inlined boot data, sitemap, robots and RSS."""
import json
import re
from xml.sax.saxutils import escape as xml_escape

from django.conf import settings
from django.http import Http404, HttpResponse, JsonResponse
from django.utils import timezone
from django.utils.html import escape

from blog.models import Post
from blog.views import post_detail_payload

from .models import FAQ, Product, Project, SiteSettings
from .serializers import ProductSerializer, ProjectDetailSerializer
from .services import bootstrap_payload

_index = {"mtime": None, "html": ""}
SEO_BLOCK = re.compile(r"<!--SEO-START-->.*?<!--SEO-END-->", re.S)
STATIC_PAGES = {"": "home", "projects": "projects", "products": "products", "blog": "blog",
                "about": "about", "contact": "contact", "privacy": "privacy"}


def _load_index():
    path = settings.FRONTEND_DIST / "index.html"
    try:
        mtime = path.stat().st_mtime
    except FileNotFoundError:
        return None
    if mtime != _index["mtime"]:
        _index.update(mtime=mtime, html=path.read_text(encoding="utf-8"))
    return _index["html"]


def _abs(url):
    return url if url.startswith("http") else settings.SITE_URL + url


def _script_json(obj):
    return json.dumps(obj, ensure_ascii=False).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def _person(s):
    return {
        "@type": "Person", "@id": settings.SITE_URL + "/#person", "name": s.owner_name, "jobTitle": s.job_title,
        "url": settings.SITE_URL + "/", "email": s.contact_email,
        "image": _abs(s.profile_photo.url) if s.profile_photo else settings.SITE_URL + "/og-image.png",
        "sameAs": [u for u in (s.linkedin_url, s.github_url) if u],
        "knowsLanguage": [line.split(":")[0].strip() for line in s.languages_list],
        "knowsAbout": ["Fintech", "Android development", "Kotlin", "Java", "Django", "React", "PostgreSQL",
                       "Spring Boot", "POS systems", "SaaS", "Solana", "AI agents"],
    }


def _crumbs(items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": _abs(u)} for i, (n, u) in enumerate(items)]}


def _page_context(clean):
    """Return dict(title, description, og_image, og_type, noindex, jsonld, detail, noscript, status)."""
    s = SiteSettings.load()
    site = s.site_name
    default_desc = s.seo_description or f"{site}: {s.job_title} building fintech, Android, Django and SaaS products."
    ctx = {
        "title": s.seo_title or f"{site} | {s.job_title}", "description": default_desc,
        "og_image": _abs(s.og_image.url) if s.og_image else settings.SITE_URL + "/og-image.png",
        "og_type": "website", "noindex": False, "jsonld": [], "detail": None, "status": 200,
        "noscript": f"<h1>{escape(site)}: {escape(s.job_title)}</h1><p>{escape(default_desc)}</p>",
    }
    parts = clean.split("/") if clean else []
    page = STATIC_PAGES.get(clean)

    if clean == "studio" or clean.startswith("studio/"):
        ctx.update(title=f"Studio | {site}", description="Private dashboard.", noindex=True)
        return ctx

    if page == "home":
        faqs = list(FAQ.objects.filter(is_published=True))
        graph = [
            _person(s),
            {"@type": "WebSite", "@id": settings.SITE_URL + "/#website", "url": settings.SITE_URL + "/", "name": site,
             "publisher": {"@id": settings.SITE_URL + "/#person"}, "inLanguage": "en"},
            {"@type": "ProfessionalService", "name": f"{site}: software engineering services",
             "url": settings.SITE_URL + "/", "founder": {"@id": settings.SITE_URL + "/#person"},
             "areaServed": ["United States", "United Kingdom", "European Union", "Asia", "Africa"],
             "serviceType": ["Fintech development", "Android app development", "Web and SaaS development",
                             "POS and inventory systems", "AI agent development"]},
        ]
        if faqs:
            graph.append({"@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": f.question, "acceptedAnswer": {"@type": "Answer", "text": f.answer}}
                for f in faqs]})
        ctx["jsonld"] = [{"@context": "https://schema.org", "@graph": graph}]
    elif page == "projects":
        ctx.update(title=f"Projects and case studies | {site}",
                   description="Fintech wallets, POS systems, inventory platforms and business websites built by Kingsley Ofoma.")
    elif page == "products":
        ctx.update(title=f"Products | {site}", description="SaaS products and apps built by Kingsley Codes, including an inventory management platform in English and French.")
    elif page == "blog":
        ctx.update(title=f"Blog: fintech, Android and web engineering | {site}",
                   description="Practical articles on fintech, Android, Django, SaaS and shipping software for remote teams.")
    elif page == "about":
        ctx.update(title=f"About {s.owner_name} | {site}", description=default_desc, og_type="profile")
    elif page == "contact":
        ctx.update(title=f"Hire {s.owner_name}: start a project | {site}",
                   description="Tell me about your fintech, mobile, web or SaaS project. Replies within 24 hours, working across US, UK, EU, Asia and Africa time zones.")
    elif page == "privacy":
        ctx.update(title=f"Privacy policy | {site}", description="How this website handles analytics and your data.")
    elif parts[0] == "projects" and len(parts) == 2:
        obj = Project.objects.filter(slug=parts[1], is_published=True).first()
        if not obj:
            return {**ctx, "status": 404, "noindex": True, "title": f"Not found | {site}"}
        data = ProjectDetailSerializer(obj).data
        ctx.update(title=f"{obj.title}: {obj.tagline or 'case study'} | {site}",
                   description=(obj.summary or obj.tagline or default_desc)[:160],
                   detail={"type": "project", "slug": obj.slug, "data": json.loads(json.dumps(data, default=str))})
        if obj.cover_image:
            ctx["og_image"] = _abs(obj.cover_image.url)
        ctx["jsonld"] = [{"@context": "https://schema.org", "@type": "CreativeWork", "name": obj.title,
                          "description": obj.summary or obj.tagline, "url": _abs(f"/projects/{obj.slug}"),
                          "creator": {"@id": settings.SITE_URL + "/#person"}, "image": ctx["og_image"]},
                         {"@context": "https://schema.org", **_crumbs([("Home", "/"), ("Projects", "/projects"), (obj.title, f"/projects/{obj.slug}")])}]
        ctx["noscript"] = f"<h1>{escape(obj.title)}</h1><p>{escape(obj.summary or obj.tagline)}</p>"
    elif parts[0] == "blog" and len(parts) == 2:
        post = Post.objects.published().select_related("category").filter(slug=parts[1]).first()
        if not post:
            return {**ctx, "status": 404, "noindex": True, "title": f"Not found | {site}"}
        payload = json.loads(json.dumps(post_detail_payload(post), default=str))
        desc = post.meta_description or post.excerpt or default_desc
        ctx.update(title=(post.meta_title or f"{post.title} | {site}"), description=desc[:160], og_type="article",
                   detail={"type": "post", "slug": post.slug, "data": payload})
        if post.cover_image:
            ctx["og_image"] = _abs(post.cover_image.url)
        ctx["jsonld"] = [{"@context": "https://schema.org", "@type": "BlogPosting", "headline": post.title,
                          "description": desc, "image": ctx["og_image"], "datePublished": post.published_at.isoformat(),
                          "dateModified": post.updated_at.isoformat(), "mainEntityOfPage": _abs(f"/blog/{post.slug}"),
                          "author": {"@id": settings.SITE_URL + "/#person"}, "publisher": {"@id": settings.SITE_URL + "/#person"}},
                         {"@context": "https://schema.org", **_crumbs([("Home", "/"), ("Blog", "/blog"), (post.title, f"/blog/{post.slug}")])}]
        ctx["noscript"] = f"<article><h1>{escape(post.title)}</h1>{post.content_html}</article>"
    else:
        ctx.update(status=404, noindex=True, title=f"Page not found | {site}")
    return ctx


def _meta_html(ctx, canonical):
    e = escape
    robots = "noindex, nofollow" if ctx["noindex"] else "index, follow, max-image-preview:large, max-snippet:-1"
    site = SiteSettings.load().site_name
    tags = [
        f"<title>{e(ctx['title'])}</title>",
        f'<meta name="description" content="{e(ctx["description"])}">',
        f'<link rel="canonical" href="{e(canonical)}">',
        f'<meta name="robots" content="{robots}">',
        f'<meta property="og:type" content="{ctx["og_type"]}">',
        f'<meta property="og:site_name" content="{e(site)}">',
        f'<meta property="og:title" content="{e(ctx["title"])}">',
        f'<meta property="og:description" content="{e(ctx["description"])}">',
        f'<meta property="og:url" content="{e(canonical)}">',
        f'<meta property="og:image" content="{e(ctx["og_image"])}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{e(ctx["title"])}">',
        f'<meta name="twitter:description" content="{e(ctx["description"])}">',
        f'<meta name="twitter:image" content="{e(ctx["og_image"])}">',
        f'<link rel="alternate" type="application/rss+xml" title="{e(site)} blog" href="/blog/rss.xml">',
    ]
    tags += [f'<script type="application/ld+json">{_script_json(o)}</script>' for o in ctx["jsonld"]]
    return "\n".join(tags)


def spa_view(request, path=""):
    clean = path.strip("/")
    # Unknown API or file-like URLs must 404 instead of returning the app shell.
    if clean.startswith(("api/", "media/", "static/", "assets/")) or re.search(r"\.[a-zA-Z0-9]{2,5}$", clean):
        if clean.startswith("api/"):
            return JsonResponse({"detail": "Not found."}, status=404)
        raise Http404
    html = _load_index()
    if html is None:
        return HttpResponse("The React frontend is not built yet. Run `npm install && npm run build` in /frontend.",
                            status=503, content_type="text/plain")
    ctx = _page_context(clean)
    canonical = settings.SITE_URL + ("/" + clean if clean else "/")
    meta = _meta_html(ctx, canonical)
    if SEO_BLOCK.search(html):
        html = SEO_BLOCK.sub(lambda m: meta, html)
    else:  # markers missing: drop the default title/description and insert ours
        html = re.sub(r"<title>.*?</title>|<meta name=\"description\"[^>]*>", "", html, flags=re.S)
        html = html.replace("</head>", meta + "</head>", 1)
    boot = {"bootstrap": bootstrap_payload(), "detail": ctx["detail"]}
    html = html.replace("<!--BOOT-->", f'<script id="__BOOT__" type="application/json">{_script_json(boot)}</script>', 1)
    html = html.replace("<!--NOSCRIPT-->", ctx["noscript"] + "<nav><a href='/projects'>Projects</a> <a href='/products'>Products</a> <a href='/blog'>Blog</a> <a href='/about'>About</a> <a href='/contact'>Contact</a></nav>", 1)
    resp = HttpResponse(html, content_type="text/html; charset=utf-8", status=ctx["status"])
    resp["Cache-Control"] = "no-cache"
    if ctx["noindex"]:
        resp["X-Robots-Tag"] = "noindex, nofollow"
    return resp


def robots(request):
    body = (
        "User-agent: *\nAllow: /\nDisallow: /studio\nDisallow: /api/\n"
        f"Disallow: /{settings.ADMIN_URL}\n\nSitemap: {settings.SITE_URL}/sitemap.xml\n"
    )
    return HttpResponse(body, content_type="text/plain")


def sitemap(request):
    urls = [("/", 1.0, None), ("/projects", 0.9, None), ("/products", 0.7, None), ("/blog", 0.8, None),
            ("/about", 0.7, None), ("/contact", 0.8, None)]
    for p in Project.objects.filter(is_published=True):
        urls.append((f"/projects/{p.slug}", 0.7, p.updated_at))
    for post in Post.objects.published():
        urls.append((f"/blog/{post.slug}", 0.8, post.updated_at))
    rows = "".join(
        f"<url><loc>{xml_escape(settings.SITE_URL + u)}</loc>"
        + (f"<lastmod>{m.date().isoformat()}</lastmod>" if m else "")
        + f"<priority>{pr}</priority></url>" for u, pr, m in urls)
    return HttpResponse(
        f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{rows}</urlset>',
        content_type="application/xml")


def rss(request):
    s = SiteSettings.load()
    items = "".join(
        f"<item><title>{xml_escape(p.title)}</title><link>{settings.SITE_URL}/blog/{p.slug}</link>"
        f"<guid>{settings.SITE_URL}/blog/{p.slug}</guid><pubDate>{p.published_at.strftime('%a, %d %b %Y %H:%M:%S +0000')}</pubDate>"
        f"<description>{xml_escape(p.excerpt)}</description></item>" for p in Post.objects.published()[:30])
    return HttpResponse(
        f'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>{xml_escape(s.site_name)} blog</title>'
        f"<link>{settings.SITE_URL}/blog</link><description>{xml_escape(s.seo_description)}</description>{items}</channel></rss>",
        content_type="application/rss+xml")
