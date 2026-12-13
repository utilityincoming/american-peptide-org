// Fetch the half-life sentence from each FDA prescribing label that backs a
// row of the calculator half-life table, and save it as dated source evidence.
//
//   node scripts/fetch-label-half-lives.mjs
//
// Writes public/data/sources/fda-label-half-lives-<date>.json. The run fails,
// and writes nothing, if a label is missing or no longer contains the stated
// phrase. Commit the new file, then run scripts/build-half-life-claims.mjs.
//
// Each entry names one SPL set id. The phrase must occur verbatim in the
// label's pharmacokinetics or clinical pharmacology text. `hours` is the
// phrase converted to hours; `range_hours` is set only when the label states
// a range.

import { mkdirSync, writeFileSync } from "node:fs";

const OPENFDA = "https://api.fda.gov/drug/label.json";
const DAILYMED = "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=";

export const LABELS = [
  { slug: "semaglutide", set_id: "42bdd912-2393-44c4-b7e0-47672ca28991",
    phrase: "With an elimination half-life of approximately 1 week", hours: 168, conversion: "1 week = 168 h" },
  { slug: "liraglutide", set_id: "5a9ef4ea-c76a-4d34-a604-27c5b505f5a4",
    phrase: "with an elimination half-life of approximately 13 hours", hours: 13, conversion: "stated in hours" },
  { slug: "tirzepatide", set_id: "0818426a-53eb-4db7-9609-bbae1e7a3964",
    phrase: "with an elimination half-life of approximately 5 days", hours: 120, conversion: "5 days = 120 h" },
  { slug: "dulaglutide", set_id: "af4e38a6-ad3f-480c-ae82-5ac6c7735b99",
    phrase: "The elimination half-life of dulaglutide was approximately 5 days", hours: 120, conversion: "5 days = 120 h" },
  { slug: "exenatide", set_id: "53d03c03-ebf7-418d-88a8-533eabd2ee4f",
    phrase: "the mean terminal half-life is 2.4 hours", hours: 2.4, conversion: "stated in hours" },
  { slug: "pramlintide", set_id: "4aea30ff-eb0d-45c1-b114-3127966328ff",
    phrase: "the half-life of pramlintide is approximately 48 minutes", hours: 0.8, conversion: "48 min = 0.8 h" },
  { slug: "tesamorelin", set_id: "3d783378-b02d-4f19-99dd-0fc91a042224", variant: "egrifta-sv",
    phrase: "Mean elimination half-life (t 1/2 ) of tesamorelin was 8 minutes", hours: 0.1333, conversion: "8 min = 0.1333 h, rounded to 4 places" },
  { slug: "tesamorelin", set_id: "839334d3-8c1d-4c26-9036-2ab524a6ea75", variant: "egrifta-wr",
    phrase: "Mean elimination half-life (t1/2) of tesamorelin was 11 minutes", hours: 0.1833, conversion: "11 min = 0.1833 h, rounded to 4 places" },
  { slug: "pt-141", set_id: "f1d0c1b5-2f39-4bad-a6a4-0066e3ad5dcf",
    phrase: "mean terminal half-life of bremelanotide is approximately 2.7 hours (range: 1.9– 4.0 hours)", hours: 2.7, range_hours: [1.9, 4.0], conversion: "stated in hours" },
  { slug: "teriparatide", set_id: "aae667c5-381f-4f92-93df-2ed6158d07b0",
    phrase: "The half-life of teriparatide in serum was approximately 1 hour when administered by subcutaneous injection", hours: 1, conversion: "stated in hours" },
];

const normalize = (text) => text.replace(/\s+/g, " ").trim();

function sentenceAround(text, phrase) {
  const at = text.indexOf(phrase);
  // Sentence ends are ". " followed by a capital; decimals such as "2.4" are not ends.
  const before = text.slice(0, at + 1);
  const start = Math.max(...[...before.matchAll(/\.\s(?=[A-Z])/g)].map((m) => m.index + 2), 0);
  const tail = text.slice(at + phrase.length);
  const end = tail.search(/\.(\s|$)/);
  const sentence = text.slice(start, at + phrase.length + (end < 0 ? tail.length : end + 1)).trim();
  // openFDA flattens subsection headings into the text; drop one that leads the sentence.
  return sentence.replace(/^(Metabolism and Elimination|Elimination)\s*(—\s*)?(?=[A-Z])/, "");
}

