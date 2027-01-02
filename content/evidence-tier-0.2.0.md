# Evidence Tier Schema

**Version 0.2.0** · Status: public draft · Supersedes 0.1.1
**Citation:** American Peptide Project. *Evidence Tier Schema*, version 0.2.0. 1 January 2027. https://americanpeptide.org/standards/evidence-tier/0.2.0

This URL is frozen to the 0.2.0 text. The 0.1.1 text stays at [/standards/evidence-tier/0.1.1](/standards/evidence-tier/0.1.1). The 0.1.0 shape is archived at [/standards/evidence-tier/0.1.0](/standards/evidence-tier/0.1.0). The [v0.1](/standards/evidence-tier/v0.1) URL remains frozen to 0.1.1.

The schema attaches, to every factual claim, a record of where the number came from and what it does not license. The unit of tiering is the **claim**, never the compound. A molecule is never “tier 3.” Its molecular weight is `reference`; its rodent half-life is `preclinical`; a supplier’s assay figure is `vendor_reported`. The tier describes **provenance**, not confidence. Downgrade is free; upgrade needs a source.

This is not a study-design hierarchy (in vitro, then Phase 3, then approval). That question — how strong the *study* is — is a different axis. A `clinical` claim can rest on any trial phase.

Machine-readable shape: [schema.json](/standards/evidence-tier/0.2.0/schema.json) (JSON Schema draft 2020-12). A file of claims uses [collection.schema.json](/standards/evidence-tier/0.2.0/collection.schema.json). Recommended field names are in [fields.json](/standards/evidence-tier/0.2.0/fields.json).

## 1. Two axes

1. **Tier** — provenance. One of six values. Ordered by weight.
2. **Estimate kind** — what kind of quantity the number is (`identity`, `pharmacokinetic`, `purity`, `commercial`, and the rest of the closed list). Drives units and the revalidation window.

