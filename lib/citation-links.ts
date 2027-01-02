import { CURRENT_SCHEMA, DATASET_SNAPSHOT, releases, releasePath } from "./releases";

import {
  cohortDate, cohortPath, cohortTitle, priorCohortDate, priorCohortPath, priorReportPath, reportPath, reportTitle,
} from "./trial-cohort";

export const publicationTitles = {
  [cohortPath]: cohortTitle,
  [priorCohortPath]: "ClinicalTrials.gov study cohort through 16 December 2026",
  [reportPath]: reportTitle,
  [priorReportPath]: "Peptide research 2026 through 16 December",
  "/": "American Peptide public methods",
  "/standards/evidence-tier": "Evidence Tier Schema release index",
  "/standards/evidence-tier/v0.1": "Evidence Tier Schema",
  "/standards/evidence-tier/0.1.0": "Evidence Tier Schema",
  "/standards/evidence-tier/0.1.1": "Evidence Tier Schema",
  "/standards/evidence-tier/0.2.0": "Evidence Tier Schema",
  "/standards/evidence-tier/examples": "How to evaluate peptide research claims",
  "/standards/evidence-tier/compare": "Evidence Tier Schema release comparison",
  "/standards/evidence-tier/validate": "Evidence Tier Schema validator",
  "/standards/evidence-tier/feedback": "Evidence Tier Schema feedback and open questions",
  "/methods": "Calculator methods",
  "/methods/reconstitution": "Peptide reconstitution calculator method",
  "/methods/averagine": "What is averagine in mass spectrometry?",
  "/methods/blend": "Blend draws",
  "/methods/blend-screen": "Beta blend screen",
  "/methods/pharmacokinetics": "Half-life in pharmacokinetics",
  "/data": "Open peptide research datasets",
  "/cite": "How to cite this record",
  "/changelog": "Public changelog",
  "/errata": "Errata",
  "/open-source": "Open-source reference modules",
};

export const datasetTitles: Record<string, string> = {
  compounds: "Compound identity table",
  "pk-half-lives": "Half-life inputs",
  "trials-index": "ClinicalTrials.gov snapshot",
};

export const paths = Object.keys(publicationTitles);

export type SchemaSelection = { from?: string; to: string };

// The browser needs only the selected record's key and display labels.
export function citationReference(path: string, selected?: SchemaSelection, snapshot = DATASET_SNAPSHOT) {
  if (path === reportPath) return {
    title: reportTitle, key: "peptide-research-2026", version: cohortDate, versions: cohortDate,
    snapshot: cohortDate, dataset: "",
  };
  if (path === priorReportPath) return {
    title: publicationTitles[priorReportPath], key: "peptide-research-2026--2026-12-16",
    version: priorCohortDate, versions: priorCohortDate, snapshot: priorCohortDate, dataset: "",
  };
  if (path === cohortPath) return {
    title: cohortTitle, key: `trial-cohort--${cohortDate}`, version: cohortDate, versions: cohortDate,
    snapshot: cohortDate, dataset: "trial-cohort",
  };
  if (path === priorCohortPath) return {
    title: publicationTitles[priorCohortPath], key: `trial-cohort--${priorCohortDate}`,
    version: priorCohortDate, versions: priorCohortDate, snapshot: priorCohortDate, dataset: "trial-cohort",
  };
  const dataset = path.startsWith("/data#") ? path.slice("/data#".length) : "";
  if (!Object.hasOwn(publicationTitles, path) && !Object.hasOwn(datasetTitles, dataset)) return null;
  const patch = releases.find(({ version }) => path === releasePath(version));
  const version = selected?.to ?? patch?.version ?? CURRENT_SCHEMA;
  const title = dataset ? datasetTitles[dataset] : publicationTitles[path as keyof typeof publicationTitles];
  const key = [path === "/" ? "home" : path.slice(1).replace(/[/#]/g, "-"),
    selected?.from, version, snapshot].filter(Boolean).join("--");
  const versions = selected?.from ? `${selected.from} and ${version}` : version;
  return { key, title, version, versions, dataset, snapshot };
}

export const citationFile = (key: string, ext: "bib" | "ris" | "json") => `/cite/records/${key}.${ext}`;
