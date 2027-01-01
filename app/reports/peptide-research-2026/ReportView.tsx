import Link from "next/link";
import { CitationCard } from "@/components/CitationTools";
import tools from "@/components/ResearchTools.module.css";
import { citation, citationFile, citationLicense } from "@/lib/citations";
import { longDate } from "@/lib/releases";
import { countWord, reportStats, type CohortRow, type CohortSummary, type Period } from "@/lib/report-stats";
import { PROJECT_NAME, SITE, publisher } from "@/lib/site";
import { Figures } from "./Figures";
import styles from "./report.module.css";

type Manifest = { total: number; row_count: number; retrieved_at: string; registry: { dataTimestamp: string } };

export function ReportView({
  path, cohortHref, cohortDir, reportDir, cohortDate, windowLabel, fullYear,
  periods, rows, summary, manifest, figures,
}: {
  path: string;
  cohortHref: string;
  cohortDir: string;
  reportDir: string;
  cohortDate: string;
  windowLabel: string;
  fullYear: boolean;
  periods: Period[];
  rows: CohortRow[];
  summary: CohortSummary;
  manifest: Manifest;
  figures: { charts: { key: string; label: string; title: string; scope: string; bars: { label: string; count: number }[] }[] };
}) {
  const stats = reportStats(periods, rows, summary, fullYear ? "12-31" : "12-16");
  const record = citation(path)!;
  const retrieved = longDate(manifest.retrieved_at.slice(0, 10));
  const registryDay = longDate(manifest.registry.dataTimestamp.slice(0, 10));
  const phaseName = (label: string) => label.replace("EARLY_PHASE1", "Early phase 1").replace("PHASE", "Phase ").replace("NA", "Not applicable");
  return <article className={styles.report}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "Report",
      headline: "Peptide research 2026: Five interventions on ClinicalTrials.gov",
      description: `From ${windowLabel}, 2026, ClinicalTrials.gov posted ${stats.current.cohort} new interventional studies naming at least one of five peptides.`,
      author: publisher, publisher, datePublished: cohortDate, license: citationLicense,
      isAccessibleForFree: true, url: SITE + path, image: SITE + `${reportDir}/share.png`,
      isBasedOn: [SITE + cohortDir + "/cohort.json", SITE + `${reportDir}/registry-counts.json`], inLanguage: "en",
    }) }} />
    <header>
      <p className="kicker">{PROJECT_NAME} · <time dateTime={cohortDate}>{longDate(cohortDate)}</time></p>
      <h1 className="page-title">Peptide research 2026</h1>
      <p className="lede">{fullYear ? "Full-year" : "Year-to-date"} statistics for five peptide interventions on ClinicalTrials.gov</p>
    </header>
    <div className={styles.spread}>
      <section className={styles.lead}>
        <p className="kicker">Share of interventional postings</p>
        <h2>{stats.current.per_10000.toFixed(2)} per 10,000</h2>
        <p>From {windowLabel}, 2026, ClinicalTrials.gov first posted {stats.current.cohort} studies
          in this cohort out of {stats.current.registry.toLocaleString("en-US")} interventional studies. In the same period in 2025, the count was
          {" "}{stats.previous.cohort} out of {stats.previous.registry.toLocaleString("en-US")}.</p>
        <p>Cohort postings rose <strong>{stats.cohortGrowth.toFixed(1)}%</strong> while all interventional postings rose <strong>{stats.registryGrowth.toFixed(1)}%</strong>.
          The cohort’s share went from {stats.previous.per_10000.toFixed(2)} to {stats.current.per_10000.toFixed(2)} per 10,000, a relative increase of <strong>{stats.shareGrowth.toFixed(1)}%</strong>.</p>
        <div className="hero-links">
          <a href={`${reportDir}/press-brief.pdf`} download>Press brief (PDF)</a>
          <Link href={cohortHref}>Explore {manifest.row_count} studies</Link>
          <a href="#cite">Cite this report</a>
        </div>
      </section>
      <Figures figures={figures} reportDir={reportDir} />
    </div>
    <section className={styles.comparison}>
      <h2>How much does the cutoff matter?</h2>
      <p>The cohort’s share was {stats.june.current.per_10000 < stats.june.previous.per_10000 ? "lower" : "not lower"} in the first half of 2026 than in the first half of 2025.
        By September the two years were {Math.abs(stats.september.current.per_10000 - stats.september.previous.per_10000) < 1 ? "nearly level" : "still apart"}.
        {fullYear ? " The full-year window is the planned close of this edition." : " The small December increase depends on the window chosen."}</p>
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
      <p>Each row includes the earlier months. These windows overlap. {fullYear ? "The December 31 figures cover the full year." : "The December figures cover a partial year."}</p>
    </section>
    <div className={styles.notes}>
      <section className="prose">
        <h2>Where the {stats.added} additional postings came from</h2>
        <p>From {windowLabel} in each year, studies naming semaglutide without tirzepatide rose
          from {stats.previous.semaglutide_without_tirzepatide} to {stats.current.semaglutide_without_tirzepatide}. Those naming tirzepatide without semaglutide rose from {stats.previous.tirzepatide_without_semaglutide} to {stats.current.tirzepatide_without_semaglutide}.
          Studies naming both rose from {countWord(stats.previous.both)} to {countWord(stats.current.both)}. Studies naming neither {stats.current.neither < stats.previous.neither ? "fell" : stats.current.neither > stats.previous.neither ? "rose" : "stayed"} from {countWord(stats.previous.neither)} to {countWord(stats.current.neither)}.</p>
        <p>That puts one or both names in <strong>{stats.named} of {stats.current.cohort}</strong> postings in 2026.
          The increase tells us little about the other three compounds. Phase 2 alone {stats.current.phase_2_only === stats.previous.phase_2_only
            ? `stayed at ${stats.current.phase_2_only}`
            : `rose from ${stats.previous.phase_2_only} to ${stats.current.phase_2_only}`},
          while phase 3 alone {stats.current.phase_3_only === stats.previous.phase_3_only
            ? `stayed at ${stats.current.phase_3_only}`
            : `went from ${stats.previous.phase_3_only} to ${stats.current.phase_3_only}`}.</p>
        <h2>Across the full cohort</h2>
        <p>Across all posting dates, {stats.bothNames} of {rows.length} studies ({stats.namedShare}%) named semaglutide or tirzepatide.
          The search also covered teriparatide, tesamorelin and bremelanotide. A study can name
          several drugs, including a comparator. We counted each NCT ID once in the overall total.</p>
        <h2>What the registry tells us</h2>
        <p>{phaseName(stats.phases[0][0])} was the largest single phase group ({stats.phases[0][1]} studies), followed by {phaseName(stats.phases[1][0]).toLowerCase()} ({stats.phases[1][1]}).
          We kept combined phases separate. A phase label alone says nothing about clinical benefit.</p>
        <p>{stats.conditions[0][0]} was the most common standardized condition tag ({stats.conditions[0][1]} studies), followed by {stats.conditions[1][0].toLowerCase()} ({stats.conditions[1][1]}).
          A study can carry several MeSH tags, and {summary.missing_mesh} studies had none.</p>
        <p>See <Link href="/standards/evidence-tier/examples#clinical-trials">how to evaluate a clinical trial
          claim</Link> using one of the records in this cohort.</p>
        <h2>How we counted</h2>
        <p>We screened {manifest.total.toLocaleString("en-US")} interventional records from <a href="https://clinicaltrials.gov/">ClinicalTrials.gov</a> on {retrieved}.
          The registry snapshot is dated {registryDay}.
          We required one of the five generic names in a drug or biological intervention label and skipped placebo, dummy and sham labels.
          This can miss studies listed only by brand name or development code.</p>
        <p>The share and year charts use the same {windowLabel} window each year. All other figures cover
          the full cohort. These results describe the five selected names and cannot establish an industry-wide trend.</p>
        <p>We divided distinct cohort IDs by all interventional studies first posted in the same window,
          including the cohort, and multiplied by 10,000. Both queries used the {registryDay} registry snapshot.
          Historical counts reflect records as classified on that date. Later edits can change them.</p>
        {fullYear && <p>We froze this edition on 31 December 2026 at 8:11 PM Central Time.
          ClinicalTrials.gov had not refreshed since {registryDay}, so studies first posted on 30 or 31 December
          were not yet in the registry. The <Link href="/reports/peptide-research-2026/2026-12-16">16 December edition</Link> stays
          at its own URL. Compared with that edition, this cohort adds three studies and keeps every earlier NCT ID.
          Twenty-eight shared records changed last-update date, status or an intervention label.
          Some registry denominators also moved by one or two studies.</p>}
        {!fullYear && <p>This is the preserved 16 December edition. The <Link href="/reports/peptide-research-2026">current report</Link> uses a later freeze.</p>}
        <p>First posting measures public disclosure, which may follow enrollment. We used all countries and statuses.
          The registry comparison gives context for posting volume. It does not adjust for changes in reporting practices or study mix.</p>
        <p>Review the <Link href={cohortHref + "#methods"}>selection rules</Link> or download
          the <a href={cohortDir + "/cohort.csv"} download>study-level CSV</a>.</p>
      </section>
      <aside className={tools.tools}>
        <h2 id="press">For journalists</h2>
        <div className="hero-links">
          <a href={`${reportDir}/peptide-research-2026.zip`} download>Download press kit (ZIP)</a>
        </div>
        <p>The kit includes the brief, five charts, data tables, registry queries and attribution guidance.</p>
        <p>Reuse the figures under <a href={citationLicense}>CC BY 4.0</a>.
          Credit the American Peptide Project and ClinicalTrials.gov, retain the cutoff date and note any changes.</p>
        <ul>{["share", "years", "compounds", "phases", "conditions"].map((key, i) =>
          <li key={key}><a download href={`${reportDir}/${key}.png`}>{["Registry share", "First postings", "Compounds", "Study phases", "Condition tags"][i]} (PNG)</a></li>)}</ul>
        <h2>Check the numbers</h2>
        <ul>
          <li><a href={`${reportDir}/benchmark.csv`} download>Matched counts and study mix (CSV)</a></li>
          <li><a href={`${reportDir}/registry-counts.json`}>Registry queries and totals (JSON)</a></li>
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
