# American Peptide · open standards, methods, and research data

This repository builds the public standards, methodology, and data publication of the American Peptide Project. See [About the project](https://americanpeptide.org/about) for the scope, licensing, and relationship to the interactive tools.

| URL | Contents |
| --- | --- |
| [/standards/evidence-tier/0.2.0](https://americanpeptide.org/standards/evidence-tier/0.2.0) | Evidence Tier Schema 0.2.0, the citable text |
| [/methods](https://americanpeptide.org/methods) | Reconstitution, blend, and pharmacokinetic methods |
| [/data](https://americanpeptide.org/data) | CC BY 4.0 dataset exports |
| [/changelog](https://americanpeptide.org/changelog) | Public changelog |
| [/errata](https://americanpeptide.org/errata) | Corrections, including E-001 |
| [/open-source](https://americanpeptide.org/open-source) | Calculator modules and JSON Schema |
Use Node.js 26.x to build the site.

```
npm ci
npm run lint
npm run typecheck
npm test
npm run dev
```

Run `npm run build` for the static production export. The build mirrors
generated files from `out/` into `public/` and records their checksums in the
ignored `.export-mirror.json`. Keep this local file alongside the mirror.
Both `npm run build` and `npm run dev` clear the previous generated copies
before Next starts. If a generated copy was edited, save the edit outside
`public/` and move the copy out of the way before retrying. For an older
checkout with an existing `public/_next/` and no manifest, use a fresh
checkout to avoid confusing previous output with source assets.

Run `python3 scripts/check-export.py` after the build to verify sitemap coverage,
page metadata, heading order, image attributes, and internal links. The check
also verifies social preview image dimensions and alt text, article metadata,
and the indexing directives on the exported error pages.
Use Python 3.9 or newer. No additional Python packages are needed for this check.

Run `npm run test:browser` against the same export with Chrome or Chromium installed.
Set `CHROME_PATH` to the browser executable if it is outside the default locations.
The test serves files directly from `out/` through Playwright, stubs analytics,
and checks widths of 320, 375, 768 and 1440 pixels. It also checks reflow at
200% text size with disclosures open. It runs axe in mobile light and
desktop dark modes, delays fonts to check the mobile headline, and exercises
keyboard navigation, calculators and schema validation. Include manual keyboard
and screen-reader testing when reviewing changes to interactive content.

Code in `packages/calculators` is MIT. The specification, schemas, and datasets are CC BY 4.0. See `LICENSE`.

## Release artifacts

Update `lib/releases.ts` with the dated release and term-level changelog
references. The comparison uses the released JSON files and these references.
Keep published patch documents and their schemas in place when adding releases.

Regenerate dataset artifacts with `python scripts/export-datasets.py` using
PyArrow. The date comes from the original JSON exports. Commit the dated files
and manifest together, and retain older snapshot directories. Dated CSVs encode
list values as JSON arrays. The existing undated URLs stay available.

The citation downloads are generated during the Next.js export. Exact schema
and dataset citations use their public patch or snapshot URLs. General page
citations use public Git commit permalinks, and the DataCite metadata also
includes the live rendered URL. The validator uses `?version=` and comparisons
use `?from=` and `&to=` to restore release selections. The tool and footer
link to the same selected citation. Pasted records and uploaded files stay
local and are excluded from these URLs. Vercel supplies the build commit. Local builds
use their checked-out commit when the working tree is clean.

## Scheduled dataset refresh

`.github/workflows/refresh-data.yml` runs `node scripts/refresh-datasets.mjs`
on the 3rd of each month and on demand from the Actions tab. It re-queries the
trials index studies by NCT ID and re-fetches the FDA label excerpts. If
nothing changed upstream, it stops. Otherwise it releases a snapshot dated that
day, runs the tests, typecheck, and build, and opens a pull request. Nothing is
published until the pull request is merged.

- The trials index is a fixed set of studies. Search ranking on
  ClinicalTrials.gov drifts, so the refresh does not re-run the searches.
  Changing which studies are indexed is a manual method change.
- The compound identity and half-life tables are carried forward unchanged.
- A label that no longer contains its quoted phrase, a study that disappears
  upstream, or a new label/table disagreement fails the run without opening a
  pull request. GitHub reports failed scheduled runs to maintainers.
- `public/data/snapshots.json` lists every snapshot; the last entry is current,
  and the site reads its dates from it. `public/data/claims/releases.json`
  lists the half-life claim releases.
- The workflow needs the repository setting "Allow GitHub Actions to create and
  approve pull requests". Pull requests it opens do not trigger CI, so it runs
  the same checks first.

To run a refresh locally, install `scripts/requirements.txt` for the export,
then run `node scripts/refresh-datasets.mjs`.

## FDA approval flags

Every `fda_approved` value needs `fda_approval_source_url` and `fda_checked_at`.
`npm test` fails without them. To check the flags again, download and unzip the
[Drugs@FDA data files](https://www.fda.gov/drugs/drug-approvals-and-databases/drugsfda-data-files)
into an empty directory outside the repository and run
`python3 -I scripts/fda_approvals.py --drugsfda DIR --date YYYY-MM-DD`. It writes
the evidence to `public/data/sources/`, updates the two fields, and exits with
status 1 if a flag disagrees with Drugs@FDA. A flag is true if the FDA has ever
approved a product containing the entry, alone or in combination, including
products since discontinued. It does not change
flags: read the FDA record, edit `public/data/compounds.json`, run it again, and
release a new snapshot. Update the evidence link in `app/data/page.tsx`. The
scheduled refresh carries the flags and their check dates forward unchanged.

## Half-life claims

`/data/claims/pk-half-lives` re-expresses the half-life table as Evidence Tier
claims. To refresh it, run `node scripts/fetch-label-half-lives.mjs`, which
needs network access to openFDA and fails if a label no longer contains its
quoted phrase. Then add a release to
`public/data/claims/releases.json`, naming its table snapshot and excerpt date,
and run `node scripts/build-half-life-claims.mjs`, which works offline. It
writes new releases and refuses to change a published one. The page shows the
newest release. The scheduled refresh does all of this when a label changes. `npm test` fails if a label
value newly disagrees with the table. Read the disagreement, then correct the
table or explain it before updating the expected list.

## Packages and DOIs

`packages/calculators` and `packages/evidence-tier` have npm manifests.
`npm pack ./packages/calculators` compiles the TypeScript to `dist/` first. CI
checks that both packages build and pack. They have not been published.

`.zenodo.json` and `CITATION.cff` describe the repository for archiving. Once
the Zenodo GitHub integration is enabled for this repository, each GitHub
release is archived and receives a DOI.

## Artwork

Run `npm run assets` to regenerate the illustrations from the current palette
and the SVG geometry. Generate one release with
`npm run assets -- 0.2 brass`, supplying an existing CSS color token as the
second argument. Commit its new assets and both manifest copies with the
release. See [the illustration style guide](assets/STYLE.md) and
[asset manifest](assets/manifest.json).

## Compound identity release history

After publishing a dated compound identity snapshot and manifest, append a
release to `lib/compound-history.ts` with its date and the date of its published
predecessor. Keep existing release dates and predecessor links fixed. The build
verifies the JSON checksum and row count against the manifest. Records are
matched by slug, and list order is compared as stored.

Use the corresponding `changeId` as a release note key when a change has a
documented reason and source URL. The dated release page renders a permanent
link for each added record, removed record, or changed field.

## Citation library and dataset distribution

The static build writes individual BibTeX, RIS and DataCite metadata files under
`/cite/records/`. The same directory contains the complete `library.ris` and
`library.bib`, the Schema.org `catalog.json`, the Atom feed `releases.xml` and
a `coverage-YYYY-MM-DD.svg` figure for each snapshot. The snapshot index and
dated manifests drive these exports. Run `python3 scripts/check-export.py`
after building to check links, checksums and reference consistency.

For a dataset-only deposit, run the following after a clean build.

```sh
python3 scripts/prepare-deposit.py --date 2026-12-13 --output ../deposit-2026-12-13
```

Omit the date to use the latest snapshot. The output directory must be new.
The script verifies the nine data files against their published checksums and
writes a ZIP with the manifest, citations, figure and attribution, plus a separate
Zenodo metadata draft. It makes no network requests. Review the draft and reuse
rights, check for an existing deposit, and use Zenodo's new-version workflow for
subsequent snapshots. Only cite a version DOI after checking the published record
and its files. A repository release DOI applies to the full archive.

## Five-name interventional study cohort

`/data/trial-cohort` has an independent release date. It leaves the fixed
25-row trials index and its scheduled refresh unchanged. The first release
uses the same five generic names so the research question stays explicit.
It is a cross-sectional description of registry records. It cannot measure
clinical benefit, identify all studies of each drug, or represent the peptide
industry. Comparators count. Brand-only labels, development codes, spelling
variants and mixed labels containing a control marker can be missed.

### Reproduce a dated cohort

Run these from the repository root, with the Python dependencies from
`scripts/requirements.txt` installed. Use a fresh directory outside the site.

```sh
python3 scripts/test_trial_cohort.py
python3 scripts/trial_cohort.py --source public/data/trial-cohort/2026-12-16/source.json --output ../cohort-replay
diff -qr public/data/trial-cohort/2026-12-16 ../cohort-replay
python3 scripts/trial_cohort.py --source public/data/trial-cohort/2027-01-01/source.json --output ../cohort-replay-2027
diff -qr public/data/trial-cohort/2027-01-01 ../cohort-replay-2027
```

Omit `--source` to fetch a new candidate release in a new directory. The
collector follows all API v2 page tokens and checks the count and registry
version. Published files are immutable. Review the resulting files and
screening changes before linking a new version. The site build is offline.
After building, `python3 scripts/check-export.py` repeats screening from
the frozen API fields and verifies the rows, summaries, citations and hashes.

- `source.json` contains the requested fields from all pages, the exact query,
  page sizes, registry timestamp and retrieval time. On the same registry
  version, the 16 December collection's individual searches with each name in
  `query.intr` and the same study type returned 670 semaglutide, 266 tirzepatide,
  10 bremelanotide, 21 tesamorelin and 159 teriparatide hits. Their union matched
  all 1,075 IDs. The 1 January 2027 freeze screened 1,080 interventional records
  and kept 902 studies.
- `screening.json` assigns one decision per NCT ID. An eligible match takes
  precedence. Otherwise the code records the last successful screening step
  (no whole generic name, wrong type, or control label). See the manifest for
  the exact rule. A duplicated NCT ID across API pages fails the build so an
  unstable query cannot silently drop a study.
- `cohort.json`, `cohort.csv` and `cohort.parquet` have one row per included
  NCT ID sorted by ID. List cells in CSV are JSON arrays. Use the matched
  intervention labels to review individual cases before interpreting drug roles.
- `summary.json` counts unique studies by first public posting year, combined
  phase and status. The current year ends at the registry cutoff. First posting
  differs from study initiation. Compound and MeSH groups overlap. Count each
  NCT ID once per group. Missing MeSH tags stay separate. Registry statuses
  and condition coding may change in later releases.
- `manifest.json` gives field definitions, source terms, version and SHA-256
  digests. Credit ClinicalTrials.gov and the American Peptide Project and
  retain the extraction date and upstream record links when reusing this work.

## Peptide research 2026

The report at `/reports/peptide-research-2026` draws on the frozen 1 January 2027
cohort, retrieved at 8:11 PM Central Time on 31 December 2026. ClinicalTrials.gov
had not refreshed since 29 December. Its year and share charts use January 1
through December 31 in every year. The other charts cover all 902 studies.
Condition groups overlap and count registry MeSH labels. Combined phases are
single categories.

The 16 December edition stays at `/reports/peptide-research-2026/2026-12-16`
and `/data/trial-cohort/2026-12-16`. Compared with that edition, the later
cohort adds three studies and keeps every earlier NCT ID. Twenty-eight shared
records changed last-update date, status or an intervention label. Some
registry denominators also moved by one or two studies.

Run `python3 scripts/peptide_report.py --cohort 2027-01-01 --cutoff 12-31` on
Linux with ReportLab, Poppler (`pdftoppm`) and Liberation fonts installed to
regenerate the one-page PDF, PNG figures, CSV and chart JSON. Then run
`python3 scripts/report_kit.py --edition 2026-12-31` to refresh the downloadable
ZIP. The site build uses the checked-in files. The export check independently
verifies chart values against cohort data. Treat each report as a dated
edition. Preserve the cutoff and denominators when reusing the graphics.


### Registry benchmark and revision policy

The denominator is the count of all interventional records first posted to
ClinicalTrials.gov within the same dates, including cohort members. The
registry API version and data timestamp match the cohort. The denominator
is contextual. It includes unrelated fields and does not control for changes
in coverage, registration practices, geography or phase mix. The cohort
counts studies naming compounds, including comparators. These descriptive
counts carry selection and classification uncertainty. A sampling confidence
interval would not capture those errors.

Run `python3 scripts/report_benchmark.py --edition 2026-12-31` to replay the
frozen query totals and study rows offline before rebuilding the figures. See
`public/reports/2026-12-31/registry-counts.json` for the exact API requests and
counts. The original collection used `--freeze`, which refuses to overwrite
the file or mix registry versions. To validate each cumulative window in
2025 and 2026, the collector also queried nonoverlapping July through
September, October through November, and December 1 through 31 intervals.
The four windows are sensitivity checks chosen after seeing the year-to-date
result. They are not independent replications.

Compute share as 10,000 times the cohort count divided by the registry count.
Compute relative changes from unrounded shares. The study mix columns split
the numerator into four mutually exclusive groups by the presence of the
two most common names. The phase columns use exact single phase labels.
Studies with other or combined phase labels remain in the denominator.

The full-year edition froze both inputs together on 31 December 2026.
Comparison years run through December 31 using the same five names and screen.
Retrospective changes to IDs or classifications are reconciled against the
preserved December 16 edition. Each edition stays at its dated files.
