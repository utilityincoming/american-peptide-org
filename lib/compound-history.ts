import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { indexRows, type Row } from "@/packages/compound-history/diff";
import { datasetSnapshots } from "@/lib/releases";

export const compoundHistoryPath = "/data/compound-history";

type Release = {
  date: string;
  previous?: string;
  notes?: Record<string, { reason: string; source: string }>;
};

// Release notes keyed by snapshot date, then by change id. Every dataset snapshot is a compound release.
const drugsAtFda = (number: string) =>
  `https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=${number}`;
const releaseNotes: Record<string, Release["notes"]> = {
  "2026-12-24": {
    "changed:cagrilintide:fda_approval_source_url": {
      reason: "Erratum E-005. Points to the application behind the corrected flag.", source: drugsAtFda("220573"),
    },
    "changed:cagrilintide:fda_approved": {
      reason: "Erratum E-005. Approved in combination with semaglutide as GLEMWAY, NDA 220573, on 17 December 2026.", source: drugsAtFda("220573"),
    },
    "changed:gonadorelin:fda_approved": {
      reason: "Erratum E-005. Approved as FACTREL, NDA 018123, on 30 September 1982. Since discontinued.", source: drugsAtFda("018123"),
    },
    "changed:sermorelin:fda_approved": {
      reason: "Erratum E-005. Approved as GEREF, NDA 019863, on 28 December 1990. Since discontinued.", source: drugsAtFda("019863"),
    },
  },
  "2026-12-23": {
    "changed:apitegromab:aliases": {
      reason: "Erratum E-003. SRK-439 is a different Scholar Rock antibody, not a name for apitegromab.",
      source: "https://investors.scholarrock.com/news-releases/news-release-details/scholar-rock-advance-antimyostatin-program-develop-novel",
    },
    "changed:apitegromab:fda_approved": {
      reason: "Erratum E-003. Approved as ISEMBYLD, BLA 761463, on 11 September 2026.", source: drugsAtFda("761463"),
    },
    "changed:secretin:fda_approved": {
      reason: "Erratum E-003. Human secretin is approved as CHIRHOSTIM, NDA 021256, since 9 April 2004.", source: drugsAtFda("021256"),
    },
    "changed:ss-31:fda_approved": {
      reason: "Erratum E-003. Elamipretide was approved as FORZINITY, NDA 215244, on 19 September 2025.", source: drugsAtFda("215244"),
    },
    "changed:thymalin:cas": {
      reason: "Erratum E-003. No registry consulted links 86402-19-7 to thymalin, so the value is null until one does.",
      source: "https://pubchem.ncbi.nlm.nih.gov/#query=86402-19-7",
    },
    "changed:cagrisema:fda_approved": {
      reason: "New approval, not a correction. Approved as GLEMWAY, NDA 220573, on 17 December 2026, after the previous snapshot.",
      source: drugsAtFda("220573"),
    },
  },
};

export const compoundReleases: readonly Release[] = datasetSnapshots.map(({ date }, i) => ({
  date,
  ...(i ? { previous: datasetSnapshots[i - 1].date } : {}),
  ...(releaseNotes[date] ? { notes: releaseNotes[date] } : {}),
}));

export function readCompoundSnapshot(date: string) {
  if (!compoundReleases.some((release) => release.date === date)) {
    throw new Error(`Unregistered compound snapshot: ${date}`);
  }
  const directory = join(process.cwd(), "public", "data", date);
  const manifest = JSON.parse(readFileSync(join(directory, "manifest.json"), "utf8")) as {
    id: string; snapshot: string; rowCount: number; files: { json: { url: string; sha256: string } };
  }[];
  const entry = manifest.find(({ id }) => id === "compounds");
  const file = readFileSync(join(directory, "compounds.json"));
  const url = `/data/${date}/compounds.json`;
  if (entry?.snapshot !== date || entry.files.json.url !== url ||
      entry.files.json.sha256 !== createHash("sha256").update(file).digest("hex")) {
    throw new Error(`Compound snapshot does not match its manifest: ${date}`);
  }
  const data = JSON.parse(file.toString("utf8")) as { version: string; compounds: Row[] };
  if (data.version !== date || indexRows(data.compounds).size !== entry.rowCount) {
    throw new Error(`Compound snapshot version or row count mismatch: ${date}`);
  }
  return { date, url, bytes: file.byteLength, rows: data.compounds, sha256: entry.files.json.sha256, manifest: `/data/${date}/manifest.json` };
}
