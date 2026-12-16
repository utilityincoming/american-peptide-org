"""Check the static Next.js publication with only the Python standard library."""

import json
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path("out")
SITE = "https://americanpeptide.org"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = set()
        self.links = []
        self.meta = {}
        self.headings = []
        self.title = ""
        self.capture = None
        self.feed((ROOT / ((path[1:] or "index") + ".html")).read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "a":
            self.links.append(attrs["href"])
            if attrs.get("target") == "_blank":
                assert {"noopener", "noreferrer"} <= set(attrs.get("rel", "").split()), (self.path, attrs)
        elif tag == "meta":
            self.meta[attrs.get("property", attrs.get("name"))] = attrs.get("content")
        elif tag == "link" and attrs.get("rel") == "canonical":
            self.meta["canonical"] = attrs["href"]
        elif tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            self.headings.append(int(tag[1]))
        elif tag == "img":
            assert {"width", "height", "alt"} <= attrs.keys(), (self.path, attrs)
            self.links.append(attrs["src"])
        elif tag == "title" or (tag == "script" and attrs.get("type") == "application/ld+json"):
            self.capture = tag

    def handle_data(self, data):
        if self.capture == "title":
            self.title += data
        elif self.capture == "script":
            json.loads(data)

    def handle_endtag(self, tag):
        if self.capture == tag:
            self.capture = None

    def check(self, pages):
        assert self.title.strip() and self.headings.count(1) == 1, self.path
        for previous, current in zip([0] + self.headings, self.headings):
            assert current <= previous + 1, (self.path, previous, current)
        for key in ("description", "og:title", "og:description", "og:image",
                    "twitter:card", "twitter:title", "twitter:description", "twitter:image"):
            assert self.meta.get(key), (self.path, key)
        for key in ("canonical", "og:url"):
            assert self.meta[key].rstrip("/") == (SITE + self.path).rstrip("/"), (self.path, key)
        for href in self.links:
            if not href.startswith(("/", "#")):
                continue
            url = urlsplit(href)
            target = url.path or self.path
            if target in pages:
                if url.fragment:
                    assert {url.fragment, unquote(url.fragment)} & pages[target].ids, (self.path, href)
            else:
                assert (ROOT / target[1:]).is_file(), (self.path, href)


def main():
    assert f"Sitemap: {SITE}/sitemap.xml" in (ROOT / "robots.txt").read_text()
    pages = {}
    for loc in ET.parse(ROOT / "sitemap.xml").iterfind(".//{*}loc"):
        assert loc.text.startswith(SITE + "/"), loc.text
        path = loc.text[len(SITE):]
        assert path not in pages, path
        pages[path] = Page(path)
    exported = {"/" + file.relative_to(ROOT).with_suffix("").as_posix()
                for file in ROOT.rglob("*.html") if file.name not in ("404.html", "_not-found.html")}
    assert exported == (pages.keys() - {"/"}) | {"/index"}, exported ^ pages.keys()
    for page in pages.values():
        page.check(pages)
    print(f"Checked {len(pages)} exported pages")


if __name__ == "__main__":
    main()
