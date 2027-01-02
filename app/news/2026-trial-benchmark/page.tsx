import type { Metadata } from "next";
import Link from "next/link";
import { SITE, publisher } from "@/lib/site";
import { priorCohortPath, priorReportPath, reportPath } from "@/lib/trial-cohort";

const path = "/news/2026-trial-benchmark";
const title = "More studies, a small shift in registry share";
const description = "First postings for five peptide names rose 34.6% through December 16. Across ClinicalTrials.gov, interventional first postings rose 31.2% over the same period.";
const images = [{ url: "/reports/2026/share.png", width: 2340, height: 1380, type: "image/png",
  alt: "Studies naming one or more of five peptides per 10,000 interventional first postings, January 1 through December 16 each year" }];
export const metadata: Metadata = {
  title: "2026 trial benchmark for five peptides", description, alternates: { canonical: path },
  openGraph: { type: "article", title, description, url: path, images, publishedTime: "2026-12-17" },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function Announcement() {
  return <article className="prose">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "NewsArticle", headline: title,
      datePublished: "2026-12-17", author: publisher, publisher, description, image: SITE + images[0].url,
      url: SITE + path, isBasedOn: SITE + priorReportPath,
    }) }} />
    <p className="kicker">Project news · <time dateTime="2026-12-17">17 December 2026</time></p>
    <h1>{title}</h1>
    <p className="lede">ClinicalTrials.gov first posted 175 interventional studies naming at least one of five
      selected peptides from January 1 through December 16, 2026. That’s 45 more than in the same window in 2025.</p>
    <p>How much did those studies gain as a share of the registry? In our <Link href={priorReportPath}>16 December
      research benchmark</Link>, the count rose 34.6% while all interventional first postings grew 31.2%,
      from 30,405 to 39,903. The five-name cohort went from 42.76 to 43.86 per 10,000 postings,
      a relative increase of 2.6%.</p>
    <img src={images[0].url} alt={images[0].alt} width="2340" height="1380" />
    <h2>Two names dominate the comparison</h2>
    <p>Semaglutide or tirzepatide appeared in 174 of the 175 studies. The other names we searched for were
      teriparatide, tesamorelin and bremelanotide. A study can name a drug as a comparator. We counted each
      study once, even if it named several drugs.</p>
    <p>The timing matters too. At the end of June, the cohort’s share was lower than a year earlier.
      By September it was nearly level. December 16 is the cutoff for this edition.</p>
    <h2>Check the findings</h2>
    <p>Our <Link href={priorCohortPath}>899-study dataset</Link> covers all available posting dates through the cutoff.
      The screen can miss brand-only labels. First postings measure public disclosure and cannot establish
      study start dates, treatment effects or trends across all peptide research.</p>
    <p>We used <a href="https://clinicaltrials.gov/">ClinicalTrials.gov</a> records retrieved December 16, 2026.
      The <Link href={priorReportPath + "#press"}>press materials</Link> include the registry queries and graphics.
      Please credit the American Peptide Project and ClinicalTrials.gov and retain the comparison dates.</p>
    <p>A later <Link href={reportPath}>full-year edition</Link> uses a 31 December cutoff and a 29 December registry snapshot.
      The <Link href="/news/2026-full-year-benchmark">full-year announcement</Link> reports those counts.</p>
    <div className="hero-links">
      <Link href={priorReportPath}>Read the 16 December benchmark</Link>
      <a href="/reports/2026/peptide-research-2026.zip" download>Press kit (ZIP)</a>
    </div>
  </article>;
}
