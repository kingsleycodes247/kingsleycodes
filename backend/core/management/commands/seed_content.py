"""Fills the site with starter content. Safe to re-run: existing rows are never overwritten."""
from django.core.management.base import BaseCommand

from blog.models import Category, Post
from core.models import FAQ, Product, Project, Service, SiteSettings

ABOUT = """I'm Kingsley Ofoma, a Lead Software Engineer with {years} years of experience designing and building financial systems, Android applications, payment platforms and business software across web, mobile and POS environments.

Day to day I lead Android development in Java and Kotlin for a UK-based fintech team, working alongside Spring Boot backend engineers. Outside that role I build Django and PostgreSQL systems for clients, from inventory platforms to community and company websites.

My work includes crypto and fiat wallet integrations, a multi-role POS and order management system running a live venue, and a multi-user inventory platform for an auto-parts business. I'm now applying that foundation to AI agents and LLM workflows, and hold a 2026 certification in LLM Agents and AI Agents.

I work in English and French, with Igbo, German and Spanish on top, which helps when a team spans Europe and Africa. I'm used to remote, cross-functional teams and to shipping with product, design and QA people rather than around them."""

SERVICES = [
    ("Fintech and payment platforms", "wallet", "Wallets, payment flows and transaction systems built around security first.",
     "Fiat and crypto wallet integrations\nPOS terminal and touch-to-pay architecture\nSolana and token integrations\nSecure, auditable transaction flows"),
    ("Android apps", "mobile", "Native Android apps in Kotlin and Java, wired to production backends.",
     "Kotlin and Java, Android SDK\nREST API integration and testing\nPayments and hardware integration\nArchitecture that a team can keep building on"),
    ("Web apps and SaaS", "layers", "Full-stack products with admin dashboards, roles and billing-ready foundations.",
     "Django, React and PostgreSQL\nMulti-tenant and multi-language SaaS\nInstallable PWAs with push notifications\nAuthentication, roles and approvals"),
    ("POS and inventory systems", "box", "Systems that run a shop floor, a bar or a warehouse in real time.",
     "Multi-role POS with receipt printers and cash drawers\nLive stock tracking and reconciliation\nAutomated daily sales reports\nLow-stock alerts and fraud reduction"),
    ("Fast, SEO-ready business websites", "globe", "Company websites that load quickly, rank, and that you can update yourself.",
     "Django or React, built for page speed\nSEO structure and structured data\nAdmin panel to edit content\nDeployed and monitored"),
    ("AI agents and automation", "spark", "LLM-powered workflows that fit into the tools your team already uses.",
     "Agent design and tool integration\nPrompt engineering and evaluation\nOutput quality review and guidelines\nHuman-in-the-loop workflows"),
]

