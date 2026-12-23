// Refresh the upstream-backed datasets and, if anything changed, publish a
// new dated snapshot.
//
//   node scripts/refresh-datasets.mjs
//
// 1. Re-query the trials index studies by NCT ID (scripts/refresh-trials.mjs).
// 2. Re-fetch the FDA label excerpts. A phrase that no longer appears fails the
//    run, as it does in fetch-label-half-lives.mjs.
// 3. If neither changed, stop. No files are written.
// 4. Otherwise release snapshot <today>: bump the dataset versions, run
//    scripts/export-datasets.py, append to public/data/snapshots.json, and, if a
//    label changed, write the new excerpts and add a half-life claims release.
//
// The compound identity table and the half-life table are carried forward
// unchanged; they are edited by hand. Published snapshots are never rewritten.
//
// Environment: PYTHON (default python3) runs the export. REFRESH_NOW overrides
// the clock, for testing. GITHUB_OUTPUT and REFRESH_SUMMARY_FILE, when set,
// receive the outcome for the scheduled workflow.

import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { excerptChanges, fetchExcerpts, writeExcerpts } from "./fetch-label-half-lives.mjs";
import { METHOD_NOTE, refreshTrials } from "./refresh-trials.mjs";

const SITE = "https://americanpeptide.org";
const DATA = "public/data";
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
const longDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function output(values) {
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(values).map(([k, v]) => `${k}=${v}\n`).join(""));
  }
}

// Edit one line of a file whose formatting must be kept. The old text must occur exactly once.
function replaceOnce(path, before, after) {
  const text = readFileSync(path, "utf8");
  const count = text.split(before).length - 1;
  if (count !== 1) throw new Error(`${path}: expected one ${JSON.stringify(before)}, found ${count}`);
  writeFileSync(path, text.replace(before, after));
}

async function main() {
  const now = process.env.REFRESH_NOW ? new Date(process.env.REFRESH_NOW) : new Date();
  const retrievedAt = now.toISOString().replace(/\.\d{3}Z$/, "Z");
  const date = retrievedAt.slice(0, 10);

  const index = readJson(`${DATA}/snapshots.json`);
  const current = index.snapshots.at(-1).date;
  if (date <= current) {
    console.log(`Snapshot ${current} is already current for ${date}. Nothing to do.`);
    output({ changed: "false" });
    return;
  }

  const trials = readJson(`${DATA}/trials-index.json`);
  const { rows, changes: trialChanges } = await refreshTrials(trials.studies);

  const claimReleases = readJson(`${DATA}/claims/releases.json`);
  const lastSources = claimReleases.releases.at(-1).sources;
  const excerpts = await fetchExcerpts(now);
  const labelChanges = excerptChanges(readJson(`${DATA}/sources/fda-label-half-lives-${lastSources}.json`), excerpts);

  if (!trialChanges.length && !labelChanges.length) {
    console.log(`No upstream changes since snapshot ${current}. Nothing to do.`);
    output({ changed: "false" });
    return;
  }
  if (existsSync(`${DATA}/${date}`)) throw new Error(`${DATA}/${date} already exists`);

  // Trials index: rewritten whole; the file round-trips through JSON.stringify.
  writeJson(`${DATA}/trials-index.json`, {
    ...trials,
    version: date,
    retrieved_at: retrievedAt,
    note: METHOD_NOTE,
    citation: `American Peptide Project. Trials index snapshot, ${longDate(date)}. ${SITE}/data/${date}/trials-index.json`,
    studies: rows,
  });
  // Hand-edited tables: change only the version and its dated citation, keeping their formatting.
  for (const name of ["compounds", "pk-half-lives"]) {
    replaceOnce(`${DATA}/${name}.json`, `"version": "${current}"`, `"version": "${date}"`);
    const cited = (snapshot) => `Version ${snapshot}. ${SITE}/data/${snapshot}/${name}.json`;
    replaceOnce(`${DATA}/${name}.json`, cited(current), cited(date));
  }

  execFileSync(process.env.PYTHON ?? "python3", ["-I", "scripts/export-datasets.py"], { stdio: "inherit" });

  const notes = [];
  if (trialChanges.length) notes.push(...trialChanges.map((change) => `Trials index: ${change}.`));
  else notes.push("Trials index: no study changed; re-queried by NCT ID.");
  if (labelChanges.length) {
    writeExcerpts(excerpts);
    const taken = new Set(claimReleases.releases.map((release) => release.version));
    let version = date;
    for (let n = 2; taken.has(version); n++) version = `${date}-r${n}`;
    claimReleases.releases.push({ version, table: date, sources: date });
    writeJson(`${DATA}/claims/releases.json`, claimReleases);
    execFileSync(process.execPath, ["scripts/build-half-life-claims.mjs"], { stdio: "inherit" });
    notes.push(...labelChanges.map((change) => `FDA label excerpt ${change}.`));
    notes.push(`Half-life claims release ${version} is built from the new excerpts.`);
  }
  notes.push("Compound identity and half-life inputs are carried forward unchanged.");

  index.snapshots.push({ date, changes: notes });
  writeJson(`${DATA}/snapshots.json`, index);

  const summary = [`Dataset snapshot ${date} (previous: ${current}).`, "", ...notes.map((note) => `- ${note}`)].join("\n");
  if (process.env.REFRESH_SUMMARY_FILE) writeFileSync(process.env.REFRESH_SUMMARY_FILE, `${summary}\n`);
  console.log(summary);
  output({ changed: "true", date });
}

await main();
