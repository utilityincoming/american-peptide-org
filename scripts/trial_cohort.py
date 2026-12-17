"""Freeze or replay an independent ClinicalTrials.gov intervention-name cohort."""
import argparse
import csv
import hashlib
import json
import re
import tempfile
import time
from collections import Counter
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import urlopen

API = "https://clinicaltrials.gov/api/v2"
TERMS = ("semaglutide", "tirzepatide", "bremelanotide", "tesamorelin", "teriparatide")
PATTERN = re.compile(r"\b(" + "|".join(TERMS) + r")\b", re.I)
QUERY = {
    "query.intr": " OR ".join(TERMS),
    "filter.advanced": "AREA[StudyType]INTERVENTIONAL",
    "fields": "NCTId,BriefTitle,OverallStatus,StudyType,Phase,StudyFirstPostDate,LastUpdatePostDate,"
              "Condition,InterventionName,InterventionType,ConditionMeshId,ConditionMeshTerm",
    "pageSize": 500, "countTotal": "true",
}
FIELDS = {
    "nct_id": "Unique ClinicalTrials.gov identifier",
    "url": "Upstream study record",
    "title": "Registry brief title",
    "first_posted": "First public posting (ISO date)",
    "last_update_posted": "Last public update (ISO date)",
    "status": "Registry overall status at retrieval",
    "phases": "Registry phase codes together, NA means not applicable, empty means missing",
    "compounds": "Distinct generic names matched, including possible comparators",
    "interventions": "Intervention names supporting the matches",
    "conditions": "Conditions as submitted",
    "mesh_conditions": "ClinicalTrials.gov condition MeSH IDs and terms, empty if unavailable",
}
LISTS = {"phases", "compounds", "interventions", "conditions", "mesh_conditions"}


def get(path):
    for attempt in range(4):
        try:
            with urlopen(API + path, timeout=60) as response:
                return json.load(response)
        except HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504) or attempt == 3:
                raise
            time.sleep(2 ** (attempt + 1))


def collect(fetch=get):
    version = fetch("/version")
    pages, studies, tokens = [], [], set()
    params = QUERY.copy()
    while True:
        page = fetch("/studies?" + urlencode(params))
        if not pages:
            total = page["totalCount"]
        if not page["studies"] or page.get("totalCount", total) != total:
            raise ValueError("Empty page or changing result count")
        pages.append(len(page["studies"]))
        studies.extend(page["studies"])
        token = page.get("nextPageToken")
        if not token:
            break
        if token in tokens or len(studies) >= total:
            raise ValueError("Invalid pagination")
        tokens.add(token)
        params["pageToken"] = token
    if len(studies) != total or version != fetch("/version"):
        raise ValueError("Incomplete result or registry update during retrieval")
    return {
        "source": API + "/studies", "query": QUERY, "registry": version,
        "retrieved_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "total": total, "page_sizes": pages, "studies": studies,
    }


def screen(items):
    hits, names = set(), set()
    reason = "no_generic_name"
    for item in items:
        name = item["name"]
        terms = PATTERN.findall(name.lower())
        if not terms:
            continue
        if item["type"] not in ("DRUG", "BIOLOGICAL"):
            if reason == "no_generic_name":
                reason = "other_intervention_type"
            continue
        if re.search("placebo|dummy|sham", name, re.I):
            reason = "control_label"
            continue
        hits.update(terms)
        names.add(name)
    return sorted(hits), sorted(names), "included" if hits else reason


