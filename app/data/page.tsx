import { publicationMetadata } from "@/lib/publication-metadata";
import { PublicationDiagram } from "@/components/PublicationDiagram";
import { compoundHistoryPath } from "@/lib/compound-history";
import { ReleasePanel } from "@/components/ReleasePanel";
import visualStyles from "@/components/PublicationVisuals.module.css";
import { SectionHero } from "@/components/AssetPicture";
import type { Metadata } from "next";
import Link from "next/link";
import { publicationTitles } from "@/lib/citation-links";
import { citation, citationFile } from "@/lib/citations";
import { DatasetBrowser } from "@/components/DatasetBrowser";
import browserStyles from "@/components/DatasetBrowser.module.css";
import { DATASET_SNAPSHOT, datasetSnapshots } from "@/lib/releases";
import { datasets as datasetMetadata } from "@/lib/distribution";
import { readManifest, retrievedAt } from "@/lib/datasets";

export const metadata: Metadata = {
  title: publicationTitles["/data"],
  description: "Browse peptide identities, half-life inputs and ClinicalTrials.gov records. Download versioned CSV, JSON or Parquet files with checksums and citations.",
  ...publicationMetadata("/data", "og-data.png"),
  alternates: { canonical: "/data", types: { "application/atom+xml": "/cite/records/releases.xml" } },
};

function Retrieved({ at }: { at: string | null }) {
  return at ? <>Retrieved <time dateTime={at}>{at.slice(0, 10)}</time></> : <>Retrieval date not recorded</>;
}

