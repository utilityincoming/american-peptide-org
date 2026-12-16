import { CURRENT_SCHEMA, DATASET_SNAPSHOT, releases, releasePath } from "./releases";

const titles = {
  "/": "American Peptide public methods",
  "/standards/evidence-tier": "Evidence Tier Schema release index",
  "/standards/evidence-tier/v0.1": "Evidence Tier Schema",
  "/standards/evidence-tier/0.1.0": "Evidence Tier Schema",
  "/standards/evidence-tier/0.1.1": "Evidence Tier Schema",
  "/standards/evidence-tier/examples": "Evidence Tier Schema example claims",
  "/standards/evidence-tier/compare": "Evidence Tier Schema release comparison",
  "/standards/evidence-tier/validate": "Evidence Tier Schema validator",
  "/standards/evidence-tier/feedback": "Evidence Tier Schema feedback and open questions",
  "/methods": "Calculator methods",
  "/methods/reconstitution": "Reconstitution",
  "/methods/blend": "Blend draws",
  "/methods/blend-screen": "Beta blend screen",
  "/methods/pharmacokinetics": "Single-compartment pharmacokinetics",
  "/data": "Dataset exports",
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

export const paths = Object.keys(titles);

export type SchemaSelection = { from?: string; to: string };

// The browser needs only the selected record's key and display labels.
export function citationReference(path: string, selected?: SchemaSelection, snapshot = DATASET_SNAPSHOT) {
  const dataset = path.startsWith("/data#") ? path.slice("/data#".length) : "";
  if (!Object.hasOwn(titles, path) && !Object.hasOwn(datasetTitles, dataset)) return null;
  const patch = releases.find(({ version }) => path === releasePath(version));
  const version = selected?.to ?? patch?.version ?? CURRENT_SCHEMA;
  const title = dataset ? datasetTitles[dataset] : titles[path as keyof typeof titles];
  const key = [path === "/" ? "home" : path.slice(1).replace(/[/#]/g, "-"),
    selected?.from, version, snapshot].filter(Boolean).join("--");
  const versions = selected?.from ? `${selected.from} and ${version}` : version;
  return { key, title, version, versions, dataset, snapshot };
}

export const citationFile = (key: string, ext: "bib" | "ris" | "json") => `/cite/records/${key}.${ext}`;
