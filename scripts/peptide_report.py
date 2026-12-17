"""Rebuild the frozen report, chart data and publication graphics offline."""
import csv
import hashlib
import json
import subprocess
import tempfile
from collections import Counter
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

for family in ("Sans", "Serif"):
    for weight in ("Regular", "Bold"):
        name = f"Liberation{family}-{weight}"
        pdfmetrics.registerFont(TTFont(name, f"/usr/share/fonts/truetype/liberation/{name}.ttf"))

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public/data/trial-cohort/2026-12-16"
OUT = ROOT / "public/reports/2026"
URL = "americanpeptide.org/reports/peptide-research-2026"
source = (DATA / "cohort.json").read_bytes()
digest = hashlib.sha256(source).hexdigest()
assert digest == json.loads((DATA / "manifest.json").read_bytes())["sha256"]["cohort.json"]
rows = json.loads(source)
assert len(rows) == len({r["nct_id"] for r in rows}) == 899
years = Counter(r["first_posted"][:4] for r in rows if r["first_posted"][5:] <= "12-16")
compounds = Counter(t.capitalize() for r in rows for t in set(r["compounds"]))
phases = Counter(" / ".join(r["phases"]).replace("EARLY_PHASE1", "Early phase 1").replace("PHASE", "Phase ").replace("NA", "Not applicable") for r in rows)
conditions = Counter(t.split(" ", 1)[1] for r in rows for t in set(r["mesh_conditions"]))
assert (years["2025"], years["2026"]) == (130, 175)
assert sum(bool(set(r["compounds"]) & {"semaglutide", "tirzepatide"}) for r in rows) == 753
assert sum(not r["mesh_conditions"] for r in rows) == 71
benchmark = json.loads((OUT / "benchmark.json").read_bytes())
annual = [r for r in benchmark if r["through"] == "12-16"]
assert [r["registry"] for r in annual[-2:]] == [30405, 39903]
charts = [
    ("share", "Share", "Cohort studies per 10,000 postings", "All interventional first postings · January 1 through December 16 each year",
     [(str(r["year"]), r["per_10000"]) for r in annual]),
    ("years", "Year", "Studies first posted by year", "January 1 through December 16 each year · Five selected peptide names",
     [(str(y), years[str(y)]) for y in range(2020, 2027)]),
    ("compounds", "Compound", "Studies by compound", "All 899 studies · 24 studies name multiple compounds · Comparators count",
     compounds.most_common()),
    ("phases", "Phase", "Studies by registered phase", "All 899 studies · Each combined phase stays in one group",
     phases.most_common()),
    ("conditions", "Condition", "Most frequent condition tags", "Top six MeSH tags · 828 studies have tags · A study can have several",
     conditions.most_common(6)),
]
OUT.mkdir(parents=True, exist_ok=True)
with (OUT / "figures.csv").open("w", newline="") as f:
    writer = csv.writer(f, lineterminator="\n")
    writer.writerow(["figure", "label", "value", "unit", "scope"])
    for key, _, _, scope, values in charts:
        unit = "studies per 10,000 interventional first postings" if key == "share" else "studies"
        writer.writerows([key, label, count, unit, scope] for label, count in values)
(OUT / "figures.json").write_text(json.dumps(dict(sha256=digest, charts=[
    dict(key=k, label=l, title=t, scope=s, bars=[dict(label=x, count=n) for x,n in values])
    for k,l,t,s,values in charts]), indent=2, ensure_ascii=False) + "\n")

navy, teal, muted, pale = "#122941", "#066e6b", "#43586b", "#e6eff3"


def text(x, y, value, size=11, font="LiberationSans-Regular", color=navy, right=False):
    c.setFillColor(HexColor(color))
    c.setFont(font, size)
    (c.drawRightString if right else c.drawString)(x, y, str(value))


def bar(x, y, w, h, color):
    c.setFillColor(HexColor(color))
    c.rect(x, y, w, h, fill=1, stroke=0)


