"""Package the checked-in figures, data and press brief without network access."""
import argparse
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

FILES = ("press-brief.pdf", "share.png", "years.png", "compounds.png", "phases.png",
         "conditions.png", "figures.csv", "benchmark.csv", "registry-counts.json")
NAME = "peptide-research-2026.zip"
ROOT = Path(__file__).resolve().parents[1]
EDITIONS = {
    "2026-12-16": {
        "directory": ROOT / "public/reports/2026",
        "stamp": (2026, 12, 16, 0, 0, 0),
        "credit": """American Peptide Project | Peptide research 2026
https://americanpeptide.org/reports/peptide-research-2026
Study records and methodology: https://americanpeptide.org/data/trial-cohort

Credit the American Peptide Project and ClinicalTrials.gov. The report and
graphics are available under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
Link to the license, preserve the cutoff and scope, and identify any changes.

ClinicalTrials.gov snapshot retrieved December 16, 2026. We screened five
generic names: semaglutide, tirzepatide, teriparatide, tesamorelin and
bremelanotide. Comparators count. Brand-only records can be missed.

Year and share figures cover January 1 through December 16 of each year.
The share is per 10,000 interventional first postings, including the cohort.
The change from 42.76 to 43.86 per 10,000 is a 2.6% relative increase.
First postings measure public disclosure. They cannot establish trial starts,
clinical benefit or an industry-wide trend.

Other charts cover all 899 studies. Compound and condition groups overlap.
In benchmark.csv, through is an inclusive month-day cutoff. Each period
starts January 1. Phase columns use exact single-phase labels. The four
compound groups are mutually exclusive and split the cohort by whether a
study names semaglutide, tirzepatide, both or neither.
""",
    },
    "2026-12-31": {
        "directory": ROOT / "public/reports/2026-12-31",
        "stamp": (2026, 12, 31, 0, 0, 0),
        "credit": """American Peptide Project | Peptide research 2026
https://americanpeptide.org/reports/peptide-research-2026
Study records and methodology: https://americanpeptide.org/data/trial-cohort

Credit the American Peptide Project and ClinicalTrials.gov. The report and
graphics are available under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
Link to the license, preserve the cutoff and scope, and identify any changes.

ClinicalTrials.gov records retrieved 1 January 2027 at 02:11 UTC
(31 December 2026, 8:11 PM CST). The registry data timestamp is
29 December 2026. We screened five generic names: semaglutide, tirzepatide,
teriparatide, tesamorelin and bremelanotide. Comparators count. Brand-only
records can be missed.

Year and share figures cover January 1 through December 31 of each year.
The share is per 10,000 interventional first postings, including the cohort.
The change from 43.27 to 43.38 per 10,000 is a
0.3% relative increase.
First postings measure public disclosure. They cannot establish trial starts,
clinical benefit or an industry-wide trend.

Other charts cover all 902 studies. Compound and condition groups overlap.
In benchmark.csv, through is an inclusive month-day cutoff. Each period
starts January 1. Phase columns use exact single-phase labels. The four
compound groups are mutually exclusive and split the cohort by whether a
study names semaglutide, tirzepatide, both or neither.

The 16 December 2026 edition remains at
https://americanpeptide.org/reports/peptide-research-2026/2026-12-16
""",
    },
}


def contents(directory, credit=None):
    if credit is None:
        name = Path(directory).name
        credit = next(item["credit"] for item in EDITIONS.values() if item["directory"].name == name)
    text = credit
    return {"README.txt": text.encode(), **{name: (directory / name).read_bytes() for name in FILES}}


def write_kit(directory, credit, stamp):
    files = contents(directory, credit)
    with ZipFile(directory / NAME, "w") as archive:
        for name, payload in files.items():
            archive.writestr(ZipInfo(name, stamp), payload, compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--edition", default="2026-12-16")
    parser.add_argument("--credit-file", type=Path, help="README text for a later edition")
    parser.add_argument("--directory", type=Path)
    parser.add_argument("--stamp", help="ZIP timestamp as YYYY-MM-DD")
    args = parser.parse_args()
    if args.edition in EDITIONS and not args.credit_file:
        edition = EDITIONS[args.edition]
        write_kit(edition["directory"], edition["credit"], edition["stamp"])
    else:
        if not (args.directory and args.credit_file and args.stamp):
            parser.error("A new edition needs --directory, --credit-file and --stamp")
        year, month, day = (int(part) for part in args.stamp.split("-"))
        write_kit(args.directory, args.credit_file.read_text(), (year, month, day, 0, 0, 0))
