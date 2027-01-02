# @americanpeptide/evidence-tier

JSON Schema for a claim under the [Evidence Tier Schema](https://americanpeptide.org/standards/evidence-tier/0.2.0).

| File | What it is |
| --- | --- |
| `schema-0.2.0.json` | Text of record. Cite version 0.2.0. |
| `collection-0.2.0.json` | Envelope for a file of 0.2.0 claims. |
| `schema-0.1.1.json` | Previous minor. Records valid under 0.1.1 stay valid under 0.2.0. |
| `schema-0.1.0.json` | Archived shape. See erratum E-001 before using it. |

The normative prose is the HTML spec, not this README. Tier weights, freshness windows, and the scope guard are specified there.

```
CC BY 4.0 for the schema documents.
```

`package.json` exports `./schema.json` (0.2.0) and each versioned file. The
package has not been published to npm yet.

Worked, sourced records that validate against 0.1.1, and therefore against 0.2.0, are in
[the half-life claims](https://americanpeptide.org/data/claims/pk-half-lives).
Comment on the draft at
[/standards/evidence-tier/feedback](https://americanpeptide.org/standards/evidence-tier/feedback).

Validate a claim with any draft 2020-12 validator. `provenance.retrieved_at` is required. `scope_note` is required when `tier` is `preclinical`, `third_party`, `vendor_reported`, or `community`.
