import type { Metadata } from "next";
import { priorCohortDate, priorCohortDir, priorCohortPath, priorReportDir, priorReportPath } from "@/lib/trial-cohort";
import periods from "@/public/reports/2026/benchmark.json";
import figures from "@/public/reports/2026/figures.json";
import manifest from "@/public/data/trial-cohort/2026-12-16/manifest.json";
import rows from "@/public/data/trial-cohort/2026-12-16/cohort.json";
import summary from "@/public/data/trial-cohort/2026-12-16/summary.json";
import { ReportView } from "../ReportView";

const description = "From January 1 to December 16, 2026, ClinicalTrials.gov posted 175 new interventional studies naming at least one of five peptides. Compare 2025 and 2026.";
const chartAlt = "The five-peptide cohort rose from 42.76 to 43.86 per 10,000 interventional first postings between 2025 and 2026, through December 16 each year.";
const images = [{ url: "/reports/2026/share.png", type: "image/png", width: 2340, height: 1380, alt: chartAlt }];
export const metadata: Metadata = {
  title: "Peptide research statistics through 16 December 2026", description,
  alternates: { canonical: priorReportPath },
  openGraph: { type: "website", url: priorReportPath, images },
  twitter: { card: "summary_large_image", images },
};

export default function DecemberReport() {
  return <ReportView
    path={priorReportPath} cohortHref={priorCohortPath} cohortDir={priorCohortDir} reportDir={priorReportDir}
    cohortDate={priorCohortDate} windowLabel="January 1 through December 16" fullYear={false}
    periods={periods} rows={rows} summary={summary} manifest={manifest} figures={figures}
  />;
}
