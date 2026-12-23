import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const readJson = (path) => JSON.parse(readFileSync(new URL(`../public/data/${path}`, import.meta.url), "utf8"));
const dates = readJson("snapshots.json").snapshots.map(({ date }) => date);

// Snapshots before this one were published without approval evidence or dated citations. They stay as they are.
const FIRST_CHECKED = "2026-12-23";
const checked = dates.filter((date) => date >= FIRST_CHECKED);
const FDA_HOSTS = ["www.accessdata.fda.gov", "www.fda.gov", "dailymed.nlm.nih.gov"];

/** Reasons a record's fda_approved value cannot be relied on. Empty when it has an FDA source and a check date. */
function approvalProblems(row, release) {
  const problems = [];
  if (typeof row.fda_approved !== "boolean") problems.push("fda_approved is not true or false");
  const url = typeof row.fda_approval_source_url === "string" && URL.canParse(row.fda_approval_source_url)
    ? new URL(row.fda_approval_source_url) : null;
  if (url?.protocol !== "https:" || !FDA_HOSTS.includes(url.hostname)) problems.push("no FDA or DailyMed source URL");
  const day = row.fda_checked_at;
  const valid = typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day))
    && new Date(day).toISOString().startsWith(day);
  if (!valid) problems.push("no check date");
  else if (day > release) problems.push(`checked after the ${release} release`);
  return problems;
}

const good = {
  slug: "x", fda_approved: false, fda_checked_at: "2026-12-23",
  fda_approval_source_url: "https://www.fda.gov/drugs/drug-approvals-and-databases/drugsfda-data-files",
};

test("the approval check rejects a missing, malformed or non-FDA source and a missing or impossible date", () => {
  assert.deepEqual(approvalProblems(good, "2026-12-23"), []);
  for (const change of [
    { fda_approval_source_url: undefined }, { fda_approval_source_url: null }, { fda_approval_source_url: "" },
    { fda_approval_source_url: "https://example.com/" }, { fda_checked_at: undefined }, { fda_checked_at: null },
    { fda_checked_at: "December 2026" }, { fda_checked_at: "2026-02-30" }, { fda_checked_at: "2027-01-01" },
    { fda_approved: null },
  ]) {
    assert.equal(approvalProblems({ ...good, ...change }, "2026-12-23").length, 1, JSON.stringify(change));
  }
});

for (const [name, path, release] of [
  ["the current table", "compounds.json", dates.at(-1)],
  ...checked.map((date) => [`snapshot ${date}`, `${date}/compounds.json`, date]),
]) {
  test(`${name}: every fda_approved value has a source URL and check date`, () => {
    const rows = readJson(path).compounds;
    assert.ok(rows.length);
    const problems = rows.flatMap((row) => approvalProblems(row, release).map((problem) => `${row.slug}: ${problem}`));
    assert.deepEqual(problems, []);
  });
}

/** The records from the newest evidence revision for a check date. */
function evidence(date) {
  const revision = (name) => Number(name.match(/-r(\d+)\.json$/)?.[1] ?? 1);
  const names = readdirSync(new URL("../public/data/sources/", import.meta.url))
    .filter((name) => name.startsWith(`fda-approvals-${date}`)).sort((a, b) => revision(a) - revision(b));
  return names.length ? readJson(`sources/${names.at(-1)}`).records : undefined;
}

test("each approval value and source matches the stored evidence for its check date", () => {
  for (const row of readJson("compounds.json").compounds) {
    const record = evidence(row.fda_checked_at)?.find(({ slug }) => slug === row.slug);
    assert.ok(record, `${row.slug}: no evidence for ${row.fda_checked_at}`);
    assert.deepEqual([record?.fda_approved, record?.source_url], [row.fda_approved, row.fda_approval_source_url], row.slug);
    // The flag means ever approved, so a product that is only discontinued still counts.
    assert.equal(row.fda_approved, record.drugs_at_fda !== "not listed", row.slug);
  }
});

test("dataset files cite their own dated URL", () => {
  for (const date of checked) {
    for (const { id, files } of readJson(`${date}/manifest.json`)) {
      const { citation } = readJson(`${date}/${id}.json`);
      assert.ok(citation.endsWith(` https://americanpeptide.org${files.json.url}`), citation);
    }
  }
});

test("the undated files match the current snapshot", () => {
  for (const id of ["compounds", "pk-half-lives", "trials-index"]) {
    assert.deepEqual(readJson(`${id}.json`), readJson(`${dates.at(-1)}/${id}.json`), id);
  }
  // The undated CSV predates the exporter and keeps its own list format.
  const [header, ...lines] = readFileSync(new URL("../public/data/compounds.csv", import.meta.url), "utf8").trim().split(/\r?\n/);
  const rows = readJson("compounds.json").compounds;
  assert.deepEqual(header.split(","), Object.keys(rows[0]).filter((key) => !key.startsWith("fda_approval_") && key !== "fda_checked_at")
    .concat("fda_approval_source_url", "fda_checked_at"));
  assert.equal(lines.length, rows.length);
  const csv = new Map(lines.map((line) => [line.split(",")[0], line]));
  for (const row of rows) {
    const flag = row.fda_approved ? "True" : "False";
    assert.ok(csv.get(row.slug)?.includes(`,${flag},`) && csv.get(row.slug).endsWith(`,${row.fda_approval_source_url},${row.fda_checked_at}`), row.slug);
  }
});