def figure(chart):
    key, _, title, scope, values = chart
    text(44, 416, "AMERICAN PEPTIDE PROJECT    /    RESEARCH 2026", 11, "LiberationSans-Bold", teal)
    text(44, 363, title, 34, "LiberationSerif-Bold")
    text(44, 335, scope, 15, color=muted)
    step = 240 / len(values)
    for i, (name, count) in enumerate(values):
        y = 318 - (i + .65) * step
        text(44, y, name, 14)
        bar(240, y-2, 438, 14, pale)
        bar(240, y-2, 438*count/max(n for _, n in values), 14, navy if key in ("years", "share") and name!="2026" else teal)
        text(736, y, count, 15, "LiberationSans-Bold", right=True)
    bar(44, 67, 692, 1, pale)
    text(44, 43, "ClinicalTrials.gov   /   Five-name interventional cohort   /   16 December 2026", 12, color=muted)
    text(44, 23, URL, 12, "LiberationSans-Bold", teal)
    text(736, 23, "CC BY 4.0", 11, right=True)
    c.showPage()


with tempfile.TemporaryDirectory() as tmp:
    for chart in charts:
        path = Path(tmp) / "chart.pdf"
        c = Canvas(str(path), pagesize=(780, 460), invariant=True)
        figure(chart)
        c.save()
        subprocess.run(["pdftoppm", "-singlefile", "-png", "-r", "216", path, OUT / chart[0]], check=True)

c = Canvas(str(OUT / "press-brief.pdf"), pagesize=(612, 792), invariant=True)
c.setTitle("Peptide research 2026 | Five interventions on ClinicalTrials.gov")
c.setAuthor("American Peptide Project")
bar(0, 782, 612, 10, teal)
text(46, 742, "AMERICAN PEPTIDE PROJECT    /    RESEARCH BRIEF", 10, "LiberationSans-Bold", teal)
text(566, 742, "16 DECEMBER 2026", 10, right=True)
text(46, 685, "Peptide research 2026", 39, "LiberationSerif-Bold")
text(46, 655, "Five interventions on ClinicalTrials.gov", 19, "LiberationSerif-Regular", muted)
bar(46, 536, 520, 93, pale)
for x, num, label in [(64,"42.76","2025 per 10,000"), (230,"43.86","2026 per 10,000"), (395,"+2.6%","Relative change in share")]:
    text(x, 580, num, 28, "LiberationSans-Bold", teal)
    text(x, 555, label)
text(46, 504, "Cohort studies per 10,000 interventional first postings", 17, "LiberationSerif-Bold")
text(46, 482, "January 1 through December 16 each year · ClinicalTrials.gov", 11, color=muted)
for i, (year, n) in enumerate(charts[0][-1]):
    y = 454 - i*22
    text(46, y, year)
    bar(100, y, 410, 10, pale)
    bar(100, y, 410*n/43.86, 10, teal if year=="2026" else navy)
    text(566, y, n, 11, "LiberationSans-Bold", right=True)
text(46, 286, "More postings, a small change in share", 18, "LiberationSerif-Bold")
for i,line in enumerate([
    "First postings in this cohort rose from 130 to 175 (+34.6%). All interventional postings rose",
    "from 30,405 to 39,903 (+31.2%). The cohort gained 1.10 studies per 10,000 postings.",
    "At the June cutoff its share was lower than in 2025. By September it was nearly level.",
    "",
    "Of the 175 studies, 174 named semaglutide or tirzepatide. The other search names were",
    "teriparatide, tesamorelin and bremelanotide. Comparators count. Brand-only records can",
    "be missed. These figures describe public registration activity for five selected names.",
    "They cannot establish trial starts, treatment effects or industry-wide growth.",
]):
    text(46, 263-i*16, line, 11.5)
bar(46, 119, 520, 1, pale)
text(46, 96, "Source   ClinicalTrials.gov, retrieved 16 December 2026 · American Peptide Project · CC BY 4.0", 10, color=muted)
for y, link in [(72, URL), (51, "americanpeptide.org/data/trial-cohort")]:
    text(46, y, link, 11, "LiberationSans-Bold", teal)
    c.linkURL("https://" + link, (46,y-3,340,y+12))
c.save()
