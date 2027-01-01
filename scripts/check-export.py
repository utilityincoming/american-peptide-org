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
# Pages that repeat another page's text. They name it as canonical and stay out of the sitemap.
ALIASES = {"/standards/evidence-tier/v0.1": "/standards/evidence-tier/0.1.1"}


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
            assert self.meta[key].rstrip("/") == (SITE + ALIASES.get(self.path, self.path)).rstrip("/"), (self.path, key)
        for prefix in ("og", "twitter"):
            self.check_preview(prefix)
        if self.meta["og:type"] == "article":
            articles = [item for item in self.structured_data if item.get("@type") in ("TechArticle", "NewsArticle")]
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


def check_cohort_files(directory):
    from trial_cohort import analyze, LISTS
    from csv import DictReader

    manifest = json.loads((directory / "manifest.json").read_bytes())
    source = json.loads((directory / "source.json").read_bytes())
    assert directory.name == manifest["version"] == source["retrieved_at"][:10]
    assert all(manifest[k] == v for k, v in source.items() if k != "studies")
    assert set(manifest["sha256"]) == {
        "cohort.csv", "cohort.json", "cohort.parquet", "screening.json", "source.json", "summary.json"}
    for name, checksum in manifest["sha256"].items():
        assert hashlib.sha256((directory / name).read_bytes()).hexdigest() == checksum, name
    rows, decisions, summary = analyze(source)
    assert len(rows) == manifest["row_count"]
    assert rows == json.loads((directory / "cohort.json").read_bytes())
    assert decisions == json.loads((directory / "screening.json").read_bytes())
    assert summary == json.loads((directory / "summary.json").read_bytes())
    with (directory / "cohort.csv").open(encoding="utf8", newline="") as stream:
        assert rows == [{k: json.loads(v) if k in LISTS else v for k, v in row.items()}
                        for row in DictReader(stream)]
    print(f"Replayed screening for {len(decisions)} registry records and verified {len(rows)} studies")
    return manifest


def check_cohort(datasets, records):
    directories = sorted(path for path in (ROOT / "data/trial-cohort").iterdir() if path.is_dir())
    current, = [item for item in datasets.values() if item["url"] == SITE + "/data/trial-cohort"]
    manifests = []
    for directory in directories:
        manifest = check_cohort_files(directory)
        identifier = f"{SITE}/data/trial-cohort/{directory.name}/cohort.json"
        item = datasets.pop(identifier)
        expected_url = SITE + "/data/trial-cohort" if directory.name == current["version"] else f"{SITE}/data/trial-cohort/{directory.name}"
        assert item["url"] == expected_url and item["version"] == directory.name
        assert {d["contentUrl"]: d["sha256"] for d in item["distribution"]} == {
            f"{SITE}/data/trial-cohort/{directory.name}/{name}": digest
            for name, digest in manifest["sha256"].items() if name.startswith("cohort.")}
        ref = json.loads((records / f"trial-cohort--{directory.name}.json").read_bytes())
        assert ref["url"] == identifier and ref["version"] == directory.name
        assert ref["types"]["resourceTypeGeneral"] == "Dataset"
        manifests.append(f"{SITE}/data/trial-cohort/{directory.name}/manifest.json")
    return manifests