async function fetchLabel({ set_id }) {
  const url = `${OPENFDA}?search=set_id:%22${set_id}%22&limit=1`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${set_id}: openFDA answered ${response.status}`);
  const [label] = (await response.json()).results ?? [];
  if (!label) throw new Error(`${set_id}: no label returned`);
  return { url, label };
}

/** Fetch every label and return the excerpt document. Throws if a label or phrase is missing. */
export async function fetchExcerpts(now = new Date()) {
  const retrievedAt = now.toISOString().replace(/\.\d{3}Z$/, "Z");
  const excerpts = [];
  for (const entry of LABELS) {
    const { url, label } = await fetchLabel(entry);
    const text = normalize([...(label.pharmacokinetics ?? []), ...(label.clinical_pharmacology ?? [])].join(" "));
    if (!text.includes(entry.phrase)) throw new Error(`${entry.slug} ${entry.set_id}: phrase not found in current label`);
    const { openfda = {} } = label;
    excerpts.push({
      id: `fda-label-${entry.slug}${entry.variant ? `-${entry.variant}` : ""}`,
      slug: entry.slug,
      brand_name: openfda.brand_name?.[0] ?? null,
      generic_name: openfda.generic_name?.[0] ?? null,
      labeler: openfda.manufacturer_name?.[0] ?? null,
      route: openfda.route ?? [],
      set_id: label.set_id,
      spl_version: label.version ?? null,
      effective_time: label.effective_time ?? null,
      label_url: `${DAILYMED}${label.set_id}`,
      query_url: url,
      phrase: entry.phrase,
      sentence: sentenceAround(text, entry.phrase),
      hours: entry.hours,
      ...(entry.range_hours ? { range_hours: entry.range_hours } : {}),
      conversion: entry.conversion,
    });
  }
  const document = {
    title: "FDA label half-life excerpts for the calculator half-life table",
    retrieved_at: retrievedAt,
    upstream: OPENFDA,
    license: "Label text is a U.S. government record via openFDA. This compilation is CC BY 4.0.",
    note: "Each sentence is quoted from the label's pharmacokinetics or clinical pharmacology text as openFDA returned it at retrieved_at, with whitespace collapsed. A repackager listing reproduces the application holder's label text; the labeler field names who listed it.",
    excerpts,
  };
  return document;
}

/** Changes in label content between two excerpt documents, ignoring when they were retrieved. */
export function excerptChanges(before, after) {
  const fields = ["set_id", "spl_version", "effective_time", "labeler", "sentence", "hours"];
  const old = new Map(before.excerpts.map((excerpt) => [excerpt.id, excerpt]));
  const changes = [];
  for (const excerpt of after.excerpts) {
    const previous = old.get(excerpt.id);
    if (!previous) { changes.push(`${excerpt.id}: new excerpt`); continue; }
    for (const field of fields) {
      if (JSON.stringify(previous[field]) !== JSON.stringify(excerpt[field])) {
        changes.push(`${excerpt.id}: ${field} ${JSON.stringify(previous[field])} → ${JSON.stringify(excerpt[field])}`);
      }
    }
  }
  for (const id of old.keys()) if (!after.excerpts.some((excerpt) => excerpt.id === id)) changes.push(`${id}: removed`);
  return changes;
}

/** Write an excerpt document under its retrieval date and return the served path. */
export function writeExcerpts(document) {
  mkdirSync("public/data/sources", { recursive: true });
  const path = `/data/sources/fda-label-half-lives-${document.retrieved_at.slice(0, 10)}.json`;
  writeFileSync(`public${path}`, `${JSON.stringify(document, null, 2)}\n`);
  return path;
}

async function main() {
  const document = await fetchExcerpts();
  console.log(`wrote public${writeExcerpts(document)} (${document.excerpts.length} excerpts)`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
