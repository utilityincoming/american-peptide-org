import { SectionNav } from "@/components/SectionNav";
import type { Metadata } from "next";
import Link from "next/link";
import { readClaimReleases, readClaims } from "@/lib/datasets";
import firstRelease from "@/public/data/claims/pk-half-lives-2026-12-13.json";

// The first release is fixed history; the page shows the newest release.
const claimsFile: typeof firstRelease = readClaims(readClaimReleases().at(-1)!.version);

const PATH = "/data/claims/pk-half-lives";
const FILE = `/data/claims/pk-half-lives-${claimsFile.version}.json`;
const SOURCES = claimsFile.derived_from[1].replace("https://americanpeptide.org", "");

export const metadata: Metadata = {
  title: "Peptide half-life sources and claims",
  description: "The calculator half-life table re-expressed as Evidence Tier 0.1.1 claims, with FDA label sources and a table cross-check.",
  alternates: { canonical: PATH },
};

const WEIGHT: Record<string, number> = { reference: 60, clinical: 50, preclinical: 40, third_party: 30, vendor_reported: 20, community: 10 };
const SHORT: Record<string, string> = { reference: "REF", clinical: "CLIN", preclinical: "PRE", third_party: "3P", vendor_reported: "VEN", community: "COMM" };

type Claim = (typeof claimsFile.claims)[number] & { range?: number[]; scope?: string; superseded_by?: string };
const claims = claimsFile.claims as Claim[];
const label = (slug: string) => slug.replace(/^pk-half-life-/, "").replace(/-(table-)?\d{4}-\d{2}-\d{2}$/, "");

function hours(value: number) {
  return value < 1 ? `${value} h (${Math.round(value * 60)} min)` : `${value} h`;
}

function Tier({ tier }: { tier: string }) {
  return <span className="tier-pill" data-tier={tier} title={`${tier}, weight ${WEIGHT[tier]}`}>{SHORT[tier]}</span>;
}

function ClaimRow({ claim }: { claim: Claim }) {
  return (
    <tr id={claim.id}>
      <th scope="row"><code>{label(claim.id)}</code></th>
      <td><Tier tier={claim.tier} /></td>
      <td>{hours(claim.value)}{claim.range && <><br /><small>range {claim.range.join("–")} h</small></>}</td>
      <td className="nowrap">{claim.scope ? <code>{claim.scope}</code> : <small>unset</small>}</td>
      <td>{claim.provenance.source_url.includes("dailymed")
        ? <a href={claim.provenance.source_url}>{claim.provenance.source_name}</a>
        : claim.provenance.source_name}
        <details>
          <summary aria-label={`Scope note for ${label(claim.id)} (${claim.freshness})`}>Scope note</summary>
          <p>{claim.scope_note}</p>
          <p className="meta">{claim.provenance.method}</p>
        </details>
      </td>
    </tr>
  );
}

