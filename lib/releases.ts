export const EVIDENCE_ROOT = "/standards/evidence-tier";
import snapshotIndex from "@/public/data/snapshots.json";

/** Every published dataset snapshot, oldest first. scripts/refresh-datasets.mjs appends to the JSON file. */
export const datasetSnapshots: readonly { date: string; changes?: string[] }[] = snapshotIndex.snapshots;
export const DATASET_SNAPSHOT = datasetSnapshots[datasetSnapshots.length - 1].date;

/** "2026-12-13" → "13 December 2026". */
export const longDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const releases = [
  { version: "0.1.0", date: "2026-11-18", notes: "evidence-tier-0.1.0", terms: {} },
  {
    version: "0.1.1", date: "2026-11-18", notes: "evidence-tier-0.1.1",
    terms: {
      scope: { status: "added", anchor: "3-the-claim-record" },
      "estimate_kind.commercial": { status: "changed", anchor: "4-freshness-and-revalidation", erratum: "e-001" },
      freshness: { status: "changed", anchor: "4-freshness-and-revalidation", erratum: "e-001" },
    },
  },
  {
    version: "0.2.0", date: "2027-01-01", notes: "evidence-tier-0.2.0",
    terms: {
      formulation: { status: "added", anchor: "3-the-claim-record" },
      value: { status: "changed", anchor: "3-the-claim-record" },
      "provenance.source_type.label": { status: "added", anchor: "7-bridges" },
      "provenance.retrieved_at": { status: "changed", anchor: "4-freshness-and-revalidation" },
      "provenance.schema_version": { status: "changed", anchor: "3-the-claim-record" },
    },
  },
] as const satisfies readonly {
  version: string;
  date: string;
  notes: string;
  terms: Record<string, { status: "added" | "changed" | "deprecated"; anchor: string; erratum?: string }>;
}[];

export const CURRENT_SCHEMA = releases[releases.length - 1].version;
/** Renders the same text as a pinned release, which is the canonical URL. Left out of the sitemap. */
export const SPEC_ALIAS = `${EVIDENCE_ROOT}/v0.1`;
export const releasePath = (version: string) => `${EVIDENCE_ROOT}/${version}`;