PROJECTS = [
    dict(slug="abram-associates", title="Abram Associates", category="website", status="live", featured=True, order=1,
         tagline="Website for a commodities trading house and OTC digital-asset desk",
         summary="A professional company site for a trading house that sources and exports copper, aluminium, bauxite and lead from Sub-Saharan Africa and runs an over-the-counter desk for digital asset trades.",
         role="Design and development", live_url="https://www.abramassociates.co.uk",
         challenge="International buyers and sellers need to trust a trading house before they send an enquiry. The site had to explain verification, inspection and settlement options clearly.",
         solution="A clean, confident site covering the company, materials and services, with quote request options, a five-step outline of how a trade runs from enquiry to settlement, and direct WhatsApp contact.",
         results="Quote requests and WhatsApp enquiries from one place\nA clear five-step trade process buyers can follow"),
    dict(slug="abram-associates-net", title="Abram Associates (abramassociates.net)", category="website", status="live", order=2,
         tagline="Second company web presence, built and maintained end to end",
         summary="A second Abram Associates web property built and deployed alongside the main company website.",
         role="Design and development", live_url="https://www.abramassociates.net"),
    dict(slug="community-of-hashem-uk", title="Community of HaShem Worldwide UK", category="website", status="in_progress", order=3,
         tagline="Community website with an admin panel for the weekly worship programme",
         summary="A Django website for the UK branch of a worldwide community, with an admin panel that lets the team publish each week's Shabbat worship programme without a developer.",
         role="Design and development", tech_stack="Django, Tailwind CSS", live_url="https://www.communityofhashem.co.uk",
         challenge="A volunteer team needed to publish a weekly programme quickly and reliably, with no technical skills.",
         solution="A Django admin tailored to the weekly workflow, a fast Tailwind front end, and a VPS deployment with GitHub-based releases."),
    dict(slug="henzion-auto-inventory", title="HenZion Auto: inventory and sales system", category="webapp", status="private", featured=True, order=4,
         tagline="Role-based inventory, sales and approvals for an auto-parts business",
         summary="A live business system for an auto spare-parts dealer. The owner follows sales and approvals from his phone, while the cashier works on a laptop.",
         role="Product design, full-stack development, deployment", client="HenZion Auto SARL",
         tech_stack="Django, PostgreSQL, Tailwind CSS, JavaScript, PWA", live_url="https://www.henzionautosarl.com",
         challenge="Stock, sales and approvals lived in notebooks and chat messages. The owner needed visibility without being in the shop.",
         solution="A role-based web system with approvals by email and in-app, automatic sales reports emailed on a schedule, and an installable PWA with push notifications for the owner.",
         results="Owner receives automatic sales reports by email\nApprovals handled in-app with push notifications\nFoundation for a multi-tenant, English and French SaaS version"),
    dict(slug="nightclub-pos-order-management", title="Nightclub POS and order management", category="webapp", status="private", featured=True, order=5,
         tagline="Enterprise-grade POS with real-time sync and fraud controls",
         summary="A multi-role POS ecosystem used in live business operations, connecting waiters, kitchen, cashiers, stock keepers and administrators.",
         role="Software engineer and technical lead", client="Posh Lounge", year="2026",
         challenge="Drinks and food orders, stock and cash had to flow between five roles in real time, with fewer opportunities for unauthorised sales and stock loss.",
         solution="Tablet-based order workflows that route drinks to the cashier and food to the kitchen, near real-time synchronisation, receipt printers and digital cash drawers, role-based authentication with device restrictions, and inventory dashboards with stock reconciliation.",
         results="Reduced fraud and unauthorised sales activity\nFewer inventory inconsistencies and less stock loss\nAutomated daily sales reports and low-stock email alerts"),
    dict(slug="akpa-wallet", title="Akpa Wallet", category="fintech", status="case_study", featured=True, order=6,
         tagline="Android fintech app for fiat and crypto transactions",
         summary="Production Android application supporting fiat and crypto transactions, secure transaction flows and API integrations.",
         role="Lead Android engineer (contributor)", client="Abram Associates Ltd",
         tech_stack="Android, Kotlin, Java, Spring Boot",
         challenge="Move fiat and crypto value safely from a mobile app, on top of production backend services.",
         solution="Led mobile architecture and API integrations, built blockchain wallet integrations for secure transaction flows and wallet operations, and set up secure API consumption, validation and testing workflows."),
    dict(slug="touch-to-pay-wallet", title="Touch-to-Pay Mobile Wallet", category="fintech", status="in_progress", order=7,
         tagline="Android wallet that talks to POS terminal hardware",
         summary="A mobile wallet that interacts with POS terminal hardware: POS communication workflows, secure transaction processing and a hardware interaction layer.",
         role="Architecture and development", tech_stack="Android, Kotlin, POS hardware integration"),
    dict(slug="shekel-coin", title="Shekel Coin (Solana)", category="fintech", status="case_study", order=8,
         tagline="SPL token with wallet integrations on Solana",
         summary="A blockchain project covering SPL token implementation, wallet integrations and a secure transaction architecture.",
         role="Blockchain engineering", tech_stack="Solana, SPL Token, Wallet integrations"),
]

