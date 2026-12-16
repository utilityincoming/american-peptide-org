"""Build a local, checksum-verified snapshot archive and Zenodo metadata draft."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
EXPORT = ROOT / "out"
SITE = "https://americanpeptide.org"


def main():
    dates = [item["date"] for item in json.loads((EXPORT / "data/snapshots.json").read_text())["snapshots"]]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", choices=dates, default=dates[-1])
    parser.add_argument("--output", type=Path, required=True, help="New directory for this deposit")
    args = parser.parse_args()
    date = args.date
    base = f"data/{date}"
    manifest = f"{base}/manifest.json"
    files = {manifest: (EXPORT / manifest).read_bytes()}
    records = EXPORT / "cite/records"
    for table in json.loads(files[manifest]):
        if table["snapshot"] != date or table["license"] != "https://creativecommons.org/licenses/by/4.0/":
            raise ValueError(f"Check date and license for {table['id']}")
        for ext in ("json", "csv", "parquet"):
            file = table["files"][ext]
            path = f"{base}/{table['id']}.{ext}"
            if file["url"] != "/" + path or ".." in Path(path).parts:
                raise ValueError(f"Unexpected path for {path}")
            data = (EXPORT / path).read_bytes()
            if hashlib.sha256(data).hexdigest() != file["sha256"]:
                raise ValueError(f"Checksum mismatch for {path}")
            files[path] = data

        reference, = records.glob(f"data-{table['id']}--*--{date}.json")
        if json.loads(reference.read_text())["url"] != SITE + table["files"]["json"]["url"]:
            raise ValueError(f"Wrong citation for {table['id']}")
        for ext in (".bib", ".ris", ".json"):
            record = reference.with_suffix(ext)
            files[f"cite/{record.name}"] = record.read_bytes()
    figure = f"coverage-{date}.svg"
    files[figure] = (records / figure).read_bytes()
    files["README.txt"] = (
        f"American Peptide Project · Dataset snapshot {date}\n"
        f"Source and checksums: {SITE}/{manifest}\n"
        "License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n"
        "Cite the dated file used. See cite/ for references and the manifest for field schemas.\n"
        "ClinicalTrials.gov rows can overlap between queries. Counts represent exported rows.\n"
    ).encode()
    project = json.loads((ROOT / ".zenodo.json").read_text())
    metadata = {
        "title": f"American Peptide Project dataset snapshot · {date}",
        "version": date, "publication_date": date, "upload_type": "dataset",
        "creators": project["creators"], "license": "cc-by-4.0", "access_right": "open",
        "description": f"<p>Dated exports of compound identities, half-life inputs and selected ClinicalTrials.gov records. Includes field schemas, checksums and citation files. Source: {SITE}/{manifest}</p>",
        "related_identifiers": [{"identifier": f"{SITE}/data", "scheme": "url", "relation": "isDocumentedBy"}],
    }
    args.output.mkdir(parents=True, exist_ok=False)
    archive = args.output / f"american-peptide-{date}.zip"
    with ZipFile(archive, "x", compression=ZIP_DEFLATED) as bundle:
        for path, data in sorted(files.items()):
            bundle.writestr(path, data)
    (args.output / "zenodo-draft.json").write_text(json.dumps({"metadata": metadata}, indent=2) + "\n")
    print(f"Prepared {archive} and local metadata. No upload performed.")


if __name__ == "__main__":
    main()
