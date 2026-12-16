"use client";

import { usePathname } from "next/navigation";
import { citationReference, citationFile } from "@/lib/citation-links";
import { useSchemaSelection } from "./useSchemaSelection";
import { DATASET_SNAPSHOT, EVIDENCE_ROOT } from "@/lib/releases";

export default function PageCitation() {
  const path = usePathname();
  const { version, from, to } = useSchemaSelection();
  const selection = path === `${EVIDENCE_ROOT}/validate` ? { to: version }
    : path === `${EVIDENCE_ROOT}/compare` ? { from, to } : undefined;
  const record = citationReference(path, selection);
  if (!record) return null;
  return (
    <p className="footer-citation">
      <a href={citationFile(record.key, "bib")} download>Cite this page (BibTeX)</a>
      <a href={citationFile(record.key, "json")}>DataCite metadata</a>
      <span>Schema {record.versions} · Snapshot {DATASET_SNAPSHOT}</span>
    </p>
  );
}
