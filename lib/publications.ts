import { citationReference, datasetTitles, paths } from "./citation-links";
import { CURRENT_SCHEMA, datasetSnapshots, EVIDENCE_ROOT, releases, releasePath } from "./releases";

// Reuse the publication and dataset registries so the index ships with the
// static site. No query or browsing history needs to leave the browser.
const categories = ["Standards", "Methods", "Data", "Project"] as const;
export const filters = ["All", ...categories] as const;
type Category = typeof categories[number];

function entry(path: string, title: string, category: Category, keywords = "") {
  return { path, title, category, keywords };
}

const aliases: Record<string, string> = {
  "/reports/peptide-research-2026": "report peptide trials registry statistics charts press research year phase benchmark",
  "/reports/peptide-research-2026/2026-12-16": "archive december 16 edition preserved report",
  "/data/trial-cohort/2026-12-16": "archive december 16 cohort preserved studies",
  "/cite": "citations bibtex datacite metadata",
  "/errata": "corrections e-001 e-002 e-003 e-004 e-005",
  "/changelog": "release notes versioning updates",
  "/data/trial-cohort": "clinicaltrials.gov clinical trials database registry interventional studies semaglutide tirzepatide bremelanotide tesamorelin teriparatide",
  "/data": "exports downloads snapshots csv json parquet",
  "/methods/pharmacokinetics": "pk half life peptide calculator elimination single compartment single-compartment",
  "/methods/reconstitution": "concentration dilution units",
  "/methods/averagine": "peptide isotope pattern envelope glutathione molecular formula",
  [EVIDENCE_ROOT + "/examples"]: "evidence tier schema examples clinical trial classification provenance",
  [EVIDENCE_ROOT + "/validate"]: "validate json",
  [EVIDENCE_ROOT + "/compare"]: "compare changes differences",
};

function publication(path: string) {
  const category = path.startsWith(EVIDENCE_ROOT) ? "Standards"
    : path.startsWith("/methods") ? "Methods" : path.startsWith("/data") || path.startsWith("/reports") ? "Data" : "Project";
  let title = citationReference(path)!.title;
  const release = releases.find(item => path === releasePath(item.version));
  if (release) title += " " + release.version;
  if (path.endsWith("/v0.1")) title += " v0.1";
  if (path === "/") title = "American Peptide home";
  return entry(path, title, category, aliases[path] ?? "");
}

const featured = [EVIDENCE_ROOT, "/methods", "/data", "/cite", "/changelog", "/errata"];
const publications = [
  ...featured.map(publication),
  ...paths.filter(path => !featured.includes(path)).map(publication),
  entry("/news/evidence-tier-0-2-0", "Evidence Tier Schema 0.2.0 answers the half-life questions", "Project", "news announcement schema release 0.2.0"),
  entry("/news/2026-full-year-benchmark", "Full-year postings rose, and the registry share barely moved", "Project", "news announcement 2026 full year press december 31"),
  entry("/news/2026-trial-benchmark", "More studies, a small shift in registry share", "Project", "news announcement 2026 press december 16"),
  entry("/about", "About the American Peptide Project", "Project", "license licensing reuse publisher contact affiliation"),
  entry("/privacy", "Privacy", "Project", "analytics cookies data collection"),
  entry("/data/compound-history", "Compound identity release history", "Data", "snapshots checksum"),
  entry("/data/claims/pk-half-lives", "Half-life claims", "Data", "half lives"),
  ...datasetSnapshots.map(({ date }) =>
    entry("/data/compound-history/" + date, "Compound identity release · " + date, "Data", "snapshot checksum")),
  ...Object.entries(datasetTitles).map(([id, title]) => entry("/data#" + id, title, "Data", "download")),
];

export function isPublication(path: string) {
  return publications.some(item => item.path === path);
}

export function findPublications(query: string, filter: typeof filters[number]) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return publications.filter(({ title, path, category, keywords }) => {
    if (filter !== "All" && category !== filter) return false;
    const version = path === releasePath(CURRENT_SCHEMA) ? "current" : "";
    const index = [title, category, path, keywords, version].join(" ").toLowerCase();
    return words.every(word => index.includes(word));
  });
}
