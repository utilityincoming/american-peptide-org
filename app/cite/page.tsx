import { CitationCard, CitationList } from "@/components/CitationTools";
import styles from "@/components/ResearchTools.module.css";
import { citation, citationDownloads, citationFile } from "@/lib/citations";
import { cohortPath, priorCohortPath, priorReportPath, reportPath } from "@/lib/trial-cohort";
import { SITE } from "@/lib/site";
import { DATASET_SNAPSHOT, longDate } from "@/lib/releases";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How to cite",
  description:
    `Citations, RIS and BibTeX for the Evidence Tier Schema, calculator methods, and the ${longDate(DATASET_SNAPSHOT)} dataset snapshot.`,
  alternates: { canonical: "/cite", types: { "application/atom+xml": "/cite/records/releases.xml" } },
};

const SPEC = `American Peptide Project. Evidence Tier Schema, version 0.2.0. 1 January 2027. https://americanpeptide.org/standards/evidence-tier/0.2.0`;

const METHODS = `American Peptide Project. Calculator methods: reconstitution, blend draws, and single-compartment pharmacokinetics. 18 November 2026. https://americanpeptide.org/methods`;

const DATA = `American Peptide Project. Compound identity table. Version ${DATASET_SNAPSHOT}. https://americanpeptide.org/data/${DATASET_SNAPSHOT}/compounds.json`;

export default function CitePage() {
  return (
    <article className={styles.tools}>
      <p className="kicker">Citation</p>
      <h1 className="page-title">How to cite this record</h1>
      <p>
        Cite the URL that names the version you used. For the schema, use the full version path, such as 0.2.0. The v0.1 path is frozen to 0.1.1. Dataset files are dated snapshots. General page citations point to the page source at a specific
        public Git commit. DataCite metadata also links to the rendered page, where interactive views retain their
        schema selections.
      </p>

      <a className={styles.jump} href="#page-citations">
        Find a page citation
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4v16m-6-6 6 6 6-6" />
        </svg>
      </a>
      <div className={styles.featured}>
        <section>
          <h2>Evidence Tier Schema</h2>
          <CitationCard text={SPEC}>
            <a href={citationFile(citation("/standards/evidence-tier/0.2.0")!.key, "bib")} download>BibTeX</a>
            <Link href="/standards/evidence-tier/0.2.0">Spec</Link>
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
          </CitationCard>
          <p>
            The canonical URL is{" "}
            <Link href="/standards/evidence-tier/0.2.0">/standards/evidence-tier/0.2.0</Link>. The previous minor
            stays at <Link href="/standards/evidence-tier/0.1.1">/standards/evidence-tier/0.1.1</Link>. The superseded
            shape, including the freshness defect in erratum <Link href="/errata#e-001">E-001</Link>, stays at{" "}
            <Link href="/standards/evidence-tier/0.1.0">/standards/evidence-tier/0.1.0</Link>.
          </p>
        </section>
        <section>
          <h2>Calculator methods</h2>
          <CitationCard text={METHODS}>
            <Link href="/methods/reconstitution">Reconstitution</Link>
            <Link href="/methods/blend">Blend</Link>
            <Link href="/methods/pharmacokinetics">Pharmacokinetics</Link>
          </CitationCard>
          <p>
            The reference modules are MIT. Cite the method page for the written assumptions, and the repository for the
            code: <Link href="/open-source">open source</Link>. A single section can be named, for example the
            reconstitution formulas at{" "}
            <Link href="/methods/reconstitution#formulas">/methods/reconstitution#formulas</Link>.
          </p>
        </section>
        <section>
          <h2>Dataset snapshot, {longDate(DATASET_SNAPSHOT)}</h2>
          <CitationCard text={DATA}>
            <Link href="/data#compounds">Dataset citations and metadata</Link>
            <Link href="/data">All exports</Link>
          </CitationCard>
          <p>
            Name the file you used. Half-life inputs are{" "}
            <a href={`/data/${DATASET_SNAPSHOT}/pk-half-lives.json`}>pk-half-lives.json</a>. The trials index is{" "}
            <a href={`/data/${DATASET_SNAPSHOT}/trials-index.json`}>trials-index.json</a>, a reduced ClinicalTrials.gov extract that goes stale.
            Work that used an earlier snapshot should keep citing it; its files stay at their URLs.
            PubChem and ClinicalTrials.gov remain the upstream records.
          </p>
        </section>
      </div>
      <h2>How to cite the 2026 peptide trial statistics</h2>
      <p>
        For the matched full-year counts, cite the <Link href={reportPath + "#cite"}>research report</Link> and
        keep the January 1 to December 31 window. For your own analysis of individual studies, cite the{" "}
        <Link href={cohortPath + "#cite"}>dated trial cohort</Link> and describe your filters.
        Work that used the 16 December edition should keep citing the{" "}
        <Link href={priorReportPath}>preserved report</Link> and <Link href={priorCohortPath}>preserved cohort</Link>.
        Both current pages offer BibTeX, RIS and DataCite metadata.
      </p>
      <h2>Download the citation library</h2>
      <p>Import all {citationDownloads.length} references into Zotero or EndNote with RIS, or use BibTeX for LaTeX.
        The library includes dated datasets, pages and schema comparisons.</p>
      <div className={styles.actions}>
        <a href="/cite/records/library.ris" download>Download RIS</a>
        <a href="/cite/records/library.bib" download>Download BibTeX</a>
        <a href="/cite/records/catalog.json">Dataset catalog (JSON-LD)</a>
        <a href="/cite/records/releases.xml">Release feed (Atom)</a>
      </div>
      <h2>Page and dataset citations</h2>
      <CitationList records={citationDownloads.map(({ key, text, path, renderedUrl, dataset }) => ({ key, text, path, dataset, href: renderedUrl.slice(SITE.length) }))} />
    </article>
  );
}
