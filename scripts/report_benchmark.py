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
DATA = ROOT / "public/data/trial-cohort/2026-12-16"
OUT = ROOT / "public/reports/2026"
CUTOFFS = ("06-30", "09-30", "11-30", "12-16")


def query(start, end):
    return "/studies?" + urlencode({
        "filter.advanced": f"AREA[StudyType]INTERVENTIONAL AND AREA[StudyFirstPostDate]RANGE[{start}, {end}]",
        "fields": "NCTId,StudyFirstPostDate", "countTotal": "true", "pageSize": 1,
    })


def freeze():
    version = get("/version")
    if version != json.loads((DATA / "manifest.json").read_bytes())["registry"]:
        raise ValueError("Registry has changed. Retain the original denominators.")
    counts = {}
    for year in range(2020, 2027):
        for end in (CUTOFFS if year >= 2025 else ["12-16"]):
            path = query(f"{year}-01-01", f"{year}-{end}")
            counts[API + path] = get(path)["totalCount"]
        if year >= 2025:
            for start, end in [("07-01", "09-30"), ("10-01", "11-30"), ("12-01", "12-16")]:
                path = query(f"{year}-{start}", f"{year}-{end}")
                counts[API + path] = get(path)["totalCount"]
    if get("/version") != version:
        raise ValueError("Registry changed during retrieval")
    return dict(registry=version, retrieved_at=datetime.now(timezone.utc).isoformat(), counts=counts)


def calculate(source, rows):
    periods = []
    for year in range(2020, 2027):
        previous = 0
        for cutoff in (CUTOFFS if year >= 2025 else ["12-16"]):
            total = source["counts"][API + query(f"{year}-01-01", f"{year}-{cutoff}")]
            if previous:
                start = {"09-30":"07-01", "11-30":"10-01", "12-16":"12-01"}[cutoff]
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
    parser.add_argument("--freeze", action="store_true")
    args = parser.parse_args()
    file = OUT / "registry-counts.json"
    if args.freeze and file.exists():
        parser.error("Frozen registry counts already exist")
    source = freeze() if args.freeze else json.loads(file.read_bytes())
    records = calculate(source, json.loads((DATA / "cohort.json").read_bytes()))
    if args.freeze:
        file.write_text(json.dumps(source, indent=2) + "\n")
    (OUT / "benchmark.json").write_text(json.dumps(records, indent=2) + "\n")
    with (OUT / "benchmark.csv").open("w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=records[0], lineterminator="\n")
        writer.writeheader()
        writer.writerows(records)
