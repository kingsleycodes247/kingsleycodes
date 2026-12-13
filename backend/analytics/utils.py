"""Privacy-first helpers: no cookies, no stored IP addresses, daily-rotating visitor hashes."""
import hashlib
import hmac
import re
from datetime import date
from urllib.parse import urlparse

from django.conf import settings

BOT_RE = re.compile(r"bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|preview|monitor|curl|wget|python-requests|httpclient", re.I)

SEARCH_HOSTS = {
    "google": "Google", "bing.com": "Bing", "duckduckgo.com": "DuckDuckGo", "yahoo.": "Yahoo",
    "baidu.com": "Baidu", "yandex.": "Yandex", "ecosia.org": "Ecosia",
}
SOCIAL_HOSTS = {
    "linkedin.com": "LinkedIn", "lnkd.in": "LinkedIn", "github.com": "GitHub", "t.co": "X",
    "twitter.com": "X", "x.com": "X", "facebook.com": "Facebook", "instagram.com": "Instagram",
    "wa.me": "WhatsApp", "whatsapp.com": "WhatsApp", "reddit.com": "Reddit", "youtube.com": "YouTube",
    "upwork.com": "Upwork", "fiverr.com": "Fiverr", "news.ycombinator.com": "Hacker News",
}
SOUTH_AMERICA = ("Argentina", "Sao_Paulo", "Bogota", "Lima", "Santiago", "Caracas", "La_Paz", "Montevideo",
                 "Guayaquil", "Asuncion", "Bahia", "Fortaleza", "Manaus")


def client_ip(request):
    return (request.META.get("HTTP_X_REAL_IP") or request.META.get("REMOTE_ADDR") or "0.0.0.0").split(",")[0].strip()


def ip_fingerprint(ip):
    return hashlib.sha256(f"{settings.SECRET_KEY}:{ip}".encode()).hexdigest()[:16]


def visitor_hash(ip, ua):
    salt = hmac.new(settings.SECRET_KEY.encode(), date.today().isoformat().encode(), hashlib.sha256).hexdigest()
    return hashlib.sha256(f"{salt}|{ip}|{ua}".encode()).hexdigest()[:20]


def is_bot(ua):
    return not ua or bool(BOT_RE.search(ua))


def parse_ua(ua):
    device = "mobile" if re.search(r"Mobi|iPhone|Android.*Mobile", ua) else "tablet" if re.search(r"iPad|Tablet|Android", ua) else "desktop"
    if "Edg/" in ua:
        browser = "Edge"
    elif "OPR/" in ua or "Opera" in ua:
        browser = "Opera"
    elif "Firefox/" in ua:
        browser = "Firefox"
    elif "Chrome/" in ua or "CriOS" in ua:
        browser = "Chrome"
    elif "Safari/" in ua:
        browser = "Safari"
    else:
        browser = "Other"
    if "Windows" in ua:
        os_name = "Windows"
    elif re.search(r"iPhone|iPad|iPod", ua):
        os_name = "iOS"
    elif "Android" in ua:
        os_name = "Android"
    elif "Mac OS X" in ua or "Macintosh" in ua:
        os_name = "macOS"
    elif "Linux" in ua or "X11" in ua:
        os_name = "Linux"
    else:
        os_name = "Other"
    return device, browser, os_name


def classify_source(utm_source, ref_host):
    if utm_source:
        return utm_source.strip()[:60].title()
    host = (ref_host or "").lower().removeprefix("www.")
    if not host:
        return "Direct"
    for key, label in {**SOCIAL_HOSTS, **SEARCH_HOSTS}.items():
        if host == key or host.endswith("." + key) or (key.endswith(".") and key in host) or (key == "google" and "google" in host):
            return label
    return host[:60]


def referrer_host(referrer, own_host):
    try:
        host = urlparse(referrer).hostname or ""
    except ValueError:
        return ""
    host = host.removeprefix("www.")
    return "" if host == own_host.removeprefix("www.") else host[:120]


def tz_to_region(tz):
    """Self-reported browser time zone -> market region. No IP lookup needed."""
    if not tz or "/" not in tz:
        return "Unknown"
    head, _, tail = tz.partition("/")
    if head == "Africa":
        return "Africa"
    if head == "Europe":
        return "Europe"
    if head in ("Asia", "Indian"):
        return "Asia"
    if head in ("Australia", "Pacific"):
        return "Oceania"
    if head == "America":
        return "South America" if any(s in tail for s in SOUTH_AMERICA) else "North America"
    if head == "US":
        return "North America"
    return "Unknown"


_geo_reader = None


def country_for(request, ip):
    code = (request.META.get("HTTP_CF_IPCOUNTRY") or "").upper()
    if len(code) == 2 and code not in ("XX", "T1"):
        return code
    path = getattr(settings, "GEOIP_DB_PATH", "")
    if not path:
        return ""
    global _geo_reader
    try:
        if _geo_reader is None:
            import geoip2.database

            _geo_reader = geoip2.database.Reader(path)
        return _geo_reader.country(ip).country.iso_code or ""
    except Exception:
        return ""
