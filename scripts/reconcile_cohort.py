"""Compare a later trial cohort with the preserved December 16 edition."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PRIOR = ROOT / "public/data/trial-cohort/2026-12-16/cohort.json"
FIELDS = ("title", "first_posted", "last_update_posted", "status", "phases",
          "compounds", "interventions", "conditions", "mesh_conditions")


def index(path):
    return {row["nct_id"]: row for row in json.loads(path.read_bytes())}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cohort", required=True, help="Later cohort date directory")
    args = parser.parse_args()
    prior = index(PRIOR)
    later = index(ROOT / "public/data/trial-cohort" / args.cohort / "cohort.json")
    missing = sorted(set(prior) - set(later))
    added = sorted(set(later) - set(prior))
    changed = []
    for nct in sorted(set(prior) & set(later)):
        delta = {field: {"from": prior[nct][field], "to": later[nct][field]}
                 for field in FIELDS if prior[nct][field] != later[nct][field]}
        if delta:
            changed.append({"nct_id": nct, "fields": delta})
    report = {
        "prior": "2026-12-16",
        "later": args.cohort,
        "prior_count": len(prior),
        "later_count": len(later),
        "missing_from_later": missing,
        "added_in_later": added,
        "changed": changed,
    }
    print(json.dumps(report, indent=2))
