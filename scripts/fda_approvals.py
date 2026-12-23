"""Check every fda_approved value against the Drugs@FDA data files.

Download https://www.fda.gov/media/89850/download, unzip it into its own empty
directory, then run from the repository root:

    python3 -I scripts/fda_approvals.py --drugsfda DIR --date YYYY-MM-DD

fda_approved is true if the FDA has ever approved a product for the entry,
including products since discontinued. Tentative approvals do not count.

This writes public/data/sources/fda-approvals-DATE.json, or DATE-r2 and so on
if that file exists, since published evidence is not rewritten. It lists the
applications behind each value, and sets fda_approval_source_url and
fda_checked_at in public/data/compounds.json. It never changes fda_approved.
Disagreements are printed, and the exit status is 1, so a person reads the
record and edits the value. Use the date of the check, not of the release.

Products are matched on active ingredient. A new compound with an approved
product needs an entry in INGREDIENTS. Any other product whose name or
ingredient contains a compound's name or alias must be explained in OTHER.
"""
import argparse
import csv
import json
import re
import sys
from pathlib import Path

DATA = Path("public/data")
FILES_PAGE = "https://www.fda.gov/drugs/drug-approvals-and-databases/drugsfda-data-files"
APPLICATION = "https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo="
STATUS = {"1": "Prescription", "2": "Over-the-counter", "3": "Discontinued",
          "4": "Tentative approval", "5": "For further manufacturing use"}
MARKETED = {"Prescription", "Over-the-counter"}

# Active-ingredient patterns, matched against the whole Drugs@FDA ingredient field.
INGREDIENTS = {
    "semaglutide": r"SEMAGLUTIDE",
    "liraglutide": r"LIRAGLUTIDE",
    "tirzepatide": r"TIRZEPATIDE",
    "cagrisema": r"SEMAGLUTIDE[,;] CAGRILINTIDE|CAGRILINTIDE[,;] SEMAGLUTIDE",
    "orforglipron": r"ORFORGLIPRON.*",
    "dulaglutide": r"DULAGLUTIDE",
    "exenatide": r"EXENATIDE.*",
    "insulin": r"INSULIN (RECOMBINANT )?HUMAN",
    "glucagon": r"GLUCAGON.*",
    "epo": r"EPOETIN ALFA(-\w+)?",
    "teriparatide": r"TERIPARATIDE.*",
    "somatropin": r"SOMATROPIN.*",
    "igf-1": r"MECASERMIN( RECOMBINANT)?",
    "tesamorelin": r"TESAMORELIN.*",
    "sermorelin": r"SERMORELIN.*",
    "apitegromab": r"APITEGROMAB.*",
    "garetosmab": r"GARETOSMAB.*",
    "ss-31": r"ELAMIPRETIDE.*",
    "melanotan-1": r"AFAMELANOTIDE.*",
    "pt-141": r"BREMELANOTIDE.*",
    "gonadorelin": r"GONADORELIN.*",
    "leuprolide": r"LEUPROLIDE \w+",
    "triptorelin": r"TRIPTORELIN.*",
    "hcg": r"GONADOTROPIN, CHORIONIC|CHORIOGONADOTROPIN ALFA",
    "oxytocin": r"OXYTOCIN",
    "fsh": r"FOLLITROPIN.*",
    "vasopressin": r"VASOPRESSIN.*",
    "calcitonin": r"CALCITONIN SALMON.*",
    "pramlintide": r"PRAMLINTIDE.*",
    "acth": r"(REPOSITORY )?CORTICOTROPIN.*",
    "secretin": r".*\bSECRETIN\b.*",
}
# Matches on a name or alias that are not approvals of the entry itself.
OTHER = {
    "cagrilintide": "Approved only in fixed combination with semaglutide (GLEMWAY, NDA 220573), listed here as cagrisema. No cagrilintide-only product.",
    "cardiogen": "CARDIOGEN-82 is rubidium Rb-82 chloride, unrelated to this peptide.",
    "amylin": "SYMLIN is pramlintide, an analog with its own entry. No human amylin product.",
    "somatostatin": "SANDOSTATIN is octreotide, an analog. No somatostatin product.",
    "glutathione": "Irrigating solutions such as BSS PLUS list glutathione disulfide, the oxidized form. No reduced glutathione product.",
}


def table(directory, name):
    with (directory / f"{name}.txt").open(encoding="cp1252", newline="") as stream:
        return list(csv.DictReader(stream, delimiter="\t", quoting=csv.QUOTE_NONE))


def load(directory):
    status = {(r["ApplNo"], r["ProductNo"]): STATUS[r["MarketingStatusID"]] for r in table(directory, "MarketingStatus")}
    approved = {}
    for row in table(directory, "Submissions"):
        if row["SubmissionType"].strip() == "ORIG" and row["SubmissionStatus"].strip() == "AP":
            date = row["SubmissionStatusDate"][:10]
            if date:
                approved[row["ApplNo"]] = min(date, approved.get(row["ApplNo"], date))
    applications = {}
    for row in table(directory, "Applications"):
        applications[row["ApplNo"]] = {
            "number": row["ApplNo"], "type": row["ApplType"].strip(), "sponsor": row["SponsorName"].strip(),
            "approved": approved.get(row["ApplNo"]),
        }
    products = [(row, status.get((row["ApplNo"], row["ProductNo"]), "Not stated")) for row in table(directory, "Products")]
    return applications, products


