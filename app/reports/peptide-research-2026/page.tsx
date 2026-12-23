import type { Metadata } from "next";
import Link from "next/link";
import { CitationCard } from "@/components/CitationTools";
import tools from "@/components/ResearchTools.module.css";
import { citation, citationFile, citationLicense } from "@/lib/citations";
import { cohortDate, cohortDir, cohortPath, reportPath, reportTitle } from "@/lib/trial-cohort";
import { PROJECT_NAME, SITE, publisher } from "@/lib/site";
import periods from "@/public/reports/2026/benchmark.json";
import { Figures } from "./Figures";
import styles from "./report.module.css";

const description = "From January 1 to December 16, 2026, ClinicalTrials.gov posted 175 new interventional studies naming at least one of five peptides. Compare 2025 and 2026.";
const chartAlt = "The five-peptide cohort rose from 42.76 to 43.86 per 10,000 interventional first postings between 2025 and 2026, through December 16 each year.";
const images = [{ url: "/reports/2026/share.png", type: "image/png", width: 2340, height: 1380, alt: chartAlt }];
export const metadata: Metadata = {
  title: "Peptide research statistics 2026", description, alternates: { canonical: reportPath },
  openGraph: { type: "website", url: reportPath, images },
  twitter: { card: "summary_large_image", images },
};
const record = citation(reportPath)!;

