import type { Metadata } from "next";
import Link from "next/link";
import { SITE, publisher } from "@/lib/site";
import { cohortPath, reportPath } from "@/lib/trial-cohort";

const path = "/news/2026-full-year-benchmark";
const title = "Full-year postings rose, and the registry share barely moved";
const description = "First postings for five peptide names rose 29.0% through December 31. Across ClinicalTrials.gov, interventional first postings rose 28.7% over the same period.";
const images = [{ url: "/reports/2026-12-31/share.png", width: 2340, height: 1380, type: "image/png",
  alt: "Studies naming one or more of five peptides per 10,000 interventional first postings, January 1 through December 31 each year" }];
export const metadata: Metadata = {
  title: "2026 full-year trial benchmark for five peptides", description, alternates: { canonical: path },
  openGraph: { type: "article", title, description, url: path, images, publishedTime: "2027-01-01" },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function FullYearAnnouncement() {
  return <article className="prose">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "NewsArticle", headline: title,
      datePublished: "2027-01-01", author: publisher, publisher, description, image: SITE + images[0].url,
      url: SITE + path, isBasedOn: SITE + reportPath,
    }) }} />
    <p className="kicker">Project news · <time dateTime="2027-01-01">1 January 2027</time></p>
    <h1>{title}</h1>
    <p className="lede">ClinicalTrials.gov first posted 178 interventional studies naming at least one of five
      selected peptides from January 1 through December 31, 2026. That’s 40 more than in the same window in 2025.</p>
    <p>How much did those studies gain as a share of the registry? In our <Link href={reportPath}>full-year
      research benchmark</Link>, the count rose 29.0% while all interventional first postings grew 28.7%,
      from 31,891 to 41,030. The five-name cohort went from 43.27 to 43.38 per 10,000 postings,
      a relative increase of 0.3%.</p>
    <img src={images[0].url} alt={images[0].alt} width="2340" height="1380" />
    <h2>Two names dominate the comparison</h2>
    <p>Semaglutide or tirzepatide appeared in 177 of the 178 studies. The other names we searched for were
      teriparatide, tesamorelin and bremelanotide. A study can name a drug as a comparator. We counted each
      study once, even if it named several drugs.</p>
    <p>The timing matters too. At the end of June, the cohort’s share was lower than a year earlier.
      By September it was nearly level. December 31 is the cutoff for this edition.</p>
    <h2>The registry had not yet posted 30 or 31 December</h2>
    <p>We froze the cohort at 8:11 PM Central Time on 31 December 2026. ClinicalTrials.gov was still dated
      29 December 2026. A recheck on 1 January 2027 found the same registry timestamp. The registry still
      listed no interventional first postings on 30 or 31 December, and none of the five names in that window.</p>
    <p>Those two days are not in this edition. When ClinicalTrials.gov refreshes, a later dated release can
      count them. The current files will stay at their URLs.</p>
    <h2>Check the findings</h2>
    <p>Our <Link href={cohortPath}>902-study dataset</Link> covers all available posting dates through the registry snapshot.
      The screen can miss brand-only labels. First postings measure public disclosure and cannot establish
      study start dates, treatment effects or trends across all peptide research.</p>
    <p>We used <a href="https://clinicaltrials.gov/">ClinicalTrials.gov</a> records retrieved 1 January 2027.
      The registry snapshot is dated 29 December 2026.
      The <Link href={reportPath + "#press"}>press materials</Link> include the registry queries and graphics.
      Please credit the American Peptide Project and ClinicalTrials.gov and retain the comparison dates.</p>
    <div className="hero-links">
      <Link href={reportPath}>Read the full-year benchmark</Link>
      <a href="/reports/2026-12-31/peptide-research-2026.zip" download>Press kit (ZIP)</a>
    </div>
  </article>;
}
