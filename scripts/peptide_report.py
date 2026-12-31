"""Rebuild the frozen report, chart data and publication graphics offline."""
import argparse
import csv
import hashlib
import json
import subprocess
import tempfile
from collections import Counter
from datetime import date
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
URL = "americanpeptide.org/reports/peptide-research-2026"
MONTHS = "January February March April May June July August September October November December".split()


def long_date(value):
    parsed = date.fromisoformat(value)
    return f"{parsed.day} {MONTHS[parsed.month - 1]} {parsed.year}"


def through_label(cutoff):
    month, day = cutoff.split("-")
    return f"{MONTHS[int(month) - 1]} {int(day)}"


def pct(new, old):
    return round((new / old - 1) * 100, 1)


def signed_pct(value):
    return f"{value:+.1f}%"


def load_edition(cohort_date, out, cutoff):
    data = ROOT / "public/data/trial-cohort" / cohort_date
    source = (data / "cohort.json").read_bytes()
    digest = hashlib.sha256(source).hexdigest()
    manifest = json.loads((data / "manifest.json").read_bytes())
    assert digest == manifest["sha256"]["cohort.json"]
    rows = json.loads(source)
    assert len(rows) == len({r["nct_id"] for r in rows})
    summary = json.loads((data / "summary.json").read_bytes())
    years = Counter(r["first_posted"][:4] for r in rows if r["first_posted"][5:] <= cutoff)
    compounds = Counter(t.capitalize() for r in rows for t in set(r["compounds"]))
    phases = Counter(" / ".join(r["phases"]).replace("EARLY_PHASE1", "Early phase 1").replace("PHASE", "Phase ").replace("NA", "Not applicable") for r in rows)
    conditions = Counter(t.split(" ", 1)[1] for r in rows for t in set(r["mesh_conditions"]))
    benchmark = json.loads((out / "benchmark.json").read_bytes())
    annual = [r for r in benchmark if r["through"] == cutoff]
    return dict(data=data, out=out, digest=digest, rows=rows, summary=summary, years=years,
                compounds=compounds, phases=phases, conditions=conditions, benchmark=benchmark,
                annual=annual, cutoff=cutoff, retrieved=manifest["version"],
                retrieved_long=long_date(manifest["retrieved_at"][:10]),
                registry_day=long_date(manifest["registry"]["dataTimestamp"][:10]),
                through=through_label(cutoff), total=manifest["total"],
                screened=manifest["row_count"])


def charts_for(edition):
    n = edition["screened"]
    tagged = n - edition["summary"]["missing_mesh"]
    window = f"January 1 through {edition['through']} each year"
    return [
        ("share", "Share", "Cohort studies per 10,000 postings",
         f"All interventional first postings · {window}",
         [(str(r["year"]), r["per_10000"]) for r in edition["annual"]]),
        ("years", "Year", "Studies first posted by year",
         f"{window} · Five selected peptide names",
         [(str(y), edition["years"][str(y)]) for y in range(2020, 2027)]),
        ("compounds", "Compound", "Studies by compound",
         f"All {n} studies · {edition['summary']['multiple_compounds']} studies name multiple compounds · Comparators count",
         edition["compounds"].most_common()),
        ("phases", "Phase", "Studies by registered phase",
         f"All {n} studies · Each combined phase stays in one group",
         edition["phases"].most_common()),
        ("conditions", "Condition", "Most frequent condition tags",
         f"Top six MeSH tags · {tagged} studies have tags · A study can have several",
         edition["conditions"].most_common(6)),
    ]


navy, teal, muted, pale = "#122941", "#066e6b", "#43586b", "#e6eff3"


def text(c, x, y, value, size=11, font="LiberationSans-Regular", color=navy, right=False):
    c.setFillColor(HexColor(color))
    c.setFont(font, size)
    (c.drawRightString if right else c.drawString)(x, y, str(value))


def bar(c, x, y, w, h, color):
    c.setFillColor(HexColor(color))
    c.rect(x, y, w, h, fill=1, stroke=0)


