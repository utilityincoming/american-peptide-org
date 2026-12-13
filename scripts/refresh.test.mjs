import assert from "node:assert/strict";
import test from "node:test";
import { excerptChanges } from "./fetch-label-half-lives.mjs";
import { indexFields, refreshTrials } from "./refresh-trials.mjs";

const study = (nctId, overallStatus, count) => ({
  protocolSection: {
    identificationModule: { nctId, briefTitle: `Study ${nctId}` },
    statusModule: { overallStatus },
    designModule: { phases: ["PHASE3"], enrollmentInfo: { count } },
    sponsorCollaboratorsModule: { leadSponsor: { name: "Sponsor" } },
  },
});

function withStudies(studies, run) {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ studies }));
  return run().finally(() => { globalThis.fetch = original; });
}

test("indexFields maps a v2 record onto the index columns", () => {
  assert.deepEqual(indexFields(study("NCT1", "RECRUITING", 10)), {
    nct_id: "NCT1", title: "Study NCT1", status: "RECRUITING", phases: ["PHASE3"], sponsor: "Sponsor", enrollment: 10,
  });
});

test("refreshTrials keeps rows and order, and reports a study under two terms once", async () => {
  const rows = [
    { query: "a", ...indexFields(study("NCT2", "RECRUITING", 5)) },
    { query: "a", ...indexFields(study("NCT1", "RECRUITING", 10)) },
    { query: "b", ...indexFields(study("NCT1", "RECRUITING", 10)) },
  ];
  await withStudies([study("NCT1", "COMPLETED", 10), study("NCT2", "RECRUITING", 5)], async () => {
    const { rows: refreshed, changes } = await refreshTrials(rows);
    assert.deepEqual(refreshed.map((row) => [row.query, row.nct_id, row.status]),
      [["a", "NCT2", "RECRUITING"], ["a", "NCT1", "COMPLETED"], ["b", "NCT1", "COMPLETED"]]);
    assert.deepEqual(changes, ['NCT1 status: "RECRUITING" → "COMPLETED"']);
  });
});

test("refreshTrials fails when a study is no longer returned", async () => {
  const rows = [{ query: "a", ...indexFields(study("NCT9", "RECRUITING", 1)) }];
  await withStudies([], () => assert.rejects(refreshTrials(rows), /NCT9 is no longer returned/));
});

test("excerptChanges ignores retrieval time and reports label changes", () => {
  const excerpt = { id: "fda-label-x", set_id: "s", spl_version: "1", effective_time: "20260101", labeler: "L", sentence: "t", hours: 1 };
  const before = { retrieved_at: "2026-12-13T00:00:00Z", excerpts: [excerpt] };
  assert.deepEqual(excerptChanges(before, { retrieved_at: "2027-01-03T00:00:00Z", excerpts: [excerpt] }), []);
  assert.deepEqual(excerptChanges(before, { excerpts: [{ ...excerpt, spl_version: "2" }] }), ['fda-label-x: spl_version "1" → "2"']);
  assert.deepEqual(excerptChanges(before, { excerpts: [] }), ["fda-label-x: removed"]);
});