def analyze(source):
    studies = source["studies"]
    if (source["query"] != QUERY or source["source"] != API + "/studies"
            or not studies or len(studies) != source["total"] or sum(source["page_sizes"]) != len(studies)):
        raise ValueError("Source does not match the protocol")
    cutoff = date.fromisoformat(source["registry"]["dataTimestamp"][:10])
    decisions, rows = {}, []
    for study in studies:
        p = study["protocolSection"]
        ident, status, design = p["identificationModule"], p["statusModule"], p["designModule"]
        nct = ident["nctId"]
        if not re.fullmatch(r"NCT\d{8}", nct) or nct in decisions or design["studyType"] != "INTERVENTIONAL":
            raise ValueError(f"Unexpected or duplicate study {nct}")
        compounds, interventions, decisions[nct] = screen(p["armsInterventionsModule"]["interventions"])
        if not compounds:
            continue
        first = status["studyFirstPostDateStruct"]["date"]
        last = status["lastUpdatePostDateStruct"]["date"]
        if not date.fromisoformat(first) <= date.fromisoformat(last) <= cutoff:
            raise ValueError(f"Inconsistent posting dates for {nct}")
        mesh = study.get("derivedSection", {}).get("conditionBrowseModule", {}).get("meshes", [])
        rows.append(dict(
            nct_id=nct, url=f"https://clinicaltrials.gov/study/{nct}", title=ident["briefTitle"],
            first_posted=first, last_update_posted=last, status=status["overallStatus"],
            phases=design.get("phases", []), compounds=compounds, interventions=interventions,
            conditions=p["conditionsModule"]["conditions"],
            mesh_conditions=sorted({m["id"] + " " + m["term"] for m in mesh}),
        ))
    if not rows:
        raise ValueError("No eligible studies")
    rows.sort(key=lambda row: row["nct_id"])
    summary = {
        "screening": Counter(decisions.values()),
        "distinct_studies": len(rows),
        "multiple_compounds": sum(len(r["compounds"]) > 1 for r in rows),
        "by_compound": Counter(term for r in rows for term in r["compounds"]),
        "by_first_posted_year": Counter(r["first_posted"][:4] for r in rows),
        "by_phase": Counter("/".join(r["phases"]) or "MISSING" for r in rows),
        "by_status": Counter(r["status"] for r in rows),
        "missing_mesh": sum(not r["mesh_conditions"] for r in rows),
        "by_mesh_condition": Counter(term for r in rows for term in r["mesh_conditions"]),
    }
    return rows, decisions, summary


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf8")


def export(source, dest):
    import pyarrow as pa
    import pyarrow.parquet as pq

    rows, decisions, summary = analyze(source)
    version = source["retrieved_at"][:10]
    write_json(dest / "source.json", source)
    write_json(dest / "screening.json", decisions)
    write_json(dest / "summary.json", summary)
    write_json(dest / "cohort.json", rows)
    with (dest / "cohort.csv").open("w", encoding="utf8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=FIELDS, lineterminator="\n")
        writer.writeheader()
        for row in rows:
            values = {k: json.dumps(v, ensure_ascii=False) if k in LISTS else v for k, v in row.items()}
            if any(v.lstrip().startswith(("=", "+", "-", "@")) for v in values.values()):
                raise ValueError(f"Review spreadsheet formula risk in {row['nct_id']}")
            writer.writerow(values)
    schema = pa.schema([(name, pa.list_(pa.string()) if name in LISTS else pa.string()) for name in FIELDS])
    parquet = dest / "cohort.parquet"
    pq.write_table(pa.Table.from_pylist(rows, schema=schema), parquet)
    if pq.read_table(parquet).to_pylist() != rows:
        raise ValueError("Parquet round trip failed")
    manifest = {key: val for key, val in source.items() if key != "studies"}
    manifest.update({
        "version": version, "method": "1.0", "terms": TERMS,
        "row_count": len(rows), "fields": FIELDS, "array_fields": sorted(LISTS),
        "license": "https://creativecommons.org/licenses/by/4.0/",
        "source_terms": "https://clinicaltrials.gov/about-site/terms-conditions",
        "rule": "Include whole generic names in DRUG or BIOLOGICAL intervention names, ignoring case. "
                "Skip labels containing placebo, dummy or sham. One record per NCT ID, including comparators.",
        "sha256": {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in dest.iterdir()},
    })
    write_json(dest / "manifest.json", manifest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, help="Replay a frozen source.json instead of querying the registry")
    parser.add_argument("--output", type=Path, required=True, help="New directory for the export")
    args = parser.parse_args()
    if args.output.exists():
        parser.error("Choose a new output directory")
    data = json.loads(args.source.read_bytes()) if args.source else collect()
    args.output.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as tmp:
        export(data, Path(tmp))
        Path(tmp).rename(args.output)
    print("Exported", args.output)