def figure(c, chart, retrieved_long):
    key, _, title, scope, values = chart
    text(c, 44, 416, "AMERICAN PEPTIDE PROJECT    /    RESEARCH 2026", 11, "LiberationSans-Bold", teal)
    text(c, 44, 363, title, 34, "LiberationSerif-Bold")
    text(c, 44, 335, scope, 15, color=muted)
    step = 240 / len(values)
    peak = max(n for _, n in values)
    for i, (name, count) in enumerate(values):
        y = 318 - (i + .65) * step
        text(c, 44, y, name, 14)
        bar(c, 240, y-2, 438, 14, pale)
        bar(c, 240, y-2, 438*count/peak, 14, navy if key in ("years", "share") and name != "2026" else teal)
        text(c, 736, y, count, 15, "LiberationSans-Bold", right=True)
    bar(c, 44, 67, 692, 1, pale)
    text(c, 44, 43, f"ClinicalTrials.gov   /   Five-name interventional cohort   /   {retrieved_long}", 12, color=muted)
    text(c, 44, 23, URL, 12, "LiberationSans-Bold", teal)
    text(c, 736, 23, "CC BY 4.0", 11, right=True)
    c.showPage()


def wrap_lines(previous, current, edition):
    cohort_growth = pct(current["cohort"], previous["cohort"])
    registry_growth = pct(current["registry"], previous["registry"])
    share_growth = pct(current["cohort"] / current["registry"], previous["cohort"] / previous["registry"])
    named = current["semaglutide_without_tirzepatide"] + current["tirzepatide_without_semaglutide"] + current["both"]
    share_delta = round(current["per_10000"] - previous["per_10000"], 2)
    windows = [r for r in edition["benchmark"] if r["year"] in (2025, 2026) and r["through"] != edition["cutoff"]]
    june_2025 = next(r for r in windows if r["year"] == 2025 and r["through"] == "06-30")
    june_2026 = next(r for r in windows if r["year"] == 2026 and r["through"] == "06-30")
    sept_2025 = next(r for r in windows if r["year"] == 2025 and r["through"] == "09-30")
    sept_2026 = next(r for r in windows if r["year"] == 2026 and r["through"] == "09-30")
    june = "lower than in 2025" if june_2026["per_10000"] < june_2025["per_10000"] else "not lower than in 2025"
    sept_gap = abs(sept_2026["per_10000"] - sept_2025["per_10000"])
    sept = "nearly level" if sept_gap < 1 else "still apart"
    return [
        f"First postings in this cohort rose from {previous['cohort']} to {current['cohort']} ({signed_pct(cohort_growth)}). All interventional postings rose",
        f"from {previous['registry']:,} to {current['registry']:,} ({signed_pct(registry_growth)}). The cohort gained {share_delta:.2f} studies per 10,000 postings.",
        f"At the June cutoff its share was {june}. By September it was {sept}.",
        "",
        f"Of the {current['cohort']} studies, {named} named semaglutide or tirzepatide. The other search names were",
        "teriparatide, tesamorelin and bremelanotide. Comparators count. Brand-only records can",
        "be missed. These figures describe public registration activity for five selected names.",
        "They cannot establish trial starts, treatment effects or industry-wide growth.",
    ], share_growth


