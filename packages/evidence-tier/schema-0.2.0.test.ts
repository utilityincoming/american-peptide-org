import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const Ajv2020 = require("ajv/dist/2020").default;
const addFormats = require("ajv-formats").default;

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const claimSchema = read("./schema-0.2.0.json");
const collectionSchema = read("./collection-0.2.0.json");
const publicClaim = read("../../public/standards/evidence-tier/0.2.0/schema.json");
const publicCollection = read("../../public/standards/evidence-tier/0.2.0/collection.schema.json");

assert.deepEqual(publicClaim, claimSchema);
assert.deepEqual(publicCollection, collectionSchema);

const ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true });
addFormats(ajv);
const validateClaim = ajv.compile(claimSchema);
const validateCollection = ajv.compile(collectionSchema);

const older = [
  "../../public/standards/evidence-tier/0.1.1/examples/vendor-price.json",
  "../../public/standards/evidence-tier/0.1.1/examples/rodent-half-life.json",
  "../../public/data/examples/glutathione-formula-2026-11-28.json",
];

test("0.1.1 records remain valid under schema 0.2.0", () => {
  for (const path of older) {
    const claim = read(path);
    assert.equal(validateClaim(claim), true, `${path}: ${ajv.errorsText(validateClaim.errors)}`);
  }
});

test("0.2.0 examples match the claim and collection schemas", () => {
  const claim = read("../../public/standards/evidence-tier/0.2.0/examples/label-range.json");
  assert.equal(validateClaim(claim), true, ajv.errorsText(validateClaim.errors));
  assert.equal(claim.value, undefined);
  assert.equal(claim.provenance.source_type, "label");
  assert.equal(claim.provenance.retrieved_at, "2026-11-18");

  const collection = read("../../public/standards/evidence-tier/0.2.0/examples/collection.json");
  assert.equal(validateCollection(collection), true, ajv.errorsText(validateCollection.errors));
  const weights: Record<string, number> = {
    reference: 60, clinical: 50, preclinical: 40, third_party: 30, vendor_reported: 20, community: 10,
  };
  const floor = collection.claims.reduce((lowest: string, item: { tier: string }) =>
    weights[item.tier] < weights[lowest] ? item.tier : lowest, collection.claims[0].tier);
  assert.equal(collection.evidence_floor, floor);
});

test("0.2.0 rejects a claim with neither value nor range, and a 0.1.1 schema rejects the new example", () => {
  const claim = read("../../public/standards/evidence-tier/0.2.0/examples/label-range.json");
  const empty = { ...claim };
  delete empty.range;
  assert.equal(validateClaim(empty), false);

  const previous = new Ajv2020({ allErrors: true, allowUnionTypes: true });
  addFormats(previous);
  const validatePrevious = previous.compile(read("./schema-0.1.1.json"));
  assert.equal(validatePrevious(claim), false);
});