export default function DataPage() {
  const datasets = readManifest().map((dataset) => ({ ...dataset, retrieved: retrievedAt(dataset) }));
  const files = [...datasetSnapshots].reverse().flatMap(({ date }) =>
    readManifest(date).map(({ id, title, snapshot, rowCount, rowKey, files }) => ({
      id, title, snapshot, rowCount, rowKey, ...files.json,
    })));
  const ld = { "@context": "https://schema.org", "@graph": datasetMetadata(DATASET_SNAPSHOT) };

  return <article className="library">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    <header className="library-intro">
      <div>
        <p className="kicker">Data · CC BY 4.0</p>
        <h1 id="data-title" className="page-title">{publicationTitles["/data"]}</h1>
        <p className="lede">Browse compound identities, elimination half-lives and selected clinical trial records.
          Cite the snapshot you used and credit the American Peptide Project and the original source.</p>
        <div className={`hero-links ${browserStyles.entry}`}>
          <a href="#records">
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 10v10" />
            </svg>
            Browse records
          </a>
          <Link href="/data/trial-cohort">Trial cohort</Link>
          <a href="#downloads">Downloads <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v13m-5-5 5 5 5-5M4 20h16" /></svg></a>
        </div>
      </div>
      <SectionHero name="data" />
    </header>
    <DatasetBrowser files={files} />
    <section className="prose">
      <h2>Which trial dataset should I use?</h2>
      <p>
        Use the <a href="#trials-index">fixed trials index</a> to follow the same registry IDs across releases.
        For the <Link href="/reports/peptide-research-2026">2026 trial statistics</Link>, use the separate{" "}
        <Link href="/data/trial-cohort">902-study cohort</Link>. It has one row per study and its own
        31 December 2026 freeze.
      </p>
    </section>
    <div id="downloads" className="library-pair">
      <section className={`${visualStyles.panel} table-scroll`} tabIndex={0} aria-label="Snapshot comparison">
        <table className={visualStyles.snapshotTable}>
          <caption>Compare dataset snapshots</caption>
          <thead>
            <tr><th scope="col">Dataset</th><th scope="col">Snapshot</th><th scope="col">Downloads</th></tr>
          </thead>
          <tbody>
            {datasets.map(({ id, title, rowCount, snapshot, retrieved, files }) => (
              <tr key={id}>
                <th scope="row"><a href={`#${id}`}>{title}</a><br />{rowCount} rows</th>
                <td><time dateTime={snapshot}>{snapshot}</time><br /><small><Retrieved at={retrieved} /></small></td>
                <td>
                  <ul className={visualStyles.formats}>
                    {Object.entries(files).map(([format, file]) => (
                      <li key={format}>
                        <a href={file.url} download aria-label={`Download ${title} as ${format.toUpperCase()}`}>
                          {format.toUpperCase()}
                        </a>
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <PublicationDiagram name="dataset-architecture" />
    </div>
    <ReleasePanel
      title="Cite and reuse this dataset snapshot"
      version={<>Snapshot <time dateTime={DATASET_SNAPSHOT}>{DATASET_SNAPSHOT}</time></>}
      license={datasets[0].license}
    >
      <ul className={visualStyles.releaseLinks}>
        <li><a href={`/data/${DATASET_SNAPSHOT}/manifest.json`} download>Snapshot manifest</a></li>
        <li><a href={`/cite/records/coverage-${DATASET_SNAPSHOT}.svg`} download>Rows per dataset (SVG)</a></li>
        <li><a href="/cite/records/releases.xml">Release feed (Atom)</a></li>
        <li><a href="/cite/records/catalog.json">Dataset catalog (JSON-LD)</a></li>
        <li><Link href={`/changelog#dataset-${DATASET_SNAPSHOT}`}>Release notes</Link></li>
      </ul>
      <dl className={visualStyles.releaseCitations}>
        {datasets.map(({ id, title }) => {
          const record = citation(`/data#${id}`)!;
          return (
            <div key={id}>
              <dt>{title}</dt>
              <dd className={visualStyles.releaseLinks}>
                <a href={citationFile(record.key, "bib")} download aria-label={`BibTeX for ${title}`}>BibTeX</a>
                <a href={citationFile(record.key, "ris")} download aria-label={`RIS for ${title}`}>RIS</a>
                <a href={citationFile(record.key, "json")} aria-label={`DataCite metadata for ${title}`}>DataCite metadata</a>
              </dd>
            </div>
          );
        })}
      </dl>
    </ReleasePanel>
    {datasets.map((dataset) => <section key={dataset.id} id={dataset.id} className="dataset prose">
      <h2>{dataset.title}</h2>
      {dataset.id === "compounds" && <p><Link className="action" href={compoundHistoryPath}>Compound identity release history</Link>{" · "}
        <Link href="/methods/averagine">Compare a molecular formula with an averagine estimate</Link></p>}
      <p>{dataset.rowCount} rows · Snapshot <time dateTime={dataset.snapshot}>{dataset.snapshot}</time> · <Retrieved at={dataset.retrieved} /> · <a href={dataset.license}>CC BY 4.0</a></p>
      {dataset.id === "compounds" && <p><code>fda_approved</code> is true if the FDA has ever approved a product containing the entry, alone or in combination, including products since discontinued. The flags were checked against Drugs@FDA on the date in <code>fda_checked_at</code>. The <a href="/data/sources/fda-approvals-2026-12-23-r2.json">approval evidence</a> lists the applications behind each value and their marketing status.</p>}
      {dataset.id === "pk-half-lives" && <p><Link href="/data/claims/pk-half-lives">Review the FDA label comparisons</Link> and see how the <Link href="/methods/pharmacokinetics">half-life calculator</Link> uses a range.</p>}
      {dataset.id === "trials-index" && <p>A fixed set of studies, five per query term when first chosen, re-queried by NCT ID at each snapshot. Not a complete trials database. Re-query <a href="https://clinicaltrials.gov/">ClinicalTrials.gov</a> before citing a status. For the expanded study set, see the <Link href="/data/trial-cohort">five-compound trial cohort</Link>.</p>}
      <div className="table-scroll" tabIndex={0} role="region" aria-label={`${dataset.title} downloads`}><table className="file-table">
        <thead><tr><th scope="col">Download</th><th scope="col">SHA-256</th></tr></thead>
        <tbody>{Object.entries(dataset.files).map(([format, file]) =>
          <tr key={format}><th scope="row"><a href={file.url} download>{format.toUpperCase()}</a></th><td><code>{file.sha256}</code></td></tr>)}</tbody>
      </table></div>
      <details>
        <summary aria-label={`Field schema for ${dataset.title}`}>Field schema</summary>
        <p>JSON rows are in <code>{dataset.rowKey}</code>. CSV uses JSON arrays for list cells and empty cells for nulls. Parquet preserves native types.</p>
        <dl>{Object.entries(dataset.rowSchema.properties).map(([field, definition]) =>
          <div key={field}><dt><code>{field}</code></dt><dd><pre className="formula">{JSON.stringify(definition, null, 2)}</pre></dd></div>)}</dl>
      </details>
    </section>)}
    <p><a href="/data/references.json">Structured references</a> · <Link href="/standards/evidence-tier/0.2.0">Evidence Tier Schema for claims</Link></p>
  </article>;
}