def names(row):
    """The entry's name and aliases, without generic words that would match unrelated products."""
    values = [row["name"].split(" (")[0], *row["aliases"]]
    return [v.lower() for v in values if len(v) > 4 and "(analog)" not in v.lower() and not re.fullmatch(r"[a-z ]+ hormone", v.lower())]


def check(row, applications, products):
    pattern = INGREDIENTS.get(row["slug"])
    found, unexplained = {}, set()
    for product, status in products:
        if pattern and re.fullmatch(pattern, product["ActiveIngredient"].strip()):
            app = found.setdefault(product["ApplNo"], {"brands": set(), "statuses": set()})
            app["brands"].add(product["DrugName"].strip())
            app["statuses"].add(status)
        elif not pattern:
            text = f"{product['DrugName']} | {product['ActiveIngredient']}".lower()
            if any(re.search(rf"(?<![a-z0-9]){re.escape(name)}", text) for name in names(row)):
                unexplained.add(product["DrugName"].strip())
    if unexplained and row["slug"] not in OTHER:
        sys.exit(f"{row['slug']}: explain {sorted(unexplained)} in OTHER or add it to INGREDIENTS")
    listed = [{**applications[number], "brands": sorted(app["brands"]), "marketing_status": sorted(app["statuses"])}
              for number, app in found.items()]
    listed = [app for app in listed if app["marketing_status"] != ["Tentative approval"]]
    listed.sort(key=lambda app: (app["approved"] or "", app["number"]))
    marketed = [app for app in listed if MARKETED & set(app["marketing_status"])]
    # Cite an application a reader will recognize: a marketed brand named in the aliases, then the oldest marketed one.
    aliases = {alias.lower() for alias in row["aliases"]}
    candidates = [app for app in marketed or listed if app["type"] != "ANDA"] or marketed or listed
    cited = next((app for app in candidates if any(b.lower().split()[0] in aliases for b in app["brands"])),
                 candidates[0] if candidates else None)
    evidence = {
        "slug": row["slug"],
        "fda_approved": row["fda_approved"],
        "drugs_at_fda": "marketed" if marketed else "discontinued only" if listed else "not listed",
        "source_url": APPLICATION + cited["number"] if cited else FILES_PAGE,
        "applications": [app for app in listed if app["type"] != "ANDA"],
        "generic_applications": sum(app["type"] == "ANDA" for app in listed),
    }
    if row["slug"] in OTHER:
        evidence["note"] = OTHER[row["slug"]]
    return evidence


def set_fields(text, slug, url, date):
    """Edit one record as text, so the hand-kept formatting of the table survives."""
    record = re.compile(rf'("slug": "{re.escape(slug)}",.*?\n( *)"fda_approved": (?:true|false),\n)'
                        r'(?: *"fda_approval_source_url": "[^"]*",\n *"fda_checked_at": "[^"]*",\n)?', re.S)
    text, count = record.subn(
        lambda m: f'{m[1]}{m[2]}"fda_approval_source_url": "{url}",\n{m[2]}"fda_checked_at": "{date}",\n', text, count=1)
    assert count == 1, slug
    return text


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--drugsfda", type=Path, required=True, help="directory holding the unzipped data files")
    parser.add_argument("--date", required=True, help="date of this check, YYYY-MM-DD")
    args = parser.parse_args()
    path = DATA / "compounds.json"
    text = path.read_text(encoding="utf8")
    rows = json.loads(text)["compounds"]
    applications, products = load(args.drugsfda)
    records = [check(row, applications, products) for row in rows]
    for record in records:
        text = set_fields(text, record["slug"], record["source_url"], args.date)
    assert [r["slug"] for r in json.loads(text)["compounds"]] == [r["slug"] for r in rows]
    path.write_text(text, encoding="utf8")
    evidence = {
        "title": "Drugs@FDA evidence for the fda_approved field of the compound identity table",
        "checked_at": args.date,
        "source": "https://www.fda.gov/media/89850/download",
        "source_page": FILES_PAGE,
        "note": "Matched on active ingredient. Applications lists NDAs and BLAs; abbreviated applications are counted. "
                "fda_approved is true if any product was ever approved, including products since discontinued. "
                "Discontinued is the Drugs@FDA marketing status and does not say why a product left the market.",
        "records": records,
    }
    output = DATA / "sources" / f"fda-approvals-{args.date}.json"
    revision = 2
    while output.exists():
        output = DATA / "sources" / f"fda-approvals-{args.date}-r{revision}.json"
        revision += 1
    output.write_text(json.dumps(evidence, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
    print(f"Wrote {output}")

    disagree = [r["slug"] for r in records if r["fda_approved"] != (r["drugs_at_fda"] != "not listed")]
    for record in records:
        if record["drugs_at_fda"] == "discontinued only":
            print(f"discontinued only: {record['slug']} (fda_approved {str(record['fda_approved']).lower()})")
    print(f"Checked {len(records)} records. Not matching Drugs@FDA: {', '.join(disagree) or 'none'}")
    sys.exit(bool(disagree))


if __name__ == "__main__":
    main()
