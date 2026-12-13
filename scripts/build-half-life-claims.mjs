// Re-express the calculator half-life table as Evidence Tier 0.1.1 claims.
//
//   node scripts/build-half-life-claims.mjs
//
// Builds every release in RELEASES from its dated half-life snapshot and its
// FDA label excerpt file, and writes public/data/claims/pk-half-lives-<version>.json.
// Each output depends only on those two files, so re-running the script
// changes nothing. A published release is never rebuilt with new inputs: to
// change the claims, add a release.
//
// Tiering follows the spec text, not judgment:
// - A row with a label excerpt becomes a `clinical` claim per label, scoped
//   to the label's species and route.
// - A row with a number and no structured source becomes a `community` claim
//   (spec §9: default an unsourced record to community).
// - When a label claim exists, the table's own number is kept as a superseded
//   community claim (spec §8: same field, higher tier, compatible scope).
// - A row with no number is listed under not_claimed. A claim needs a value.

import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";

const SITE = "https://americanpeptide.org";
const SCHEMA_VERSION = "0.1.1";
const FIELD = "half_life_elimination";

// version: the file's version and URL. table: half-life snapshot date. sources:
// label excerpt retrieval date. A second release on one day takes a -r2 suffix.
// The list lives in public/data/claims/releases.json so the site and the refresh script share it.
export const RELEASES = JSON.parse(readFileSync(new URL("../public/data/claims/releases.json", import.meta.url), "utf8")).releases;
export const tablePath = (snapshot) => `/data/${snapshot}/pk-half-lives.json`;
export const sourcesPath = (date) => `/data/sources/fda-label-half-lives-${date}.json`;
const ROUTES = { SUBCUTANEOUS: "sc", INTRAVENOUS: "iv", ORAL: "po", INTRAMUSCULAR: "im" };
const TIER_WEIGHT = { reference: 60, clinical: 50, preclinical: 40, third_party: 30, vendor_reported: 20, community: 10 };

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const isoDate = (yyyymmdd) => `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
const round = (n) => Math.round(n * 10000) / 10000;

export function buildClaims(release, table, sources) {
  const date = sources.retrieved_at.slice(0, 10);
  const TABLE_SNAPSHOT = table.version;
  const TABLE_PATH = tablePath(TABLE_SNAPSHOT);
  if (TABLE_SNAPSHOT !== release.table || date !== release.sources) {
    throw new Error(`${release.version}: inputs are ${TABLE_SNAPSHOT} and ${date}, expected ${release.table} and ${release.sources}`);
  }
  const bySlug = Map.groupBy(sources.excerpts, (excerpt) => excerpt.slug);
  const claims = [];
  const notClaimed = [];
  const tableChecks = [];

  for (const row of table.records) {
    const { slug, label, half_life_hours_low: low, half_life_hours_high: high, source_note: note } = row;
    const excerpts = bySlug.get(slug) ?? [];
    const labelClaims = excerpts.map((excerpt) => {
      if (excerpt.route.length !== 1 || !ROUTES[excerpt.route[0]]) {
        throw new Error(`${excerpt.id}: expected one known route, got ${excerpt.route.join(", ")}`);
      }
      const brand = excerpt.brand_name ?? excerpt.generic_name;
      return {
        id: `${excerpt.id.replace(/^fda-label-/, "pk-half-life-")}-${date}`,
        field: FIELD,
        value: excerpt.hours,
        unit: "h",
        ...(excerpt.range_hours ? { range: excerpt.range_hours } : {}),
        tier: "clinical",
        freshness: "current",
        estimate_kind: "pharmacokinetic",
        scope: `human.${ROUTES[excerpt.route[0]]}`,
        scope_note:
          `Elimination half-life stated in the FDA prescribing information for ${brand}, converted to hours (${excerpt.conversion}).` +
          (excerpt.range_hours ? " The range is the label's reported spread across subjects, not a confidence interval." : "") +
          " A label summary of human pharmacokinetic studies. An input to a single-compartment teaching model, not dosing guidance.",
        provenance: {
          source_type: "publication",
          source_name: "FDA prescribing information, via openFDA",
          source_id: `SPL set ${excerpt.set_id}, version ${excerpt.spl_version}`,
          source_url: excerpt.label_url,
          method: `Matched the label sentence “${excerpt.sentence}” Label effective ${isoDate(excerpt.effective_time)}, listed by ${excerpt.labeler.replace(/\.$/, "")}.`,
          retrieved_at: sources.retrieved_at,
          schema_version: SCHEMA_VERSION,
        },
      };
    });

    if (low === null || high === null) {
      notClaimed.push({ slug, label, reason: `No half-life is stored in the table. Its note reads “${note}”.` });
      continue;
    }

    const tableClaim = {
      id: `pk-half-life-${slug}-table-${TABLE_SNAPSHOT}`,
      field: FIELD,
      value: round((low + high) / 2),
      unit: "h",
      range: [low, high],
      tier: "community",
      freshness: labelClaims.length ? "superseded" : "current",
      estimate_kind: "pharmacokinetic",
      scope_note:
        `Value as stored in the American Peptide calculator half-life table, whose note reads “${note}”. ` +
        "No structured source is attached, so it is held at community, the floor for a number not yet sourced. " +
        "The value is the midpoint of the stored range. It is not a measured human half-life and not dosing guidance.",
      ...(labelClaims.length ? { superseded_by: labelClaims[0].id } : {}),
      provenance: {
        source_type: "aggregate",
        source_name: "American Peptide calculator half-life table",
        source_id: `pk-half-lives ${TABLE_SNAPSHOT}, row ${slug}`,
        source_url: `${SITE}${TABLE_PATH}`,
        method: `Read from the dated snapshot. The snapshot records a date and no time, so retrieved_at is midnight UTC on ${TABLE_SNAPSHOT}.`,
        retrieved_at: `${TABLE_SNAPSHOT}T00:00:00Z`,
        schema_version: SCHEMA_VERSION,
      },
    };
    claims.push(...labelClaims, tableClaim);

    for (const claim of labelClaims) {
      tableChecks.push({
        slug,
        claim: claim.id,
        label_hours: claim.value,
        table_range_hours: [low, high],
        agrees: claim.value >= low && claim.value <= high,
      });
    }
  }

  const current = claims.filter((claim) => claim.freshness === "current");
  const tiers = Object.fromEntries(Object.keys(TIER_WEIGHT).map((tier) => [tier, current.filter((c) => c.tier === tier).length]));
  const floor = current.reduce((low, claim) => (TIER_WEIGHT[claim.tier] < TIER_WEIGHT[low] ? claim.tier : low), "reference");
  const path = `/data/claims/pk-half-lives-${release.version}.json`;

  return {
    path,
    document: {
      title: "Half-life table as Evidence Tier claims",
      version: release.version,
      schema: `${SITE}/standards/evidence-tier/${SCHEMA_VERSION}/schema.json`,
      license: "https://creativecommons.org/licenses/by/4.0/",
      citation: `American Peptide Project. Half-life table as Evidence Tier claims. Version ${release.version}. ${SITE}${path}`,
      derived_from: [`${SITE}${TABLE_PATH}`, `${SITE}${sourcesPath(date)}`],
      ...(release.errata ? { errata: release.errata } : {}),
      note:
        "One claim per sourced value. FDA label values are clinical. Table values with no structured source are community. " +
        "Where a label value exists, the table value is kept as a superseded claim so the change is visible. " +
        "table_checks records whether each label value falls inside the table's stored range.",
      summary: {
        claims: claims.length,
        current: current.length,
        superseded: claims.length - current.length,
        not_claimed: notClaimed.length,
        current_by_tier: tiers,
        evidence_floor: floor,
        table_disagreements: tableChecks.filter((check) => !check.agrees).map((check) => check.claim),
      },
      table_checks: tableChecks,
      claims,
      not_claimed: notClaimed,
    },
  };
}

function main() {
  mkdirSync("public/data/claims", { recursive: true });
  for (const release of RELEASES) {
    const { path, document } = buildClaims(release, read(`public${tablePath(release.table)}`), read(`public${sourcesPath(release.sources)}`));
    const text = `${JSON.stringify(document, null, 2)}\n`;
    if (existsSync(`public${path}`)) {
      // A published release is frozen. If its inputs no longer rebuild it, stop rather than rewrite it.
      if (readFileSync(`public${path}`, "utf8") !== text) throw new Error(`Published release ${release.version} would change. Its inputs were edited.`);
      continue;
    }
    writeFileSync(`public${path}`, text);
    console.log(`wrote public${path}: ${JSON.stringify(document.summary)}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
