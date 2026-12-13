from django.db import models

from .utils import split_csv, split_lines, unique_slug

ICON_CHOICES = [
    ("wallet", "Wallet"), ("mobile", "Mobile"), ("layers", "Layers"), ("box", "Box"),
    ("globe", "Globe"), ("spark", "Spark"), ("server", "Server"), ("shield", "Shield"),
    ("code", "Code"), ("chart", "Chart"),
]


class SiteSettings(models.Model):
    """Single row holding every editable piece of site-wide content."""

    # Brand
    site_name = models.CharField(max_length=60, default="Kingsley Codes")
    owner_name = models.CharField(max_length=80, default="Kingsley Ofoma")
    job_title = models.CharField(max_length=120, default="Lead Software Engineer")

    # Hero
    hero_headline = models.CharField(
        max_length=160, default="I build {rotating} that scale.",
        help_text="Use {rotating} where the animated words should appear.",
    )
    hero_words = models.TextField(default="fintech platforms\nAndroid apps\nSaaS products\nPOS systems\nAI workflows",
                                  help_text="One phrase per line.")
    hero_subheadline = models.TextField(blank=True)
    primary_cta_label = models.CharField(max_length=40, default="Start a project")
    secondary_cta_label = models.CharField(max_length=40, default="See my work")

    # Availability
    available_for_hire = models.BooleanField(default=True)
    availability_text = models.CharField(max_length=100, default="Available for remote roles and contracts")
    response_time = models.CharField(max_length=80, default="Replies within 24 hours")

    # About
    about_headline = models.CharField(max_length=140, default="Engineer first, teammate always.")
    about_body = models.TextField(blank=True, help_text="Separate paragraphs with a blank line. {years} is replaced.")
    years_experience = models.CharField(max_length=10, default="6+")
    languages = models.TextField(blank=True, help_text="One per line, for example: English: Native")

    # Images
    profile_photo = models.ImageField(upload_to="site/", blank=True, null=True)
    about_photo = models.ImageField(upload_to="site/", blank=True, null=True)
    og_image = models.ImageField(upload_to="site/", blank=True, null=True,
                                 help_text="1200x630 social sharing image (optional; a default is bundled).")

    # Contact / social
    contact_email = models.EmailField(default="kingsleycodes247@gmail.com")
    whatsapp_number = models.CharField(max_length=30, blank=True, help_text="International format, digits only.")
    calendly_url = models.URLField(blank=True)
    linkedin_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)
    resume_file = models.FileField(upload_to="site/", blank=True, null=True)

    # SEO
    seo_title = models.CharField(max_length=70, blank=True)
    seo_description = models.CharField(max_length=170, blank=True)
    footer_tagline = models.CharField(max_length=200, blank=True)

    # Toggles
    show_products_nav = models.BooleanField(default=True)
    show_blog_nav = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Site settings"
        verbose_name_plural = "Site settings"

    def __str__(self):
        return "Site settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):  # the single row must always exist
        pass

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    @property
    def words_list(self):
        return split_lines(self.hero_words)

    @property
    def languages_list(self):
        return split_lines(self.languages)

    @property
    def about_paragraphs(self):
        text = (self.about_body or "").replace("{years}", self.years_experience)
        return [p.strip() for p in text.split("\n\n") if p.strip()]


class Service(models.Model):
    title = models.CharField(max_length=80)
    icon = models.CharField(max_length=20, choices=ICON_CHOICES, default="code")
    description = models.TextField()
    bullets = models.TextField(blank=True, help_text="One per line.")
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.title

    @property
    def bullets_list(self):
        return split_lines(self.bullets)


class Project(models.Model):
    CATEGORIES = [("website", "Website"), ("webapp", "Web app and SaaS"), ("mobile", "Mobile"),
                  ("fintech", "Fintech and blockchain")]
    STATUSES = [("live", "Live"), ("private", "Private system"), ("in_progress", "In development"),
                ("case_study", "Case study")]

    title = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    tagline = models.CharField(max_length=200, blank=True)
    summary = models.TextField(blank=True, help_text="Short text shown on cards.")
    category = models.CharField(max_length=20, choices=CATEGORIES, default="website")
    status = models.CharField(max_length=20, choices=STATUSES, default="live")
    role = models.CharField(max_length=120, blank=True)
    client = models.CharField(max_length=120, blank=True)
    year = models.CharField(max_length=12, blank=True)
    tech_stack = models.CharField(max_length=300, blank=True, help_text="Comma separated.")
    live_url = models.URLField(blank=True)
    repo_url = models.URLField(blank=True)
    cover_image = models.ImageField(upload_to="projects/", blank=True, null=True)
    challenge = models.TextField(blank=True)
    solution = models.TextField(blank=True)
    results = models.TextField(blank=True, help_text="One outcome per line.")
    featured = models.BooleanField(default=False)
    order = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "-id"]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(Project, self.title, self)
        super().save(*args, **kwargs)

    @property
    def tech_list(self):
        return split_csv(self.tech_stack)

    @property
    def results_list(self):
        return split_lines(self.results)


class Product(models.Model):
    STATUSES = [("live", "Live"), ("beta", "Beta"), ("coming_soon", "Coming soon")]

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    tagline = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUSES, default="coming_soon")
    url = models.URLField(blank=True)
    features = models.TextField(blank=True, help_text="One per line.")
    cover_image = models.ImageField(upload_to="products/", blank=True, null=True)
    waitlist_enabled = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = unique_slug(Product, self.name, self, 120)
        super().save(*args, **kwargs)

    @property
    def features_list(self):
        return split_lines(self.features)


class Testimonial(models.Model):
    name = models.CharField(max_length=100)
    role = models.CharField(max_length=120, blank=True)
    company = models.CharField(max_length=120, blank=True)
    quote = models.TextField()
    avatar = models.ImageField(upload_to="testimonials/", blank=True, null=True)
    order = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self):
        return self.name


class FAQ(models.Model):
    question = models.CharField(max_length=200)
    answer = models.TextField()
    order = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "FAQ"

    def __str__(self):
        return self.question
