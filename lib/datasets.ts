import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DATASET_SNAPSHOT } from "@/lib/releases";

type FileEntry = { url: string; sha256: string };
export type DatasetEntry = {
  id: string;
  title: string;
  snapshot: string;
  license: string;
  rowCount: number;
  rowKey: string;
  files: Record<"json" | "csv" | "parquet", FileEntry>;
  rowSchema: { properties: Record<string, unknown> };
};

const read = (...parts: string[]) => JSON.parse(readFileSync(join(process.cwd(), "public", ...parts), "utf8"));

/** The manifest of a dated snapshot, by default the current one. Server components only. */
export function readManifest(date = DATASET_SNAPSHOT): DatasetEntry[] {
  return read("data", date, "manifest.json");
}

/** When the rows were last read from their upstream source, from the dated file itself. Null if it does not say. */
export function retrievedAt({ files }: DatasetEntry): string | null {
  const { retrieved_at, retrieved } = read(files.json.url);
  return retrieved_at ?? retrieved ?? null;
}

export type ClaimRelease = { version: string; table: string; sources: string; errata?: string[] };

/** Half-life claim releases, oldest first. scripts/refresh-datasets.mjs appends to the JSON file. */
export const readClaimReleases = (): ClaimRelease[] => read("data", "claims", "releases.json").releases;
export const readClaims = (version: string) => read("data", "claims", `pk-half-lives-${version}.json`);
