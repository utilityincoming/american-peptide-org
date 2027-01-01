import type { Metadata } from "next";
import Link from "next/link";
import { CitationCard } from "@/components/CitationTools";
import { DatasetBrowser } from "@/components/DatasetBrowser";
import visual from "@/components/PublicationVisuals.module.css";
import tools from "@/components/ResearchTools.module.css";
import { citation, citationFile } from "@/lib/citations";
import { cohortMetadata } from "@/lib/distribution";
import { publicationMetadata } from "@/lib/publication-metadata";
import { PROJECT_NAME } from "@/lib/site";
import { longDate } from "@/lib/releases";
import { cohortDate, cohortDir, cohortPath, priorCohortPath, registrySnapshotDate } from "@/lib/trial-cohort";
import manifest from "@/public/data/trial-cohort/2027-01-01/manifest.json";
import summary from "@/public/data/trial-cohort/2027-01-01/summary.json";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Peptide clinical trial dataset",
  description: cohortMetadata.description,
  ...publicationMetadata(cohortPath, "og-data.png"),
};

const file = {
  id: "trial-cohort", snapshot: cohortDate, title: "Trial cohort", rowCount: manifest.row_count,
  url: `${cohortDir}/cohort.json`, sha256: manifest.sha256["cohort.json"], rowKey: "",
};
const counts = Object.entries(summary.by_compound).sort((a, b) => b[1] - a[1]);
const record = citation(cohortPath)!;
const excluded = summary.screening;

export default function CohortPage() {
  return <article className="library">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", ...cohortMetadata,
    }) }} />
    <header className="library-intro">
      <div>
        <p className="kicker">{PROJECT_NAME} · <time dateTime={cohortDate}>{longDate(cohortDate)}</time></p>
        <h1 id="data-title" className="page-title">Peptide clinical trial dataset</h1>
        <p className="lede">Explore {file.rowCount} interventional studies from ClinicalTrials.gov
          across five peptide names. Each study has one row, even when it names several compounds.</p>
        <div className="hero-links">
          <a href="#records">Browse studies</a>
          <a href={`${cohortDir}/cohort.csv`} download>Download CSV</a>
          <a href="#methods">Methods</a>
          <a href="#cite">Cite the dataset</a>
        </div>
      </div>
      <figure className={`${visual.panel} ${styles.chart}`}>
        <figcaption>Studies by compound</figcaption>
        <dl>{counts.map(([term, count]) => <div key={term}>
          <dt>{term}</dt>
          <dd>{count}
            <span aria-hidden="true" className={styles.bar}><span style={{ width: `${100 * count / counts[0][1]}%` }} /></span>
          </dd>
        </div>)}</dl>
        <p>{summary.multiple_compounds} studies appear under multiple names. Counts overlap.</p>
      </figure>
    </header>
    <DatasetBrowser files={[file]} />
    <div className="library-pair">
      <section className="prose" id="methods">
        <h2>How we selected studies</h2>
        <p>We searched the ClinicalTrials.gov intervention field for the five names in our{" "}
          <Link href="/data#trials-index">fixed trials index</Link>. The search covered all countries,
          statuses and first posting dates through {longDate(registrySnapshotDate)}.</p>
        <p>The registry returned {manifest.total.toLocaleString("en-US")} interventional studies.
          We required a whole generic name in a drug or biological intervention label, ignoring case.
          We skipped labels containing “placebo”, “dummy” or “sham”.</p>
        <ul>
          <li>{excluded.no_generic_name} records lacked a matching name in any intervention label.</li>
          <li>{excluded.other_intervention_type} had matches only in other intervention types.</li>
          <li>{excluded.control_label} had only control labels matching the name and type rules.</li>
        </ul>
        <p>This screen misses studies listed only by brand name or development code. A drug can qualify as a comparator.
          Registration counts cannot establish treatment effects or the size of the entire peptide research field.</p>
        <h2>How to read a trial record</h2>
        <p>
          Look up <code>NCT03951753</code> in the <a href="#records">study browser</a> and compare
          the <a href="https://clinicaltrials.gov/study/NCT03951753">original registry record</a>.
          The title names tirzepatide, but the interventions include semaglutide too. Both names count in the chart.
          See <Link href="/standards/evidence-tier/examples#clinical-trials">how to classify the evidence</Link> before
          making a claim about results.
        </p>
        <p>Explore the charts in our <Link href="/reports/peptide-research-2026">2026 research report</Link>.</p>
        <p>Use the NCT ID to count studies. First posting dates measure when records became public.
          This freeze used the {longDate(registrySnapshotDate)} registry snapshot. Combined phases stay together.</p>
        <p>The <Link href={priorCohortPath}>16 December 2026 cohort</Link> stays at its dated URL.
          This later release adds three studies and keeps every earlier NCT ID.</p>
        <p>Condition tags can overlap. {summary.missing_mesh} studies lack registry MeSH condition tags.
          Check the upstream record for current status.</p>
        <p>We retrieved these records from <a href="https://clinicaltrials.gov/">ClinicalTrials.gov</a> on {longDate(cohortDate)}.
          The <a href={manifest.source_terms}>registry terms</a> apply to source records. The compiled dataset uses <a href={manifest.license}>CC BY 4.0</a>.</p>
      </section>
      <aside className={`${visual.panel} ${tools.tools} ${styles.resources}`}>
        <h2>Study data</h2>
        <p>One row per NCT ID. CSV list fields contain JSON arrays.</p>
        <ul className={visual.releaseLinks}>
          {["csv", "json", "parquet"].map(ext => <li key={ext}>
            <a href={`${cohortDir}/cohort.${ext}`} download>{ext.toUpperCase()}</a>
          </li>)}
        </ul>
        <h2>Verify the selection</h2>
        <ul>
          {Object.entries({
            manifest: "Query, fields and checksums", source: "Registry source fields",
            screening: "Decision for each NCT ID", summary: "Counts by year, phase and condition",
          }).map(([name, label]) => <li key={name}><a href={`${cohortDir}/${name}.json`}>{label}</a></li>)}
        </ul>
        <h2 id="cite">Cite this cohort</h2>
        <CitationCard text={record.text}>
          <a href={citationFile(record.key, "bib")} download>BibTeX</a>
          <a href={citationFile(record.key, "ris")} download>RIS</a>
          <a href={citationFile(record.key, "json")}>DataCite metadata</a>
        </CitationCard>
      </aside>
    </div>
  </article>;
}