export default function HalfLifeClaimsPage() {
  const { summary } = claimsFile;
  // Spec §6: tier weight first, then value descending.
  const current = claims.filter((c) => c.freshness === "current")
    .sort((a, b) => WEIGHT[b.tier] - WEIGHT[a.tier] || b.value - a.value);
  const superseded = claims.filter((c) => c.freshness === "superseded");
  const disagreements = claimsFile.table_checks.filter((check) => !check.agrees);

  return (
    <article className="reader">
      <div className="prose">
        <p className="kicker">Data · Evidence Tier 0.1.1</p>
        <h1>Half-life claims</h1>
        <p>
          The <Link href="/data#pk-half-lives">calculator half-life table</Link> stores one range per compound and a
          free-text note. Here each number is a claim under the{" "}
          <Link href="/standards/evidence-tier/0.1.1">Evidence Tier Schema 0.1.1</Link>, with its provenance and what
          it does not license. Ten values were checked against the current FDA prescribing information and are{" "}
          <code>clinical</code>. The rest have no structured source yet, so the spec places them at{" "}
          <code>community</code>, the floor for a number not yet sourced.
        </p>
        <ul>
          <li><a href={FILE} download>Claims file</a> (JSON, {summary.claims} claims, version <time dateTime={claimsFile.version.slice(0, 10)}>{claimsFile.version}</time>)</li>
          <li><a href={SOURCES}>FDA label excerpts</a> with the quoted sentence behind each clinical value</li>
          <li><Link href="/methods/pharmacokinetics#worked-example">How the model uses a half-life range</Link></li>
          <li><Link href="/standards/evidence-tier/validate">Validate a claim</Link> against the published schema</li>
        </ul>
      </div>
      <SectionNav items={[
        { id: "summary", label: "Summary" },
        ...(disagreements.length ? [{ id: "table-checks", label: "Table checks" }] : []),
        { id: "corrections", label: "Corrections" },
        { id: "current", label: "Current claims" },
        { id: "superseded", label: "Superseded table values" },
        { id: "not-claimed", label: "Not claimed" },
        { id: "reproduce", label: "Reproduce" },
      ]} />
      <div className="prose">
        <h2 id="summary">Summary</h2>
        <dl className="claim-summary">
          <div><dt>Current claims</dt><dd>{summary.current}</dd></div>
          <div><dt>Clinical</dt><dd>{summary.current_by_tier.clinical}</dd></div>
          <div><dt>Community</dt><dd>{summary.current_by_tier.community}</dd></div>
          <div><dt>Superseded</dt><dd>{summary.superseded}</dd></div>
          <div><dt>Not claimed</dt><dd>{summary.not_claimed}</dd></div>
          <div><dt>Evidence floor</dt><dd><Tier tier={summary.evidence_floor} /></dd></div>
        </dl>
        <p>
          The <Link href="/standards/evidence-tier/0.1.1#evidence-floor">evidence floor</Link> of the whole table is{" "}
          <code>{summary.evidence_floor}</code>. A page that relies on one compound's half-life inherits that compound's
          tier, not this floor.
        </p>

        {disagreements.length > 0 && <>
          <h2 id="table-checks">Where the label and the table disagree</h2>
          <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="table-checks"><table className="file-table">
            <thead><tr><th scope="col">Claim</th><th scope="col">Label</th><th scope="col">Table range</th></tr></thead>
            <tbody>{disagreements.map((check) => <tr key={check.claim}>
              <th scope="row"><a href={`#${check.claim}`}><code>{label(check.claim)}</code></a></th>
              <td>{hours(check.label_hours)}</td>
              <td>{check.table_range_hours.join("–")} h</td>
            </tr>)}</tbody>
          </table></div>
        </>}

        <h2 id="corrections">Corrections</h2>
        <p>
          {disagreements.length ? "" : "Every label value now falls inside the table's stored range. "}The first release of this file, built from the
          2026-11-18 table, found two that did not, both for tesamorelin. The table stored 0.4–0.6 h (about 26–38 min);
          the current EGRIFTA SV and EGRIFTA WR labels state 8 and 11 minutes. <Link href="/errata#e-002">Erratum
          E-002</Link> corrected the table in the 2026-12-13 snapshot, and this release is built from it. The{" "}
          <a href={`/data/claims/pk-half-lives-${firstRelease.version}.json`}>first release</a> stays at its URL with{" "}
          {firstRelease.summary.table_disagreements.length} disagreements recorded.
        </p>

        <h2 id="current">Current claims</h2>
        <p className="meta">Sorted by tier weight, then value descending, as in spec §6. Field <code>half_life_elimination</code>, kind <code>pharmacokinetic</code>.</p>
        <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="current"><table className="file-table claim-table">
          <thead><tr><th scope="col">Compound</th><th scope="col">Tier</th><th scope="col">Value</th><th scope="col">Scope</th><th scope="col">Source</th></tr></thead>
          <tbody>{current.map((claim) => <ClaimRow key={claim.id} claim={claim} />)}</tbody>
        </table></div>

        <h2 id="superseded">Superseded table values</h2>
        <p>
          Where a label value exists, the table's own number stays in the file as a superseded <code>community</code>{" "}
          claim. It names the claim that replaced it, so the change can be traced (spec §8).
        </p>
        <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="superseded"><table className="file-table claim-table">
          <thead><tr><th scope="col">Compound</th><th scope="col">Tier</th><th scope="col">Value</th><th scope="col">Scope</th><th scope="col">Source</th></tr></thead>
          <tbody>{superseded.map((claim) => <ClaimRow key={claim.id} claim={claim} />)}</tbody>
        </table></div>

        <h2 id="not-claimed">Not claimed</h2>
        <p>A claim needs a value. These rows store none, and the file lists them with the table's reason.</p>
        <ul>{claimsFile.not_claimed.map((row) => <li key={row.slug}><strong>{row.label}</strong>. {row.reason}</li>)}</ul>

        <h2 id="reproduce">Reproduce</h2>
        <pre className="formula">{`node scripts/fetch-label-half-lives.mjs   # network: openFDA
  node scripts/build-half-life-claims.mjs   # offline, deterministic
  npm test                                  # schema, conversions, supersession`}</pre>
        <p>
          <a href={claimsFile.license}>CC BY 4.0</a>. Cite as: {claimsFile.citation}
        </p>
      </div>
    </article>
  );
}