def check_report(edition, report_dir, cohort_date, cutoff, expected):
    from collections import Counter
    import csv

    directory = ROOT / report_dir
    cohort = (ROOT / f"data/trial-cohort/{cohort_date}/cohort.json").read_bytes()
    figures = json.loads((directory / "figures.json").read_bytes())
    assert figures["sha256"] == hashlib.sha256(cohort).hexdigest()
    rows = json.loads(cohort)
    counts = Counter(r["first_posted"][:4] for r in rows if r["first_posted"][5:] <= cutoff)
    assert (counts["2025"], counts["2026"]) == expected["years"]
    assert sum(bool({"semaglutide", "tirzepatide"}.intersection(r["compounds"])) for r in rows) == expected["named"]
    summary = json.loads((ROOT / f"data/trial-cohort/{cohort_date}/summary.json").read_bytes())
    from report_kit import contents, NAME
    from zipfile import ZipFile
    with ZipFile(directory / NAME) as archive:
        payloads = contents(directory)
        assert sorted(archive.namelist()) == sorted(payloads)
        for name, payload in payloads.items():
            assert archive.read(name) == payload, name
    from report_benchmark import EDITIONS, calculate
    source = json.loads((directory / "registry-counts.json").read_bytes())
    assert source["registry"] == json.loads((ROOT / f"data/trial-cohort/{cohort_date}/manifest.json").read_bytes())["registry"]
    periods = calculate(source, rows, EDITIONS[edition])
    assert periods == json.loads((directory / "benchmark.json").read_bytes())
    with (directory / "benchmark.csv").open() as f:
        assert list(csv.DictReader(f)) == [{k: str(v) for k,v in r.items()} for r in periods]
    annual = [r for r in periods if r["through"] == cutoff]
    assert [r["registry"] for r in annual[-2:]] == expected["registry"]
    assert [(r["semaglutide_without_tirzepatide"], r["tirzepatide_without_semaglutide"],
             r["both"], r["neither"], r["phase_2_only"], r["phase_3_only"]) for r in annual[-2:]] == expected["mix"]
    assert [r["per_10000"] for r in periods[-8:]] == expected["shares"]
    previous, current = annual[-2:]
    growth = [current[k] / previous[k] for k in ("cohort", "registry")]
    assert [round((x - 1) * 100, 1) for x in [*growth, growth[0] / growth[1]]] == expected["growth"]
    assert all(sum(r[k] for k in ("semaglutide_without_tirzepatide", "tirzepatide_without_semaglutide",
                                  "both", "neither")) == r["cohort"] for r in periods)
    charts = {
        "share": {str(r["year"]): r["per_10000"] for r in annual},
        "years": {str(y): counts[str(y)] for y in range(2020, 2027)},
        "compounds": {k.capitalize(): v for k, v in summary["by_compound"].items()},
        "conditions": {k.split(" ", 1)[1]: v for k, v in Counter(summary["by_mesh_condition"]).most_common(6)},
        "phases": {k.replace("EARLY_PHASE1", "Early phase 1").replace("PHASE", "Phase ")
                   .replace("NA", "Not applicable").replace("/", " / "): v for k, v in summary["by_phase"].items()},
    }
    with (directory / "figures.csv").open(encoding="utf8") as stream:
        data = list(csv.DictReader(stream))
    for chart in figures["charts"]:
        key = chart["key"]
        bars = {item["label"]: item["count"] for item in chart["bars"]}
        unit = "studies per 10,000 interventional first postings" if key == "share" else "studies"
        chart_rows = [r for r in data if r["figure"] == key]
        assert len(chart_rows) == len(bars)
        assert all(r["unit"] == unit and r["scope"] == chart["scope"] for r in chart_rows)
        assert bars == charts.pop(key) == {r["label"]: float(r["value"]) for r in chart_rows}
        assert (directory / f"{key}.png").read_bytes().startswith(b"\x89PNG")
    assert not charts and (directory / "press-brief.pdf").read_bytes().startswith(b"%PDF")


def check_distribution(pages):
    records = ROOT / "cite/records"
    dates = [item["date"] for item in json.loads((ROOT / "data/snapshots.json").read_text())["snapshots"]]
    feed = ET.parse(records / "releases.xml")
    entries = feed.findall("{*}entry")
    catalog = json.loads((records / "catalog.json").read_text())["dataset"]
    datasets = {d["identifier"]: d for d in catalog}
    assert len(datasets) == len(catalog)
    cohorts = check_cohort(datasets, records)
    expected = [f"{SITE}/data/{date}/manifest.json" for date in dates] + cohorts
    assert sorted(e.findtext("{*}id") for e in entries) == sorted(expected)
    timestamps = [e.findtext("{*}updated") for e in entries]
    assert timestamps == sorted(timestamps, reverse=True)
    assert feed.findtext("{*}updated") == timestamps[0]
    for entry in entries:
        link = urlsplit(entry.find("{*}link").attrib["href"])
        assert link.path in pages
        assert not link.fragment or link.fragment in pages[link.path].ids
        assert entry.find("{*}link[@rel='enclosure']").attrib["href"] == entry.findtext("{*}id")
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
    for path, canonical in ALIASES.items():
        assert path not in pages and canonical in pages, path
        pages[path] = Page(path)
    exported = {"/" + file.relative_to(ROOT).with_suffix("").as_posix()
                for file in ROOT.rglob("*.html") if file.name not in ("404.html", "_not-found.html")}
    assert exported == (pages.keys() - {"/"}) | {"/index"}, exported ^ pages.keys()
    check_report("2026-12-16", "reports/2026", "2026-12-16", "12-16", {
        "years": (130, 175), "named": 753, "registry": [30405, 39903],
        "mix": [(76, 45, 6, 3, 36, 28), (107, 60, 7, 1, 54, 28)],
        "shares": [43.28, 39.85, 41.99, 42.76, 36.59, 40.04, 43.22, 43.86],
        "growth": [34.6, 31.2, 2.6],
    })
    check_report("2026-12-31", "reports/2026-12-31", "2027-01-01", "12-31", {
        "years": (138, 178), "named": 756, "registry": [31891, 41030],
        "mix": [(79, 49, 7, 3, 37, 31), (109, 61, 7, 1, 55, 28)],
        "shares": [43.28, 39.85, 41.99, 43.27, 36.59, 40.04, 43.23, 43.38],
        "growth": [29.0, 28.7, 0.3],
    })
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