FAQS = [
    ("What kinds of projects do you take on?", "Fintech and payment features, Android apps, web apps and SaaS products, POS and inventory systems, fast business websites, and AI agent workflows. If you're unsure which bucket yours falls into, send a short brief and I'll tell you honestly whether I'm the right fit."),
    ("Can you work in my time zone?", "Yes. I already work remotely with a UK-based team and schedule overlap with US and Asian working hours when a project needs it. Tell me your core hours and we'll agree a rhythm up front."),
    ("How does a project start?", "Send a short brief through the contact form. I reply within 24 hours with questions or a call invite, then send a scoped proposal with milestones so you know what you're getting before any work begins."),
    ("How do you charge?", "Fixed scope for well-defined projects, or a monthly retainer when you want a dedicated engineer. I'll recommend whichever model suits your situation and put it in writing."),
    ("Will you sign an NDA?", "Yes. Much of my client work is under NDA, and I'm comfortable signing yours before we discuss details."),
    ("Do you support the product after launch?", "Yes. I handle deployment, monitoring and ongoing support, and can stay on as the engineer who knows your system."),
    ("Are you open to full-time remote roles?", "Yes. I'm available for remote roles and contracts and used to cross-functional teams, working with product, design and QA."),
    ("Which languages do you work in?", "English and French fluently, Igbo natively, and conversational German and Spanish."),
]

STARTER_POST = """> Draft starter. Replace this outline with your own experience before publishing.

## Why most fintech MVPs run over budget

Start with the one money flow your product must get right: sending, receiving or reconciling value. Everything else can wait.

## What to build first

1. The core transaction flow, end to end, with logging you can audit.
2. Authentication and roles, because permissions are painful to retrofit.
3. An admin view so your team can see what happened and fix it.

## What to postpone

Reporting polish, secondary payment methods and nice-to-have settings. Add them once real users prove the core flow.

## Questions to ask your engineer

- How do we know a transaction succeeded exactly once?
- What happens when the network drops halfway?
- Who can see and change this data?
"""


class Command(BaseCommand):
    help = "Create starter content (services, projects, products, FAQs, default settings)."

    def handle(self, *args, **opts):
        s = SiteSettings.load()
        defaults = {
            "hero_subheadline": "Lead Software Engineer for UK-based fintech teams. I design and ship secure payment, POS and SaaS systems, from Android to Django and Spring Boot, and I'm easy to work with across US, EU, Asia and Africa time zones.",
            "about_body": ABOUT,
            "languages": "English: Native\nFrench: Fluent\nIgbo: Native\nGerman: Conversational\nSpanish: Conversational",
            "linkedin_url": "https://linkedin.com/in/kingsley-ofoma-b553881ab",
            "github_url": "https://github.com/kingsleycodes247",
            "seo_title": "Kingsley Codes | Senior Software Engineer for Fintech, Android and Web",
            "seo_description": "Hire a remote Lead Software Engineer for fintech, Android, Django and SaaS projects. Kingsley Codes works with teams in the US, UK, EU, Asia and Africa.",
            "footer_tagline": "Secure, scalable software for teams in the US, UK, EU, Asia and Africa.",
        }
        for key, value in defaults.items():
            if not getattr(s, key):
                setattr(s, key, value)
        s.save()

        if not Service.objects.exists():
            for i, (title, icon, desc, bullets) in enumerate(SERVICES, 1):
                Service.objects.create(title=title, icon=icon, description=desc, bullets=bullets, order=i)
        for p in PROJECTS:
            Project.objects.get_or_create(slug=p["slug"], defaults=p)
        Product.objects.get_or_create(
            slug="inventory-saas",
            defaults=dict(
                name="Inventory management SaaS (working title)", status="coming_soon", order=1,
                tagline="Stock, sales and approvals for growing businesses, in English and French.",
                description="Built from a live system running an auto-parts business. One workspace per company, with role-based staff access, approvals, automatic sales reports and an installable app for the owner's phone.",
                features="Multiple companies, each with its own workspace\nRoles for owner, manager, cashier and stock keeper\nApprovals by email and in-app\nAutomatic daily and weekly sales reports\nInstallable app with push notifications\nEnglish and French, properly translated\nMonthly subscription billing"),
        )
        if not FAQ.objects.exists():
            for i, (q, a) in enumerate(FAQS, 1):
                FAQ.objects.create(question=q, answer=a, order=i)
        cat, _ = Category.objects.get_or_create(name="Fintech")
        for name in ("Engineering", "Case studies", "Career"):
            Category.objects.get_or_create(name=name)
        if not Post.objects.exists():
            Post.objects.create(title="How to scope a fintech MVP without blowing the budget", category=cat,
                                excerpt="A starter outline. Edit it with your own experience, then publish.",
                                content_md=STARTER_POST, status="draft", tags="fintech, mvp")
        self.stdout.write(self.style.SUCCESS("Starter content ready."))
