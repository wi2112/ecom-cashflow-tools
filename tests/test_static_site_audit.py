"""
Static Site SEO, Internal Link Integrity, Compliance, and Privacy Audit Suite.

Verifies Constitution Principles III, IV, and V across every static HTML page
and JavaScript module under public/.
"""

from __future__ import annotations

import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = REPO_ROOT / "public"

EXPECTED_PAGES = [
    PUBLIC_DIR / "index.html",
    PUBLIC_DIR / "break-even-roas" / "index.html",
    PUBLIC_DIR / "import-landed-cost" / "index.html",
    PUBLIC_DIR / "inventory-cashflow-ccc" / "index.html",
    PUBLIC_DIR / "max-safe-discount" / "index.html",
    PUBLIC_DIR / "disclaimer" / "index.html",
    PUBLIC_DIR / "privacy" / "index.html",
    PUBLIC_DIR / "terms" / "index.html",
    PUBLIC_DIR / "about" / "index.html",
]

CALC_PAGES = [
    PUBLIC_DIR / "break-even-roas" / "index.html",
    PUBLIC_DIR / "import-landed-cost" / "index.html",
    PUBLIC_DIR / "inventory-cashflow-ccc" / "index.html",
    PUBLIC_DIR / "max-safe-discount" / "index.html",
]


class PageInspector(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.title_parts: list[str] = []
        self._in_title = False
        self._in_ldjson = False
        self.ldjson_blocks: list[str] = []
        self._current_ldjson: list[str] = []
        self.meta: dict[str, str] = {}
        self.canonical: str | None = None
        self.links: list[str] = []
        self.scripts: list[str] = []
        self.stylesheets: list[str] = []
        self.details_count = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        t = tag.lower()
        if t == "title":
            self._in_title = True
        elif t == "meta":
            name = attr_map.get("name", "").lower()
            if name:
                self.meta[name] = attr_map.get("content", "")
        elif t == "link":
            rel = attr_map.get("rel", "").lower()
            href = attr_map.get("href", "")
            if rel == "canonical":
                self.canonical = href
            elif rel == "stylesheet":
                self.stylesheets.append(href)
        elif t == "a":
            href = attr_map.get("href", "")
            if href:
                self.links.append(href)
        elif t == "script":
            src = attr_map.get("src", "")
            if src:
                self.scripts.append(src)
            if attr_map.get("type", "").lower() == "application/ld+json":
                self._in_ldjson = True
                self._current_ldjson = []
        elif t == "details":
            self.details_count += 1

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "title":
            self._in_title = False
        elif t == "script" and self._in_ldjson:
            self._in_ldjson = False
            self.ldjson_blocks.append("".join(self._current_ldjson))

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title_parts.append(data)
        if self._in_ldjson:
            self._current_ldjson.append(data)

    @property
    def title(self) -> str:
        return "".join(self.title_parts).strip()


class StaticSiteAuditTests(unittest.TestCase):
    def test_all_expected_pages_and_manifests_exist(self) -> None:
        for page in EXPECTED_PAGES:
            self.assertTrue(page.is_file(), f"Missing static page: {page}")
        self.assertTrue((PUBLIC_DIR / "robots.txt").is_file())
        self.assertTrue((PUBLIC_DIR / "sitemap.xml").is_file())
        self.assertTrue((PUBLIC_DIR / "404.html").is_file())

    def test_unique_seo_metadata_and_viewport(self) -> None:
        titles: set[str] = set()
        descriptions: set[str] = set()
        canonicals: set[str] = set()

        for page in EXPECTED_PAGES:
            inspector = PageInspector()
            inspector.feed(page.read_text(encoding="utf-8"))

            self.assertTrue(inspector.title, f"{page}: missing <title>")
            self.assertNotIn(inspector.title, titles, f"Duplicate title: {inspector.title}")
            titles.add(inspector.title)

            desc = inspector.meta.get("description", "").strip()
            self.assertTrue(len(desc) >= 40, f"{page}: meta description missing or too short")
            self.assertNotIn(desc, descriptions, f"Duplicate meta description on {page}")
            descriptions.add(desc)

            self.assertIn("width=device-width", inspector.meta.get("viewport", ""), f"{page}: missing mobile viewport")
            self.assertTrue(inspector.canonical, f"{page}: missing canonical link")
            self.assertNotIn(inspector.canonical, canonicals, f"Duplicate canonical: {inspector.canonical}")
            canonicals.add(inspector.canonical)

    def test_calculator_pages_have_valid_jsonld_faqs_and_disclaimer(self) -> None:
        for page in CALC_PAGES:
            text = page.read_text(encoding="utf-8")
            inspector = PageInspector()
            inspector.feed(text)

            self.assertGreaterEqual(len(inspector.ldjson_blocks), 1, f"{page}: missing JSON-LD")
            parsed = json.loads(inspector.ldjson_blocks[0])
            graph = parsed.get("@graph", [])
            types = {node.get("@type") for node in graph}
            self.assertIn("WebApplication", types, f"{page}: JSON-LD missing WebApplication")
            self.assertIn("FAQPage", types, f"{page}: JSON-LD missing FAQPage")
            self.assertGreaterEqual(inspector.details_count, 4, f"{page}: fewer than 4 FAQ accordions")
            self.assertIn("Educational Estimate Only", text, f"{page}: missing inline financial disclaimer")

    def test_zero_broken_internal_links_and_assets(self) -> None:
        for page in EXPECTED_PAGES:
            inspector = PageInspector()
            inspector.feed(page.read_text(encoding="utf-8"))
            targets = inspector.links + inspector.stylesheets + inspector.scripts
            for href in targets:
                if href.startswith(("http://", "https://", "mailto:", "#")):
                    continue
                resolved = (page.parent / href).resolve()
                if resolved.is_dir():
                    resolved = resolved / "index.html"
                self.assertTrue(
                    resolved.is_file(),
                    f"Broken local asset/link in {page.relative_to(REPO_ROOT)}: {href} -> {resolved}",
                )

    def test_privacy_zero_outbound_network_calls_in_js(self) -> None:
        js_files = list((PUBLIC_DIR / "assets" / "js").rglob("*.js"))
        self.assertGreaterEqual(len(js_files), 10)
        forbidden = re.compile(r"\b(fetch|XMLHttpRequest|sendBeacon|WebSocket)\s*\(")
        for js_file in js_files:
            content = js_file.read_text(encoding="utf-8")
            self.assertIsNone(
                forbidden.search(content),
                f"Privacy violation: network call found in {js_file.relative_to(REPO_ROOT)}",
            )


if __name__ == "__main__":
    unittest.main()