def build(edition):
    out = edition["out"]
    charts = charts_for(edition)
    previous, current = edition["annual"][-2:]
    lines, share_growth = wrap_lines(previous, current, edition)
    out.mkdir(parents=True, exist_ok=True)
    with (out / "figures.csv").open("w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(["figure", "label", "value", "unit", "scope"])
        for key, _, _, scope, values in charts:
            unit = "studies per 10,000 interventional first postings" if key == "share" else "studies"
            writer.writerows([key, label, count, unit, scope] for label, count in values)
    (out / "figures.json").write_text(json.dumps(dict(sha256=edition["digest"], charts=[
        dict(key=k, label=l, title=t, scope=s, bars=[dict(label=x, count=n) for x, n in values])
        for k, l, t, s, values in charts]), indent=2, ensure_ascii=False) + "\n")

    with tempfile.TemporaryDirectory() as tmp:
        for chart in charts:
            path = Path(tmp) / "chart.pdf"
            canvas = Canvas(str(path), pagesize=(780, 460), invariant=True)
            figure(canvas, chart, edition["retrieved_long"])
            canvas.save()
            subprocess.run(["pdftoppm", "-singlefile", "-png", "-r", "216", path, out / chart[0]], check=True)

    canvas = Canvas(str(out / "press-brief.pdf"), pagesize=(612, 792), invariant=True)
    canvas.setTitle("Peptide research 2026 | Five interventions on ClinicalTrials.gov")
    canvas.setAuthor("American Peptide Project")
    bar(canvas, 0, 782, 612, 10, teal)
    text(canvas, 46, 742, "AMERICAN PEPTIDE PROJECT    /    RESEARCH BRIEF", 10, "LiberationSans-Bold", teal)
    text(canvas, 566, 742, edition["retrieved_long"].upper(), 10, right=True)
    text(canvas, 46, 685, "Peptide research 2026", 39, "LiberationSerif-Bold")
    text(canvas, 46, 655, "Five interventions on ClinicalTrials.gov", 19, "LiberationSerif-Regular", muted)
    bar(canvas, 46, 536, 520, 93, pale)
    share_label = signed_pct(share_growth) if share_growth else "0.0%"
    for x, num, label in [
        (64, f"{previous['per_10000']:.2f}", "2025 per 10,000"),
        (230, f"{current['per_10000']:.2f}", "2026 per 10,000"),
        (395, share_label, "Relative change in share"),
    ]:
        text(canvas, x, 580, num, 28, "LiberationSans-Bold", teal)
        text(canvas, x, 555, label)
    text(canvas, 46, 504, "Cohort studies per 10,000 interventional first postings", 17, "LiberationSerif-Bold")
    text(canvas, 46, 482, f"January 1 through {edition['through']} each year · ClinicalTrials.gov", 11, color=muted)
    peak = max(n for _, n in charts[0][-1])
    for i, (year, n) in enumerate(charts[0][-1]):
        y = 454 - i * 22
        text(canvas, 46, y, year)
        bar(canvas, 100, y, 410, 10, pale)
        bar(canvas, 100, y, 410 * n / peak, 10, teal if year == "2026" else navy)
        text(canvas, 566, y, n, 11, "LiberationSans-Bold", right=True)
    heading = "More postings, a small change in share" if abs(share_growth) < 10 else "More postings, and a change in share"
    text(canvas, 46, 286, heading, 18, "LiberationSerif-Bold")
    for i, line in enumerate(lines):
        text(canvas, 46, 263 - i * 16, line, 11.5)
    bar(canvas, 46, 119, 520, 1, pale)
    text(canvas, 46, 96, f"Source   ClinicalTrials.gov, retrieved {edition['retrieved_long']} · American Peptide Project · CC BY 4.0", 10, color=muted)
    for y, link in [(72, URL), (51, "americanpeptide.org/data/trial-cohort")]:
        text(canvas, 46, y, link, 11, "LiberationSans-Bold", teal)
        canvas.linkURL("https://" + link, (46, y - 3, 340, y + 12))
    canvas.save()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cohort", default="2026-12-16")
    parser.add_argument("--out", type=Path)
    parser.add_argument("--cutoff", default="12-16")
    parser.add_argument("--rebuild-published", action="store_true",
                        help="Allow rewriting the published December 16 graphics")
    args = parser.parse_args()
    out = args.out or (ROOT / "public/reports/2026" if args.cohort == "2026-12-16" else ROOT / "public/reports/2026-12-31")
    if out.resolve() == (ROOT / "public/reports/2026").resolve() and not args.rebuild_published:
        parser.error("Refusing to rewrite the published December 16 edition")
    build(load_edition(args.cohort, out, args.cutoff))