A vendor’s price is `tier: vendor_reported` and `estimate_kind: commercial` at the same time. Version 0.1.0 collapsed these into one table. That was a defect. See [erratum E-001](/errata#e-001).

## 2. Tiers

Six tiers, strongest to weakest. Weight orders comparison tables. A `third_party` purity figure outranks a `vendor_reported` one regardless of the number.

| Tier | Weight | Short | Meaning |
| --- | ---: | --- | --- |
| `reference` | 60 | REF | Registry lookup or unit arithmetic from stated inputs. |
| `clinical` | 50 | CLIN | Human trial data, including a prescribing label that reports human use. |
| `preclinical` | 40 | PRE | Non-human data, in vitro or animal. |
| `third_party` | 30 | 3P | One independent assay of one lot. |
| `vendor_reported` | 20 | VEN | A supplier’s own claim, not independently verified. |
| `community` | 10 | COMM | Aggregated user reports. |

Display hues are data, not a judgment of error. `reference` and `clinical` are teal. `preclinical` and `third_party` are slate. `vendor_reported` and `community` are amber. A low tier is a disclosure.

## 3. The claim record

Required fields:

- `field` — stable machine name. Prefer a name from the [field registry](#10-field-vocabulary) when one fits.
- `tier` and `estimate_kind`.
- `freshness` — `current`, `stale`, `superseded`, or `retracted`.
- `scope_note` — mandatory below `clinical`.
- `provenance.retrieved_at` — required on every claim. A claim with no retrieval date is invalid and must be rejected at ingest. Provenance also carries `source_type`, `source_name`, and `schema_version`, and may carry `source_id`, `source_url`, `method`, and `n`.

A claim must carry `value`, `range`, or both. `range` is a reported spread, not a confidence interval unless the scope note says so. When the source gives only a range, omit `value`. Do not invent a midpoint and call it the source value. A record that stores a midpoint beside the range remains valid, and its scope note should say the value is a midpoint.

Optional: `unit`, `scope`, `formulation`, `id`, and `superseded_by`. `scope` is a coarse species/route/matrix key such as `human.sc` or `rat.im`. `formulation` names the product or formulation when two otherwise matching claims differ for that reason, for example `egrifta-sv`.

`provenance.source_type` adds `label` for a prescribing label or similar regulatory product label. A label that reports human use is `clinical`. Records already published as `publication` stay valid.

`provenance.retrieved_at` may be a full date-time or a calendar date. A date means the retrieval is known only to the day. Do not invent a time. For freshness arithmetic, a date-only retrieval is treated as `00:00:00Z` on that date.

New records published against this release use `schema_version` `0.2.0`. Records stamped `0.1.0` or `0.1.1` remain valid under this schema.

### Evidence floor

A page may show one floor: the **lowest tier among the claims the reader actually relies on**. Identity and other `reference` scaffolding may be excluded with an explicit load-bearing predicate, so the floor reflects the empirical claims and not the molecular weight. The floor is a promise that nothing load-bearing on the page rests on anything weaker.

## 4. Freshness and revalidation

Freshness is derived, except `superseded` and `retracted`, which are set by action and always win. A claim is stale when `now − retrieved_at` exceeds its window.

Windows are defined on both axes. The estimate-kind override wins when one exists.

**Tier default.** `reference`: never. `clinical`: 24 months. `preclinical`: 24 months. `third_party`: 12 months. `vendor_reported`: 6 months. `community`: never — community signal is dated, not auto-staled. A month in this table is 30 days.

**Kind override.** `commercial`: 30 days, and it wins.

A vendor price (`vendor_reported` + `commercial`) revalidates every 30 days. There is no second matching row to consult.

## 5. Scope notes

A scope note is mandatory for every tier below `clinical`: `preclinical`, `third_party`, `vendor_reported`, `community`. `reference` and `clinical` are exempt. A `reference` claim should still carry its unit-arithmetic note; that is not enforced.

The pattern is what the data is, then what it does not license. Canonical wordings:

- **reference.** “Unit arithmetic or a registry lookup from the stated inputs. This is a value, not a dosing recommendation.”
- **preclinical.** “Non-human data. Interspecies scaling of this parameter is unreliable and no human equivalent has been published.”
- **third_party.** “Single independent assay of a single lot. Purity of one lot does not characterize a vendor.”
- **vendor_reported.** “Supplier’s own claim, not independently verified. Reproduced here as reported.”
- **community.** “Aggregated from user reports. Reflects what is commonly done, not what has been shown to be safe or effective.”
- **dose_convention** (an estimate kind, not a tier). “Reported ranges from the literature or community practice. Research use; not a protocol and not medical advice.”

## 6. Comparison

Sort by tier weight first, then by numeric value descending. A stronger provenance sits above a weaker number even when the weaker number is larger. A within-tier score, such as a vendor trust score, is a secondary key. It is not a competing ranking. A range-only claim sorts by the low end of its range when a numeric key is required.

## 7. Bridges

The schema re-expresses trust signals that already exist. It does not invent a parallel score.

**Sourcing.** A vendor transparency band maps onto the tier of the purity claim that vendor can back:

| Vendor band | Purity claim tier | Because |
| --- | --- | --- |
| documented | `third_party` | Publishes an independent, per-batch certificate of analysis. |
| claimed | `vendor_reported` | States its own testing, not independently confirmed. |
| unvetted | `community` | No verifiable transparency signal supports a higher tier. |

An undated certificate yields an empty `retrieved_at`. That claim fails validation. Do not invent a date.

**Registry.** A PubChem verification record lifts into a `reference` provenance. The cross-check date is `retrieved_at`.

**Label.** A prescribing label lifts into `source_type: label`. The excerpt date is `retrieved_at`. If the excerpt records only a calendar date, store that date.

## 8. Supersession

A stronger claim may supersede a weaker one for the same `field` only when all four hold:

1. The same `field`.
2. A strictly higher tier weight.
3. A compatible `scope`.
4. A compatible `formulation`.

If both claims set `scope` and the values differ, they coexist. If both claims set `formulation` and the values differ, they coexist. A human `clinical` half-life must not overwrite a rodent `preclinical` half-life: the preclinical scope note says interspecies scaling is unreliable, so they are not the same claim. Two labels for different formulations of the same compound also coexist. Claims that leave `scope` or `formulation` unset are treated as compatible, so 0.1.1 records keep working.

## 9. Ingest

Reject a claim when:

1. The tier is below `clinical` and `scope_note` is missing or blank.
2. `provenance.retrieved_at` is missing.
3. Both `value` and `range` are missing.

Default any unsourced record to `community` before validation. `community` is the floor: the honest home for a number you cannot yet source.

## 10. Field vocabulary

[fields.json](/standards/evidence-tier/0.2.0/fields.json) lists recommended names. The claim schema still accepts any non-empty `field`, so a publisher who uses another stable name is not rejected. Supersession compares `field` as stored. Two publishers interact only when they use the same name.

`half_life` is the preferred name for a half-life. Route and species belong in `scope`. `half_life_elimination` remains listed because the published half-life claims already use it. Those claims stay at their 0.1.1 URLs and are not rewritten by this release.

## 11. Claim collections

A file of claims is a collection: `schema_version` `0.2.0` and a non-empty `claims` array. Optional `title`, `summary`, and `evidence_floor` may appear. Each claim is a 0.2.0 claim record. A claim inside the file may still be stamped `0.1.1`.

When `evidence_floor` is present, it must equal the lowest tier among the claims in the file, unless the publisher documents a load-bearing predicate that excludes scaffolding claims. The site validator checks the stated floor against every claim in the file.

The published half-life claims file keeps its own header. It is a 0.1.1 publication and is not required to match this envelope.

Worked records: [label-range.json](/standards/evidence-tier/0.2.0/examples/label-range.json) and [collection.json](/standards/evidence-tier/0.2.0/examples/collection.json). The 0.1.1 examples remain valid under this schema.

## 12. Changelog

### 0.2.0 — this version (1 January 2027)

Answers the six open questions found by applying 0.1.1 to the half-life table. See [feedback](/standards/evidence-tier/feedback).

- `source_type` adds `label` ([OQ-1](/standards/evidence-tier/feedback#oq-1)).
- `retrieved_at` accepts a calendar date when the time is unknown ([OQ-2](/standards/evidence-tier/feedback#oq-2)).
- Optional `formulation`. A formulation mismatch blocks supersession ([OQ-3](/standards/evidence-tier/feedback#oq-3)).
- A starter field registry. Unknown field names remain valid ([OQ-4](/standards/evidence-tier/feedback#oq-4)).
- `value` is optional when `range` is present ([OQ-5](/standards/evidence-tier/feedback#oq-5)).
- A collection envelope for a file of claims ([OQ-6](/standards/evidence-tier/feedback#oq-6)).
- Records valid under 0.1.1 stay valid. The 0.1.1 text and schema are unchanged.

### 0.1.1 — 18 November 2026

- Revalidation windows are modelled on both axes. `commercial` is 30 days and wins over the `vendor_reported` default. Removes the 0.1.0 price-freshness ambiguity ([E-001](/errata#e-001)).
- Optional `scope`. A scope mismatch blocks supersession. Unset `scope` behaves as 0.1.0 did.
- First public text of the schema. The behaviors were already implemented in the americanpeptide.com source tree; `SCHEMA_VERSION` in that tree may still read `0.1.0` until that repository bumps it. New provenance records published from this site use `0.1.1`.

### 0.1.0 — initial, archived

- Six tiers with weights; claim and provenance records; mandatory `retrieved_at`; scope notes below `clinical`; page-level evidence floor; comparison by tier then value; three-hue palette; vendor and PubChem bridges.
- No separate written document. The rules lived in code. The freshness table in the working notes contained a `commercial` row inside a tier column. That row is not part of 0.1.1.

## License

This specification and the JSON Schema are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Attribute the American Peptide Project and link the version you cite.
