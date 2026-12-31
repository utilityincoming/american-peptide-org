"""Freeze matched ClinicalTrials.gov counts or recompute the benchmark offline."""
import argparse
import csv
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode

from trial_cohort import API, get

ROOT = Path(__file__).resolve().parents[1]
# Each edition keeps its own frozen denominators. December 16 stays published.
EDITIONS = {
    "2026-12-16": {
        "cohort": "2026-12-16",
        "out": ROOT / "public/reports/2026",
        "cutoffs": ("06-30", "09-30", "11-30", "12-16"),
        "intervals": (("07-01", "09-30"), ("10-01", "11-30"), ("12-01", "12-16")),
        "prior_years_through": "12-16",
    },
    "2026-12-31": {
        "cohort": None,  # filled from --cohort after the freeze date is known
        "out": ROOT / "public/reports/2026-12-31",
        "cutoffs": ("06-30", "09-30", "11-30", "12-31"),
        "intervals": (("07-01", "09-30"), ("10-01", "11-30"), ("12-01", "12-31")),
        "prior_years_through": "12-31",
    },
}


def query(start, end):
    return "/studies?" + urlencode({
        "filter.advanced": f"AREA[StudyType]INTERVENTIONAL AND AREA[StudyFirstPostDate]RANGE[{start}, {end}]",
        "fields": "NCTId,StudyFirstPostDate", "countTotal": "true", "pageSize": 1,
    })


def freeze(edition, data):
    version = get("/version")
    if version != json.loads((data / "manifest.json").read_bytes())["registry"]:
        raise ValueError("Registry has changed. Retain the original denominators.")
    counts = {}
    year_end = edition["prior_years_through"]
    for year in range(2020, 2027):
        ends = edition["cutoffs"] if year >= 2025 else [year_end]
        for end in ends:
            path = query(f"{year}-01-01", f"{year}-{end}")
            counts[API + path] = get(path)["totalCount"]
        if year >= 2025:
            for start, end in edition["intervals"]:
                path = query(f"{year}-{start}", f"{year}-{end}")
                counts[API + path] = get(path)["totalCount"]
    if get("/version") != version:
        raise ValueError("Registry changed during retrieval")
    return dict(registry=version, retrieved_at=datetime.now(timezone.utc).isoformat(), counts=counts)


def calculate(source, rows, edition):
    periods = []
    year_end = edition["prior_years_through"]
    interval_start = {end: start for start, end in edition["intervals"]}
    for year in range(2020, 2027):
        previous = 0
        for cutoff in (edition["cutoffs"] if year >= 2025 else [year_end]):
            total = source["counts"][API + query(f"{year}-01-01", f"{year}-{cutoff}")]
            if previous:
                start = interval_start[cutoff]
                interval = source["counts"][API + query(f"{year}-{start}", f"{year}-{cutoff}")]
                if total != previous + interval:
                    raise ValueError(f"Registry counts disagree for {year}-{cutoff}")
            previous = total
            group = [r for r in rows if f"{year}-01-01" <= r["first_posted"] <= f"{year}-{cutoff}"]
            names = Counter(("semaglutide" in r["compounds"], "tirzepatide" in r["compounds"]) for r in group)
            periods.append(dict(year=year, through=cutoff, cohort=len(group), registry=total,
                                per_10000=round(10000 * len(group) / total, 2),
                                semaglutide_without_tirzepatide=names[True, False],
                                tirzepatide_without_semaglutide=names[False, True],
                                both=names[True, True], neither=names[False, False],
                                phase_2_only=sum(r["phases"] == ["PHASE2"] for r in group),
                                phase_3_only=sum(r["phases"] == ["PHASE3"] for r in group)))
    return periods


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--edition", choices=sorted(EDITIONS), default="2026-12-16")
    parser.add_argument("--cohort", help="Cohort directory date; required for a new full-year freeze")
    parser.add_argument("--freeze", action="store_true")
    args = parser.parse_args()
    edition = dict(EDITIONS[args.edition])
    cohort_date = args.cohort or edition["cohort"]
    if not cohort_date:
        parser.error("Pass --cohort with the frozen full-year cohort date")
    data = ROOT / "public/data/trial-cohort" / cohort_date
    out = edition["out"]
    file = out / "registry-counts.json"
    if args.freeze and file.exists():
        parser.error("Frozen registry counts already exist")
    if args.freeze:
        out.mkdir(parents=True, exist_ok=True)
    source = freeze(edition, data) if args.freeze else json.loads(file.read_bytes())
    records = calculate(source, json.loads((data / "cohort.json").read_bytes()), edition)
    if args.freeze:
        file.write_text(json.dumps(source, indent=2) + "\n")
    (out / "benchmark.json").write_text(json.dumps(records, indent=2) + "\n")
    with (out / "benchmark.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=records[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(records)
