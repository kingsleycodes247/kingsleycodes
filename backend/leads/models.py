from django.db import models

PROJECT_TYPES = [
    ("fintech", "Fintech or payments"), ("mobile", "Android or mobile app"), ("web", "Website or web app"),
    ("saas", "SaaS product"), ("pos", "POS or inventory system"), ("ai", "AI agents or automation"),
    ("hire", "Hire me full-time or on contract"), ("other", "Something else"),
]
BUDGETS = [
    ("lt2k", "Under $2k"), ("2k-5k", "$2k to $5k"), ("5k-15k", "$5k to $15k"),
    ("15k-50k", "$15k to $50k"), ("50k+", "$50k and above"), ("unsure", "Not sure yet"),
]
REGIONS = [
    ("us", "United States or Canada"), ("eu", "Europe or UK"), ("asia", "Asia or Middle East"),
    ("africa", "Africa"), ("other", "Elsewhere"),
]


class Lead(models.Model):
    STATUSES = [("new", "New"), ("read", "Read"), ("replied", "Replied"), ("archived", "Archived")]
    SOURCES = [("contact", "Contact form"), ("waitlist", "Product waitlist")]

    name = models.CharField(max_length=120)
    email = models.EmailField()
    company = models.CharField(max_length=160, blank=True)
    project_type = models.CharField(max_length=12, choices=PROJECT_TYPES, blank=True)
    budget = models.CharField(max_length=12, choices=BUDGETS, blank=True)
    region = models.CharField(max_length=8, choices=REGIONS, blank=True)
    message = models.TextField(blank=True)
    source = models.CharField(max_length=10, choices=SOURCES, default="contact")
    product = models.CharField(max_length=120, blank=True)
    status = models.CharField(max_length=10, choices=STATUSES, default="new")
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} <{self.email}>"
