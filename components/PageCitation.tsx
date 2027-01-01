"use client";

import { isPublication } from "@/lib/publications";
import { SITE, SITE_NAME } from "@/lib/site";
import { usePathname } from "next/navigation";
import { citationReference, citationFile } from "@/lib/citation-links";
import { useSchemaSelection } from "./useSchemaSelection";
import { cohortPath, priorCohortPath, priorReportPath, reportPath } from "@/lib/trial-cohort";
import { EVIDENCE_ROOT } from "@/lib/releases";

// Keep printed comparisons and validator views tied to the selected releases.
// Only include recognized release parameters, never arbitrary search strings.
export function PrintSource() {
  const path = usePathname();
  const { version, from, to } = useSchemaSelection();
  // The static 404 can be served at any unknown URL.
  if (!isPublication(path)) return null;
  const query = path === `${EVIDENCE_ROOT}/validate` ? `?version=${version}`
    : path === `${EVIDENCE_ROOT}/compare` ? `?from=${from}&to=${to}` : "";
  return <div className="print-source">
    <strong>{SITE_NAME}</strong><span>{SITE}{path}{query}</span>
  </div>;
}

export default function PageCitation() {
  const path = usePathname();
  const { version, from, to } = useSchemaSelection();
  const selection = path === `${EVIDENCE_ROOT}/validate` ? { to: version }
    : path === `${EVIDENCE_ROOT}/compare` ? { from, to } : undefined;
  const record = citationReference(path, selection);
  if (!record) return null;
  return (
    <div className="footer-citation">
      <p className="footer-cite-links">
        <span className="footer-cite-label">Cite this page</span>
        <a href={citationFile(record.key, "bib")} download>BibTeX</a>
        <a href={citationFile(record.key, "ris")} download>RIS</a>
        <a href={citationFile(record.key, "json")}>DataCite</a>
      </p>
      <p className="footer-release">
        <span>{path !== cohortPath && path !== priorCohortPath && path !== reportPath && path !== priorReportPath && `Schema ${record.versions} · `}Snapshot {record.snapshot}</span>
      </p>
    </div>
  );
}
