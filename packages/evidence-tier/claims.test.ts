import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
// @ts-expect-error The build script is plain ESM without type declarations.
import { buildClaims } from "../../scripts/build-half-life-claims.mjs";

const require = createRequire(import.meta.url);
const Ajv2020 = require("ajv/dist/2020").default;
const addFormats = require("ajv-formats").default;

const publicFile = (path: string) => JSON.parse(readFileSync(new URL(`../../public${path}`, import.meta.url), "utf8"));
const newest = (dir: string, pattern: RegExp) => readdirSync(new URL(`../../public${dir}`, import.meta.url))
  .filter((name) => pattern.test(name)).sort().at(-1)!;

const schema = publicFile("/standards/evidence-tier/0.1.1/schema.json");
const ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true });
addFormats(ajv);
const validate = ajv.compile(schema);

const sourcesPath = `/data/sources/${newest("/data/sources", /^fda-label-half-lives-.*\.json$/)}`;
const sources = publicFile(sourcesPath);
const table = publicFile("/data/2026-11-18/pk-half-lives.json");
const published = publicFile(`/data/claims/${newest("/data/claims", /^pk-half-lives-.*\.json$/)}`);
const claims: any[] = published.claims;
const byId = new Map(claims.map((claim) => [claim.id, claim]));
const weight: Record<string, number> = { reference: 60, clinical: 50, preclinical: 40, third_party: 30, vendor_reported: 20, community: 10 };

test("the published claims file is exactly what the build script produces", () => {
  assert.deepEqual(buildClaims(table, sources, sourcesPath).document, published);
});

test("every half-life claim validates against schema 0.1.1", () => {
  for (const claim of claims) {
    assert.ok(validate(claim), `${claim.id}: ${ajv.errorsText(validate.errors)}`);
  }
  assert.equal(new Set(claims.map((claim) => claim.id)).size, claims.length, "claim ids are unique");
});

test("claims meet the ingest rules the schema cannot express (spec §9)", () => {
  for (const claim of claims) {
    if (weight[claim.tier] < weight.clinical) assert.ok(claim.scope_note.trim(), `${claim.id} scope_note`);
    assert.ok(Date.parse(claim.provenance.retrieved_at), `${claim.id} retrieved_at`);
  }
});

test("each clinical value matches the quoted label sentence", () => {
  const perUnit: Record<string, number> = { week: 168, day: 24, hour: 1, minute: 1 / 60 };
  for (const claim of claims.filter((c) => c.tier === "clinical")) {
    const excerpt = sources.excerpts.find((e: any) => claim.provenance.source_url === e.label_url);
    assert.ok(excerpt, `${claim.id} names a stored excerpt`);
    assert.ok(excerpt.sentence.includes(excerpt.phrase), `${claim.id} phrase is in the quoted sentence`);
    assert.ok(claim.provenance.method.includes(excerpt.sentence), `${claim.id} quotes the sentence`);
    const [, amount, unit] = excerpt.phrase.match(/(\d+(?:\.\d+)?) (week|day|hour|minute)s?\b/)!;
    assert.equal(claim.value, Math.round(Number(amount) * perUnit[unit] * 10000) / 10000, `${claim.id} conversion`);
  }
});

test("supersession follows spec §8", () => {
  for (const claim of claims.filter((c) => c.freshness === "superseded")) {
    const by = byId.get(claim.superseded_by);
    assert.ok(by, `${claim.id} names an existing claim`);
    assert.equal(by.field, claim.field);
    assert.ok(weight[by.tier] > weight[claim.tier], `${claim.id} is superseded by a strictly higher tier`);
    assert.ok(!claim.scope || !by.scope || claim.scope === by.scope, `${claim.id} scope is compatible`);
  }
});

test("every table row is either claimed or listed as not claimed", () => {
  const notClaimed = new Set(published.not_claimed.map((row: any) => row.slug));
  for (const row of table.records) {
    const claimed = claims.some((claim) => claim.id === `pk-half-life-${row.slug}-table-2026-11-18`);
    assert.notEqual(claimed, notClaimed.has(row.slug), row.slug);
    assert.equal(notClaimed.has(row.slug), row.half_life_hours_low === null);
  }
});

test("label values outside the table range are reported, and only tesamorelin disagrees today", () => {
  for (const check of published.table_checks) {
    const [low, high] = check.table_range_hours;
    assert.equal(check.agrees, check.label_hours >= low && check.label_hours <= high, check.claim);
  }
  // A new disagreement should be read and either corrected in the table or explained before this list changes.
  assert.deepEqual(published.summary.table_disagreements, [
    "pk-half-life-tesamorelin-egrifta-sv-2026-12-13",
    "pk-half-life-tesamorelin-egrifta-wr-2026-12-13",
  ]);
});
