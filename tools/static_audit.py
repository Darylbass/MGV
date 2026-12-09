#!/usr/bin/env python3
"""Hosting-neutral static release checks for the MGV website.

Run from anywhere with: python3 tools/static_audit.py
This does not replace browser/device testing or review of provider-specific deployment settings.
"""
from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
SOURCE_PAGES = sorted(p for p in ROOT.glob("*.html") if p.name != "mgv-standalone.html")


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []
        self.main_count = 0
        self.images: list[dict[str, str]] = []
        self.refs: list[tuple[str, str]] = []
        self.labels_for: set[str] = set()
        self.controls: list[tuple[str, bool]] = []
        self.navs: list[dict[str, str]] = []
        self.external_blank: list[dict[str, str]] = []
        self.descriptions: list[str] = []
        self.label_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k: v or "" for k, v in attrs}
        if a.get("id"):
            self.ids.append(a["id"])
        if tag == "main":
            self.main_count += 1
        if tag == "label":
            self.label_depth += 1
            if a.get("for"):
                self.labels_for.add(a["for"])
        if tag == "nav":
            self.navs.append(a)
        if tag == "img":
            self.images.append(a)
        if tag in {"input", "select", "textarea"}:
            self.controls.append((a.get("id", ""), bool(self.label_depth or a.get("aria-label") or a.get("aria-labelledby"))))
        if tag == "a" and a.get("target", "").lower() == "_blank":
            self.external_blank.append(a)
        if tag in {"a", "link", "script", "source", "video", "audio", "iframe"}:
            for key in ("href", "src", "poster"):
                if a.get(key):
                    self.refs.append((key, a[key]))
        if tag == "meta":
            if a.get("name", "").lower() == "description":
                self.descriptions.append(a.get("content", ""))
            if a.get("property", "").lower() == "og:image" and a.get("content"):
                self.refs.append(("og:image", a["content"]))

    def handle_endtag(self, tag: str) -> None:
        if tag == "label" and self.label_depth:
            self.label_depth -= 1


def local_path_exists(page: Path, value: str) -> bool:
    parts = urlsplit(value)
    if parts.scheme or parts.netloc or value.startswith(("data:", "blob:")):
        return True
    raw = unquote(parts.path)
    if not raw:
        return True
    if raw.startswith("/"):
        target = ROOT / raw.lstrip("/")
    else:
        target = page.parent / raw
    return target.exists()


def check_source_page(page: Path, errors: list[str]) -> tuple[PageParser, str]:
    text = page.read_text(encoding="utf-8")
    parsed = PageParser()
    parsed.feed(text)
    parsed.close()

    titles = re.findall(r"<title\b[^>]*>(.*?)</title\s*>", text, flags=re.I | re.S)
    if len(titles) != 1 or not re.sub(r"\s+", " ", titles[0]).strip():
        errors.append(f"{page.name}: expected exactly one non-empty <title>")
    if len(parsed.descriptions) != 1 or not parsed.descriptions[0].strip():
        errors.append(f"{page.name}: expected exactly one non-empty meta description")
    if parsed.main_count != 1:
        errors.append(f"{page.name}: expected one <main>, found {parsed.main_count}")

    duplicates = sorted({item for item in parsed.ids if parsed.ids.count(item) > 1})
    if duplicates:
        errors.append(f"{page.name}: duplicate IDs: {', '.join(duplicates)}")

    if 'class="skip-link"' not in text or 'href="#smooth-content"' not in text:
        errors.append(f"{page.name}: missing skip link to #smooth-content")

    for nav in parsed.navs:
        if not nav.get("aria-label") and not nav.get("aria-labelledby"):
            errors.append(f"{page.name}: navigation landmark lacks an accessible name")
            break

    for image in parsed.images:
        src = image.get("src") or image.get("data-src") or "(unspecified source)"
        if "alt" not in image:
            errors.append(f"{page.name}: image lacks alt attribute: {src}")
        if not image.get("width") or not image.get("height"):
            errors.append(f"{page.name}: image lacks intrinsic dimensions: {src}")

    for field_id, has_name in parsed.controls:
        if field_id and not has_name and field_id not in parsed.labels_for:
            errors.append(f"{page.name}: field #{field_id} has no associated label")

    for anchor in parsed.external_blank:
        rel = set(anchor.get("rel", "").lower().split())
        if not ({"noopener", "noreferrer"} & rel):
            errors.append(f"{page.name}: target=_blank link lacks rel=noopener/noreferrer: {anchor.get('href', '')}")

    for attr, value in parsed.refs:
        if value.startswith(("#", "mailto:", "tel:", "javascript:")):
            continue
        if not local_path_exists(page, value):
            errors.append(f"{page.name}: missing local {attr} target: {value}")

    for match in re.finditer(r"\bsrcset\s*=\s*['\"]([^'\"]+)['\"]", text, flags=re.I):
        for candidate in match.group(1).split(","):
            path = candidate.strip().split()[0] if candidate.strip() else ""
            if path and not local_path_exists(page, path):
                errors.append(f"{page.name}: missing srcset target: {path}")

    return parsed, text


def object_keys(js: str, name: str) -> set[str]:
    match = re.search(rf"const\s+{re.escape(name)}\s*=\s*\{{(.*?)\n\s*\}};", js, flags=re.S)
    if not match:
        return set()
    return set(re.findall(r"^\s*([A-Za-z_$][\w$]*)\s*:", match.group(1), flags=re.M))


def main() -> int:
    errors: list[str] = []
    if len(SOURCE_PAGES) != 14:
        errors.append(f"Expected 14 source routes, found {len(SOURCE_PAGES)}")

    pages: dict[str, tuple[PageParser, str]] = {}
    for page in SOURCE_PAGES:
        pages[page.name] = check_source_page(page, errors)

    js = (ROOT / "js/main.js").read_text(encoding="utf-8")
    booking = pages.get("booking.html", (None, ""))[1]
    support = pages.get("support.html", (None, ""))[1]
    booking_ids = set(re.findall(r'data-book-track="([^"]+)"', booking))
    track_keys = object_keys(js, "TRACKS")
    if not booking_ids or booking_ids != track_keys:
        errors.append(f"Booking track mismatch: page={sorted(booking_ids)}, script={sorted(track_keys)}")
    support_ids = set(re.findall(r'data-pillar="([^"]+)"', support))
    pillar_keys = object_keys(js, "PILLARS")
    if not support_ids or support_ids != pillar_keys:
        errors.append(f"Support area mismatch: page={sorted(support_ids)}, script={sorted(pillar_keys)}")

    for required in ("project", "counseling", "consulting", "education"):
        if required not in booking_ids:
            errors.append(f"Booking page missing required request type: {required}")
    for required in ("consulting", "education", "contracting", "products"):
        if required not in support_ids:
            errors.append(f"Support page missing MGV venture: {required}")

    if 'name="notes"' not in booking or 'required' not in booking[booking.find('id="bookNotes"') - 100:booking.find('id="bookNotes"') + 500]:
        errors.append("Booking page is missing its required session/project details field")
    if "does not process payments" not in support.lower():
        errors.append("Support page is missing the no-payment disclosure")

    if errors:
        print("Static release audit FAILED:")
        for error in errors:
            print(f" - {error}")
        return 1

    print(f"Static release audit passed: {len(SOURCE_PAGES)} routes, local assets/links, page landmarks, form labels, booking types, and support venture coverage.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
