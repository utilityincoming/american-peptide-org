"""Check the static Next.js publication with only the Python standard library."""

import hashlib
import json
import struct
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
        self.title_count = 0
        self.structured_data = []
        self.capture = None
        self.feed((ROOT / ((path[1:] or "index") + ".html")).read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("img", "source") and attrs.get("srcset"):
            self.links.extend(item.split()[0] for item in attrs["srcset"].split(","))
        if tag == "link" and attrs.get("rel") in ("icon", "apple-touch-icon", "manifest"):
            self.links.append(attrs["href"])
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "a":
            self.links.append(attrs["href"])
            if attrs.get("target") == "_blank":
                assert {"noopener", "noreferrer"} <= set(attrs.get("rel", "").split()), (self.path, attrs)
        elif tag == "meta":
            self.meta[attrs.get("property", attrs.get("name"))] = attrs.get("content")
        elif tag == "link" and attrs.get("rel") == "canonical":
            assert "canonical" not in self.meta, self.path
            self.meta["canonical"] = attrs["href"]
        elif tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            self.headings.append(int(tag[1]))
        elif tag == "img":
            assert {"width", "height", "alt"} <= attrs.keys(), (self.path, attrs)
            self.links.append(attrs["src"])
        elif tag == "title" or (tag == "script" and attrs.get("type") == "application/ld+json"):
            if tag == "title":
                self.title_count += 1
            self.capture = tag

    def handle_data(self, data):
        if self.capture == "title":
            self.title += data
        elif self.capture == "script":
            self.structured_data.append(json.loads(data))

    def handle_endtag(self, tag):
        if self.capture == tag:
            self.capture = None

    def check_preview(self, prefix):
        key = prefix + ":image"
        image = self.meta[key]
        assert image.startswith(SITE + "/"), (self.path, image)
        assert self.meta[key + ":alt"].strip(), (self.path, key)
        assert self.meta[key + ":type"] == "image/png", (self.path, key)
        # The default Next.js image is extensionless and includes a cache query.
        file = ROOT / urlsplit(image).path[1:]
        with file.open("rb") as stream:
            assert stream.read(16) == b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR", file
            size = struct.unpack(">II", stream.read(8))
        assert size == (int(self.meta[key + ":width"]), int(self.meta[key + ":height"])), file

    def check(self, pages, *, error=False):
        assert self.title_count == 1 and self.title.strip(), self.path
        assert self.headings.count(1) == 1, self.path
        for previous, current in zip([0] + self.headings, self.headings):
            assert current <= previous + 1, (self.path, previous, current)
        self.check_links(pages)
        noindex = "noindex" in self.meta.get("robots", "").lower()
        if error:
            assert noindex and "canonical" not in self.meta, self.path
            return
        assert not noindex, self.path
        for key in ("description", "og:title", "og:description", "og:image",
                    "twitter:card", "twitter:title", "twitter:description", "twitter:image"):
            assert self.meta.get(key), (self.path, key)
        for key in ("canonical", "og:url"):
            assert self.meta[key].rstrip("/") == (SITE + self.path).rstrip("/"), (self.path, key)
        for prefix in ("og", "twitter"):
            self.check_preview(prefix)
        if self.meta["og:type"] == "article":
            articles = [item for item in self.structured_data if item.get("@type") == "TechArticle"]
            assert len(articles) == 1, self.path
            article = articles[0]
            assert article["url"] == self.meta["canonical"] and article["headline"], self.path
            assert article["image"].startswith(SITE + "/"), self.path
            assert (ROOT / urlsplit(article["image"]).path[1:]).is_file(), self.path

    def check_links(self, pages):
        for href in self.links:
            if not href.startswith(("/", "#")):
                continue
            url = urlsplit(href)
            target = url.path or self.path
            page = self if target == self.path else pages.get(target)
            if page is not None:
                if url.fragment:
                    assert {url.fragment, unquote(url.fragment)} & page.ids, (self.path, href)
            else:
                assert (ROOT / target[1:]).is_file(), (self.path, href)


def check_distribution(pages):
    records = ROOT / "cite/records"
    dates = [item["date"] for item in json.loads((ROOT / "data/snapshots.json").read_text())["snapshots"]]
    feed = ET.parse(records / "releases.xml")
    entries = feed.findall("{*}entry")
    assert [e.findtext("{*}id") for e in entries] == [
        f"{SITE}/data/{date}/manifest.json" for date in reversed(dates)]
    for entry in entries:
        link = urlsplit(entry.find("{*}link").attrib["href"])
        assert link.fragment in pages[link.path].ids

    catalog = json.loads((records / "catalog.json").read_text())["dataset"]
    datasets = {d["identifier"]: d for d in catalog}
    assert len(datasets) == len(catalog)
    for date in dates:
        figure = ET.parse(records / f"coverage-{date}.svg")
        assert date in figure.findtext("{*}title")
        manifest = json.loads((ROOT / f"data/{date}/manifest.json").read_text())
        for table in manifest:
            url = SITE + table["files"]["json"]["url"]
            item = datasets.pop(url)
            assert item["version"] == table["snapshot"] == date
            assert item["license"] == table["license"]
            assert {d["contentUrl"]: d["sha256"] for d in item["distribution"]} == {
                SITE + f["url"]: f["sha256"] for f in table["files"].values()}
            for file in table["files"].values():
                content = (ROOT / file["url"].lstrip("/")).read_bytes()
                assert hashlib.sha256(content).hexdigest() == file["sha256"], file["url"]
            reference, = records.glob(f"data-{table['id']}--*--{date}.json")
            metadata = json.loads(reference.read_text())
            assert metadata["url"] == url and metadata["version"] == date
            assert metadata["relatedIdentifiers"][-1]["relatedIdentifier"] == f"{SITE}/data/{date}/manifest.json"
    assert not datasets

    keys = pages["/cite"].ids & {p.stem for p in records.glob("*.json")}
    assert keys and keys == {p.stem for p in records.glob("*.json") if p.name != "catalog.json"}
    for ext in ("ris", "bib"):
        library = (records / f"library.{ext}").read_text()
        assert library.count("TY  - " if ext == "ris" else "@") == len(keys)
        for key in keys:
            individual = (records / f"{key}.{ext}").read_text()
            assert library.count(individual) == 1, key
            assert json.loads((records / f"{key}.json").read_text())["url"] in individual
    print(f"Checked {len(keys)} citations, {len(catalog)} datasets and {len(entries)} release entries")


def main():
    assert f"Sitemap: {SITE}/sitemap.xml" in (ROOT / "robots.txt").read_text()
    manifest = json.loads((ROOT / "site.webmanifest").read_text())
    for icon in manifest["icons"]:
        assert (ROOT / icon["src"].lstrip("/")).is_file(), icon
    pages = {}
    for loc in ET.parse(ROOT / "sitemap.xml").iterfind(".//{*}loc"):
        assert loc.text.startswith(SITE + "/"), loc.text
        path = loc.text[len(SITE):]
        assert path not in pages, path
        pages[path] = Page(path)
    exported = {"/" + file.relative_to(ROOT).with_suffix("").as_posix()
                for file in ROOT.rglob("*.html") if file.name not in ("404.html", "_not-found.html")}
    assert exported == (pages.keys() - {"/"}) | {"/index"}, exported ^ pages.keys()
    check_distribution(pages)
    for page in pages.values():
        page.check(pages)
    assert len({page.title for page in pages.values()}) == len(pages), "Duplicate titles"
    for path in ("/404", "/_not-found"):
        assert path not in pages, path
        Page(path).check(pages, error=True)
    print(f"Checked {len(pages)} exported pages, social previews and 404 metadata")


if __name__ == "__main__":
    main()
