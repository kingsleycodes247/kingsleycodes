"""Branded HTML emails. Table layout and inline styles only, so they render in Gmail, Outlook and Apple Mail."""
import logging
from html import escape

from django.conf import settings
from django.core.mail import EmailMultiAlternatives

log = logging.getLogger(__name__)

BLACK, CARD, LINE = "#000000", "#0b0d10", "#1d2127"
CYAN, MAGENTA, WHITE, MUTED = "#76E6FC", "#FC36BE", "#ffffff", "#9aa3ad"
FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"


def _site():
    from core.models import SiteSettings
    try:
        return SiteSettings.load()
    except Exception:
        return None


def _button(label, url, solid=True):
    bg = f"background:{CYAN};background-image:linear-gradient(110deg,{CYAN},{MAGENTA});color:#000000;" if solid else f"border:1px solid {LINE};color:{WHITE};"
    return (f'<a href="{escape(url, quote=True)}" style="display:inline-block;{bg}font-family:{FONT};font-size:15px;font-weight:700;'
            f'text-decoration:none;padding:14px 26px;border-radius:999px;margin:0 8px 8px 0;" target="_blank">{escape(label)}</a>')


def _chip(text):
    return (f'<span style="display:inline-block;border:1px solid {LINE};background:#12151a;color:{WHITE};font-family:{FONT};font-size:12px;'
            f'padding:5px 12px;border-radius:999px;margin:0 6px 6px 0;">{escape(text)}</span>')