export default function ResearchReport() {
  return <article className={styles.report}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "Report", headline: reportTitle, description,
      author: publisher, publisher, datePublished: cohortDate, license: citationLicense,
      isAccessibleForFree: true, url: SITE + reportPath, image: SITE + images[0].url,
      isBasedOn: [SITE + cohortDir + "/cohort.json", SITE + "/reports/2026/registry-counts.json"], inLanguage: "en",
    }) }} />
    <header>
      <p className="kicker">{PROJECT_NAME} · <time dateTime={cohortDate}>16 December 2026</time></p>
      <h1 className="page-title">Peptide research 2026</h1>
      <p className="lede">Year-to-date statistics for five peptide interventions on ClinicalTrials.gov</p>
    </header>
    <div className={styles.spread}>
      <section className={styles.lead}>
        <p className="kicker">Share of interventional postings</p>
        <h2>43.86 per 10,000</h2>
        <p>From January 1 through December 16, 2026, ClinicalTrials.gov first posted 175 studies
          in this cohort out of 39,903 interventional studies. In the same period in 2025, the count was
          130 out of 30,405.</p>
        <p>Cohort postings rose <strong>34.6%</strong> while all interventional postings rose <strong>31.2%</strong>.
          The cohort’s share went from 42.76 to 43.86 per 10,000, a relative increase of <strong>2.6%</strong>.</p>
        <div className="hero-links">
          <a href="/reports/2026/press-brief.pdf" download>Press brief (PDF)</a>
          <Link href={cohortPath}>Explore 899 studies</Link>
          <a href="#cite">Cite this report</a>
        </div>
      </section>
      <Figures />
    </div>
    <section className={styles.comparison}>
      <h2>How much does the cutoff matter?</h2>
      <p>The cohort’s share was lower in the first half of 2026 than in the first half of 2025.
        By September the two years were nearly level. The small December increase depends on the window chosen.</p>
      <div className="table-scroll" role="region" aria-label="Matched posting windows" tabIndex={0}>
        <table>
          <caption>First postings since January 1 · Cohort count / all interventional postings</caption>
          <thead><tr><th scope="col">Through</th><th scope="col">2025</th><th scope="col">Per 10,000</th>
            <th scope="col">2026</th><th scope="col">Per 10,000</th></tr></thead>
          <tbody>{periods.filter(row => row.year === 2026).map(row => {
            const prior = periods.find(item => item.year === 2025 && item.through === row.through)!;
            return <tr key={row.through}>
              <th scope="row">{new Date("2026-" + row.through).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}</th>
              {[prior, row].flatMap(item => [
                <td key={item.year}>{item.cohort} / {item.registry.toLocaleString("en-US")}</td>,
                <td key={item.year + "share"}>{item.per_10000.toFixed(2)}</td>,
              ])}
            </tr>;
          })}</tbody>
        </table>
      </div>
      <p>Each row includes the earlier months. These windows overlap. The December figures cover a partial year.</p>
    </section>
    <div className={styles.notes}>
      <section className="prose">
        <h2>Where the 45 additional postings came from</h2>
        <p>From January 1 through December 16 in each year, studies naming semaglutide without tirzepatide rose
          from 76 to 107. Those naming tirzepatide without semaglutide rose from 45 to 60.
          Studies naming both rose from six to seven. Studies naming neither fell from three to one.</p>
        <p>That puts one or both names in <strong>174 of 175</strong> postings in 2026.
          The increase tells us little about the other three compounds. Phase 2 alone rose from 36 to 54,
          while phase 3 alone stayed at 28.</p>
        <h2>Across the full cohort</h2>
        <p>Across all posting dates, 753 of 899 studies (83.8%) named semaglutide or tirzepatide.
          The search also covered teriparatide, tesamorelin and bremelanotide. A study can name
          several drugs, including a comparator. We counted each NCT ID once in the overall total.</p>
        <h2>What the registry tells us</h2>
        <p>Phase 3 was the largest single phase group (232 studies), followed by phase 2 (220).
          We kept combined phases separate. A phase label alone says nothing about clinical benefit.</p>
        <p>Obesity was the most common standardized condition tag (319 studies), followed by type 2 diabetes (245).
          A study can carry several MeSH tags, and 71 studies had none.</p>
        <p>See <Link href="/standards/evidence-tier/examples#clinical-trials">how to evaluate a clinical trial
          claim</Link> using one of the records in this cohort.</p>
        <h2>How we counted</h2>
        <p>We screened 1,075 interventional records from <a href="https://clinicaltrials.gov/">ClinicalTrials.gov</a> on December 16, 2026.
          We required one of the five generic names in a drug or biological intervention label and skipped placebo, dummy and sham labels.
          This can miss studies listed only by brand name or development code.</p>
        <p>The share and year charts use the same January 1 to December 16 window each year. All other figures cover
          the full cohort. These results describe the five selected names and cannot establish an industry-wide trend.</p>
        <p>We divided distinct cohort IDs by all interventional studies first posted in the same window,
          including the cohort, and multiplied by 10,000. Both queries used the December 16 registry snapshot.
          Historical counts reflect records as classified on that date. Later edits can change them.</p>
        <p>First posting measures public disclosure, which may follow enrollment. We used all countries and statuses.
          The registry comparison gives context for posting volume. It does not adjust for changes in reporting practices or study mix.</p>
        <p>Review the <Link href={cohortPath + "#methods"}>selection rules</Link> or download
          the <a href={cohortDir + "/cohort.csv"} download>study-level CSV</a>.</p>
      </section>
      <aside className={tools.tools}>
        <h2 id="press">For journalists</h2>
        <div className="hero-links">
          <a href="/reports/2026/peptide-research-2026.zip" download>Download press kit (ZIP)</a>
        </div>
        <p>The kit includes the brief, five charts, data tables, registry queries and attribution guidance.</p>
        <p>Reuse the figures under <a href={citationLicense}>CC BY 4.0</a>.
          Credit the American Peptide Project and ClinicalTrials.gov, retain the cutoff date and note any changes.</p>
        <ul>{["share", "years", "compounds", "phases", "conditions"].map((key, i) =>
          <li key={key}><a download href={`/reports/2026/${key}.png`}>{["Registry share", "First postings", "Compounds", "Study phases", "Condition tags"][i]} (PNG)</a></li>)}</ul>
        <h2>Check the numbers</h2>
        <ul>
          <li><a href="/reports/2026/benchmark.csv" download>Matched counts and study mix (CSV)</a></li>
          <li><a href="/reports/2026/registry-counts.json">Registry queries and totals (JSON)</a></li>
        </ul>
        <h2 id="cite">Cite this report</h2>
        <CitationCard text={record.text}>
          <a href={citationFile(record.key, "bib")} download>BibTeX</a>
          <a href={citationFile(record.key, "ris")} download>RIS</a>
          <a href={citationFile(record.key, "json")}>DataCite metadata</a>
        </CitationCard>
      </aside>
    </div>
  </article>;
}
