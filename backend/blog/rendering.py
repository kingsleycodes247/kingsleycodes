"""Markdown -> sanitised HTML for blog posts."""
import re

import markdown
import nh3

ALLOWED_TAGS = {
    "p", "br", "hr", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "strong", "em", "b", "i", "u",
    "s", "del", "code", "pre", "blockquote", "a", "img", "table", "thead", "tbody", "tr", "th", "td",
    "span", "sup", "sub", "figure", "figcaption", "details", "summary", "div",
}
ALLOWED_ATTRS = {
    "*": {"id"},
    "a": {"href", "title"},
    "img": {"src", "alt", "title", "width", "height"},
    "code": {"class"},
    "pre": {"class"},
    "th": {"align"},
    "td": {"align"},
}


def render_markdown(text):
    html = markdown.markdown(
        text or "", extensions=["fenced_code", "tables", "toc", "sane_lists"], output_format="html"
    )
    html = re.sub(r"<(/?)h1", r"<\1h2", html)  # the post title is the only h1 on the page
    clean = nh3.clean(html, tags=ALLOWED_TAGS, attributes=ALLOWED_ATTRS, link_rel="noopener noreferrer")
    return clean.replace("<img ", '<img loading="lazy" decoding="async" ')