def _shell(preheader, inner, site):
    base = settings.SITE_URL
    name = escape(site.site_name if site else "Kingsley Codes")
    links = []
    if site:
        for label, url in (("LinkedIn", site.linkedin_url), ("Website", base)):
            if url:
                links.append(f'<a href="{escape(url, quote=True)}" style="color:{CYAN};text-decoration:none;">{label}</a>')
    footer_links = " &nbsp;&middot;&nbsp; ".join(links) or f'<a href="{base}" style="color:{CYAN};text-decoration:none;">Website</a>'
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>{name}</title></head>
<body style="margin:0;padding:0;background:{BLACK};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:{BLACK};">{escape(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="{BLACK}" style="background:{BLACK};">
<tr><td align="center" style="padding:32px 14px;">
  <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
    <tr><td style="height:4px;line-height:4px;font-size:0;background:{CYAN};background-image:linear-gradient(90deg,{CYAN},{MAGENTA});border-radius:4px 4px 0 0;">&nbsp;</td></tr>
    <tr><td bgcolor="{CARD}" style="background:{CARD};border:1px solid {LINE};border-top:0;border-radius:0 0 24px 24px;padding:36px 34px;">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
        <td style="padding-right:12px;"><img src="{base}/icon-192.png" width="44" height="44" alt="Kc" style="display:block;border-radius:12px;border:0;"></td>
        <td style="font-family:{FONT};color:{WHITE};font-size:18px;font-weight:700;letter-spacing:-0.2px;">{name}<br>
          <span style="font-size:12px;font-weight:400;color:{MUTED};">{escape(site.job_title if site else "Lead Software Engineer")}</span></td>
      </tr></table>
      <div style="height:1px;background:{LINE};margin:26px 0 28px;line-height:1px;font-size:0;">&nbsp;</div>
      {inner}
    </td></tr>
    <tr><td align="center" style="font-family:{FONT};font-size:12px;line-height:1.7;color:#69727d;padding:22px 10px 0;">
      {footer_links}<br>Fintech, Android and web engineering for teams in the US, UK, EU, Asia and Africa.
    </td></tr>
  </table>
</td></tr></table></body></html>"""


def _p(text, size=16, color="#d5dae0", extra=""):
    return f'<p style="margin:0 0 18px;font-family:{FONT};font-size:{size}px;line-height:1.65;color:{color};{extra}">{text}</p>'


def _h1(text):
    return f'<h1 style="margin:0 0 16px;font-family:{FONT};font-size:28px;line-height:1.2;font-weight:800;letter-spacing:-0.6px;color:{WHITE};">{text}</h1>'


def _send(subject, text, html, to, reply_to=None):
    msg = EmailMultiAlternatives(subject, text, settings.DEFAULT_FROM_EMAIL, [to], reply_to=reply_to)
    msg.attach_alternative(html, "text/html")
    msg.send(fail_silently=True)


def send_autoreply(lead):
    """Thank-you to the visitor who used the contact form."""
    site = _site()
    first = escape(lead.name.split()[0]) if lead.name.strip() else "there"
    steps = [("Read", "I read every enquiry myself, not an assistant."),
             ("Reply", (site.response_time if site and site.response_time else "Replies within 24 hours") + ", with questions or a call invite."),
             ("Plan", "If it is a fit, you get a clear scope, timeline and price before any work starts.")]
    rows = "".join(
        f'<tr><td valign="top" style="padding:0 14px 14px 0;"><div style="width:28px;height:28px;border-radius:14px;background:#12151a;border:1px solid {LINE};'
        f'color:{CYAN};font-family:{FONT};font-size:13px;font-weight:700;text-align:center;line-height:28px;">{i}</div></td>'
        f'<td style="padding-bottom:14px;font-family:{FONT};font-size:15px;line-height:1.55;color:#d5dae0;"><strong style="color:{WHITE};">{escape(t)}.</strong> {escape(d)}</td></tr>'
        for i, (t, d) in enumerate(steps, 1))
    quote = escape(lead.message[:600]) + ("..." if len(lead.message) > 600 else "")
    chips = "".join(_chip(x) for x in [lead.get_project_type_display(), lead.get_budget_display(), lead.get_region_display()] if x)
    inner = (
        _h1(f"Thanks, {first}. Your message is in.")
        + _p("I have your enquiry and will get back to you personally. Here is what happens next.")
        + f'<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:8px 0 14px;">{rows}</table>'
        + f'<div style="background:#0f1216;border:1px solid {LINE};border-left:3px solid {MAGENTA};border-radius:14px;padding:18px 20px;margin:10px 0 22px;">'
          f'<div style="font-family:{FONT};font-size:12px;color:{MUTED};margin-bottom:8px;">What you sent</div>'
          f'<div style="font-family:{FONT};font-size:14px;line-height:1.6;color:#c4cad2;white-space:pre-wrap;">{quote}</div>'
          f'<div style="margin-top:12px;">{chips}</div></div>'
        + _p("While you wait, have a look at recent work.", 15, MUTED)
        + _button("See my projects", f"{settings.SITE_URL}/projects")
        + (_button("Book a call", site.calendly_url, solid=False) if site and site.calendly_url else "")
        + _p("Kingsley", 16, WHITE, "margin-top:22px;margin-bottom:0;font-weight:600;")
    )
    text = (f"Hi {lead.name.split()[0] if lead.name.strip() else 'there'},\n\nThanks for your message. I read every enquiry personally and will reply "
            f"within 24 hours with questions or a call invite.\n\nKingsley\n{settings.SITE_URL}\n")
    _send("Thanks for getting in touch", text, _shell("Your message is in. Here is what happens next.", inner, site), lead.email)


def send_waitlist_confirmation(lead):
    site = _site()
    product = escape(lead.product or "my next product")
    inner = (
        _h1("You are on the list.")
        + _p(f"Thanks for joining the waitlist for <strong style='color:{WHITE};'>{product}</strong>. You will get one email when early access opens, and no spam before that.")
        + _p("In the meantime, you can see what I have built so far.", 15, MUTED)
        + _button("Explore projects", f"{settings.SITE_URL}/projects") + _button("Read the blog", f"{settings.SITE_URL}/blog", solid=False)
        + _p("Kingsley", 16, WHITE, "margin-top:22px;margin-bottom:0;font-weight:600;")
    )
    text = f"You are on the waitlist for {lead.product or 'my next product'}. I will email you once when early access opens.\n\nKingsley\n{settings.SITE_URL}\n"
    _send("You are on the waitlist", text, _shell("You are on the waitlist.", inner, site), lead.email)


def send_owner_notification(lead):
    """The email Kingsley receives for each new enquiry or waitlist sign-up."""
    site = _site()
    kind = lead.get_source_display()
    details = [("Email", f'<a href="mailto:{escape(lead.email, quote=True)}" style="color:{CYAN};text-decoration:none;">{escape(lead.email)}</a>'),
               ("Company", escape(lead.company or "-")), ("Project", escape(lead.get_project_type_display() or "-")),
               ("Budget", escape(lead.get_budget_display() or "-")), ("Region", escape(lead.get_region_display() or "-"))]
    if lead.source == "waitlist":
        details = [("Email", details[0][1]), ("Product", escape(lead.product or "-"))]
    rows = "".join(
        f'<tr><td style="padding:10px 0;border-bottom:1px solid {LINE};font-family:{FONT};font-size:13px;color:{MUTED};width:110px;">{k}</td>'
        f'<td style="padding:10px 0;border-bottom:1px solid {LINE};font-family:{FONT};font-size:15px;color:{WHITE};">{v}</td></tr>' for k, v in details)
    subject = f"Re: your enquiry to Kingsley Codes"
    mailto = f"mailto:{lead.email}?subject={subject.replace(' ', '%20')}"
    inner = (
        f'<span style="display:inline-block;background:{MAGENTA};color:#000;font-family:{FONT};font-size:12px;font-weight:700;padding:4px 12px;border-radius:999px;margin-bottom:14px;">New {escape(kind.lower())}</span>'
        + _h1(escape(lead.name))
        + f'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:6px 0 22px;">{rows}</table>'
        + (f'<div style="background:#0f1216;border:1px solid {LINE};border-left:3px solid {CYAN};border-radius:14px;padding:18px 20px;margin-bottom:24px;">'
           f'<div style="font-family:{FONT};font-size:15px;line-height:1.65;color:#e4e8ec;white-space:pre-wrap;">{escape(lead.message)}</div></div>' if lead.source == "contact" else "")
        + _button("Reply to " + lead.name.split()[0] if lead.name.strip() else "Reply", mailto)
        + _button("Open in Studio", f"{settings.SITE_URL}/studio/leads", solid=False)
    )
    text = (f"New {kind.lower()} from {lead.name} <{lead.email}>\nCompany: {lead.company or '-'}\nType: {lead.get_project_type_display() or '-'}\n"
            f"Budget: {lead.get_budget_display() or '-'}\nRegion: {lead.get_region_display() or '-'}\n\n{lead.message}\n")
    _send(f"[Kingsley Codes] New {kind.lower()}: {lead.name}", text, _shell(f"New {kind.lower()} from {lead.name}", inner, site),
          settings.CONTACT_RECIPIENT, reply_to=[lead.email])


def notify(lead):
    """Run in a background thread. Email problems must never break the request."""
    try:
        send_owner_notification(lead)
        if settings.SEND_AUTOREPLY:
            (send_autoreply if lead.source == "contact" else send_waitlist_confirmation)(lead)
    except Exception:
        log.exception("Could not send lead emails")