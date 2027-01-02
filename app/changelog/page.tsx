import styles from "@/components/PublicationArchive.module.css";
import { SectionNav } from "@/components/SectionNav";
import { Arrow } from "@/components/Arrow";
import { AssetPicture } from "@/components/AssetPicture";
import { datasetSnapshots, releases, releasePath, longDate } from "@/lib/releases";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Changelog",
  description: "Public changelog for americanpeptide.org specifications, methods, and dataset snapshots.",
  alternates: { canonical: "/changelog" },
};

const updates = [...datasetSnapshots].reverse().filter(snapshot => snapshot.changes);
const sections = [
  { id: "schema-releases", label: "Schema releases" },
  { id: "versioning", label: "Versioning policy" },
  ...updates.map(({ date }) => ({ id: `snapshot-${date}`, label: longDate(date) })),
  { id: "snapshot-2026-12-24", label: "24 December 2026" },
  { id: "snapshot-2026-12-23", label: "23 December 2026" },
  { id: "schema-2027-01-01", label: "1 January 2027 schema" },
  { id: "registry-recheck-2027-01-01", label: "1 January 2027" },
  { id: "full-year-2026", label: "31 December 2026" },
  { id: "benchmark-2026", label: "2026 trial benchmark" },
  { id: "refresh-2026-12-13", label: "13 December 2026" },
  { id: "blend-screen-2026-11-19", label: "19 November 2026" },
  { id: "citations-2026-11-18", label: "18 November 2026" },
  { id: "before", label: "Before this site" },
];

export default function ChangelogPage() {
  return (
    <article className={`reader ${styles.archive}`}>
      <div className="prose">
        <p className="kicker">Changelog</p>
        <h1>What changed, in public</h1>
        <p className="lede">
          Spec versions are frozen at their URLs. This log is append-only. Corrections to a published spec are also
          recorded under <Link href="/errata">errata</Link> and do not rewrite the old page.
        </p>
      </div>
      <SectionNav items={sections} />
      <div className="prose">
        <div className={styles.heading}>
          <h2 id="schema-releases">Evidence Tier Schema releases</h2>
          <Link className="action" href="/standards/evidence-tier/compare">Compare released versions <Arrow /></Link>
        </div>
        <div className={styles.releases}>
          {[...releases].reverse().map((release, index) => (
            <figure key={release.version} id={release.notes}>
              <div className={styles.stamp}>
                <AssetPicture name={`release-${release.version}`} width={250} height={120} alt="" eager={index === 0} />
                <span className="pill">{index === 0 ? "Latest" : "Earlier release"}</span>
              </div>
              <figcaption>
                <Link href={releasePath(release.version)}>Evidence Tier Schema {release.version}</Link>
                <time dateTime={release.date}>{release.date}</time>
                {Object.keys(release.terms).length > 0 && <ul>
                  {Object.entries(release.terms).map(([name, term]) => (
                    <li key={name}>
                      <Link href={`${releasePath(release.version)}#${term.anchor}`}><code>{name}</code></Link>
                      <span>{term.status}</span>
                    </li>
                  ))}
                </ul>}
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="meta"><a className="action" href="/assets/LICENSE.md">Release art · CC BY 4.0</a></p>
        <div className={styles.policy}>
          <h2 id="versioning">Versioning policy</h2>
          <p>
            Versions follow <code>MAJOR.MINOR.PATCH</code>. The rule is about what a citation can rely on, not about how
            much text changed.
          </p>
          <ul>
            <li>
              <strong>Patch</strong> (<code>0.1.0</code> → <code>0.1.1</code>): clarifications and errata. No field is
              added, removed, renamed, or given a new meaning, so a record valid under the old patch is still valid. Each
              patch has its own path, such as <Link href="/standards/evidence-tier/0.1.1">0.1.1</Link>. The{" "}
              <Link href="/standards/evidence-tier/v0.1">v0.1</Link> URL is frozen to 0.1.1 and will not move to a later
              patch. Version 0.1.1 itself broke this rule; see <Link href="/errata#e-004">E-004</Link>.
            </li>
            <li>
              <strong>Minor</strong> (<code>0.1.x</code> → <code>0.2.0</code>): additive and backward compatible. New
              optional fields or tiers may appear; existing ones keep their meaning. Records valid under the prior minor
              stay valid. Each minor release gets its own path.
            </li>
            <li>
              <strong>Major</strong> (<code>0.x</code> → <code>1.0</code>): breaking. A field may be removed, made
              required, or redefined. A new major is published at a new URL and the previous major is marked superseded
              but is never deleted or rewritten.
            </li>
          </ul>
          <p>
            <strong>Deprecation.</strong> Before a field or tier is removed in a later major, it is marked deprecated in a
            minor release and stays accepted for at least one subsequent minor, with the replacement named here and in
            the spec text. Superseded versions remain resolvable at their URLs indefinitely; see{" "}
            <Link href="/standards/evidence-tier/0.1.0">0.1.0</Link> for an archived example. Cite the full version, such as <code>0.2.0</code>.
          </p>
        </div>
        <div className={styles.timeline}>
          {updates.map(({ date, changes }) => <section key={date}>
            <h2 id={`snapshot-${date}`}>{date} — dataset snapshot</h2>
            <ul>
              <li id={`dataset-${date}`}>
                Released dataset snapshot {date} from the <Link href="/data">scheduled refresh</Link>.
                Earlier snapshots stay at their URLs.
              </li>
              {changes!.map((change) => <li key={change}>{change}</li>)}
            </ul>
          </section>)}
          <h2 id="snapshot-2026-12-24">2026-12-24 — dataset snapshot and erratum E-005</h2>
          <ul>
            <li id="dataset-2026-12-24">
              Released dataset snapshot 2026-12-24. <code>fda_approved</code> now has a stated meaning: true if the FDA
              has ever approved a product containing the entry, alone or in combination, including products since
              discontinued. Under <a href="/errata#e-005">E-005</a>, sermorelin, gonadorelin and cagrilintide change to <code>true</code>.
            </li>
            <li>
              The <a href="/data/sources/fda-approvals-2026-12-23-r2.json">approval evidence</a> gives the marketing
              status of each product. The first version of that file stays as published.
            </li>
            <li>Half-life inputs (44 rows) and the trials index (25 studies) are carried forward unchanged.</li>
          </ul>
          <h2 id="snapshot-2026-12-23">2026-12-23 — dataset snapshot and erratum E-003</h2>
          <ul>
            <li id="dataset-2026-12-23">
              Released dataset snapshot 2026-12-23. Under <a href="/errata#e-003">E-003</a>, the compound identity
              table (111 rows) corrects the FDA approval flag for elamipretide (SS-31), secretin and apitegromab,
              removes the alias SRK-439 from apitegromab, and sets the unverified CAS number for thymalin to null.
              Snapshots 2026-11-18 and 2026-12-13 are affected and stay at their URLs.
            </li>
            <li id="cagrisema-2026-12-17">
              CagriSema was approved by the FDA as GLEMWAY (NDA 220573) on 17 December 2026, after the 2026-12-13
              snapshot. Its flag is now <code>true</code>. This is a new approval, not a correction: the earlier
              snapshots were right when released.
            </li>
            <li>
              Every compound record now has <code>fda_approval_source_url</code> and <code>fda_checked_at</code>. The{" "}
              <a href="/data/sources/fda-approvals-2026-12-23.json">approval evidence</a> lists the Drugs@FDA
              applications behind each value.
            </li>
            <li>
              Half-life inputs (44 rows) and the trials index (25 studies) are carried forward unchanged. The trials
              index keeps its 2026-11-19 retrieval date. The <Link href="/data">data page</Link> now shows each
              dataset's retrieval date beside its snapshot date.
            </li>
            <li>
              From this snapshot on, the <code>citation</code> field in each dataset file names the dated URL, for
              example <code>/data/2026-12-23/compounds.json</code>. The undated files stay available.
            </li>
          </ul>
          <h2 id="spec-2026-12-23">2026-12-23 — erratum E-004 and canonical spec URL</h2>
          <ul>
            <li>
              Recorded erratum <a href="/errata#e-004">E-004</a>: schema 0.1.1 added the <code>scope</code> field in a
              patch release, which the versioning policy does not allow.
            </li>
            <li>
              The <a href="#versioning">versioning policy</a> now says one thing about the v0.1 URL: it is frozen to
              0.1.1 and will not move to a later patch. It previously also said the URL tracks the newest patch.
            </li>
            <li>
              <Link href="/standards/evidence-tier/0.1.1">/standards/evidence-tier/0.1.1</Link> is now the canonical URL
              for the 0.1.1 text. The v0.1 page shows the same text and names that URL as canonical.
            </li>
          </ul>
          <h2 id="schema-2027-01-01">2027-01-01 — Evidence Tier Schema 0.2.0</h2>
          <ul>
            <li>
              Published <Link href="/standards/evidence-tier/0.2.0">Evidence Tier Schema 0.2.0</Link>, a minor
              release that answers the six open questions from the half-life claims. Records valid under 0.1.1
              stay valid. The <Link href="/standards/evidence-tier/0.1.1">0.1.1 text</Link> is unchanged.
            </li>
            <li>
              Added <code>source_type: label</code>, calendar-date <code>retrieved_at</code>, optional{" "}
              <code>formulation</code>, range-only claims, a starter field registry, and a collection envelope.
              See the <Link href="/news/evidence-tier-0-2-0">release note</Link>.
            </li>
          </ul>
          <h2 id="registry-recheck-2027-01-01">2027-01-01 — registry recheck and full-year news</h2>
          <ul>
            <li>
              Rechecked ClinicalTrials.gov on 1 January 2027. The registry timestamp was still
              29 December 2026. The registry listed no interventional first postings on 30 or 31 December,
              so the <Link href="/reports/peptide-research-2026">full-year report</Link> stays unchanged.
            </li>
            <li>
              Published <Link href="/news/2026-full-year-benchmark">full-year project news</Link> for the
              31 December edition. The homepage now links that note and lists errata E-004 and E-005.
            </li>
          </ul>
          <h2 id="full-year-2026">2026-12-31 — full-year trial benchmark</h2>
          <ul>
            <li>
              Froze the five-name cohort at 8:11 PM Central Time on 31 December 2026.
              ClinicalTrials.gov had not refreshed since 29 December, so studies first posted on 30 or 31 December
              were not yet in the registry. The current <Link href="/reports/peptide-research-2026">research report</Link> compares
              first postings through December 31. Its <Link href="/data/trial-cohort">902-study cohort</Link> adds three
              studies and keeps every earlier NCT ID.
            </li>
            <li>
              The <Link href="/reports/peptide-research-2026/2026-12-16">16 December report</Link> and{" "}
              <Link href="/data/trial-cohort/2026-12-16">899-study cohort</Link> stay at their dated URLs.
              Twenty-eight shared records changed last-update date, status or an intervention label.
              Some registry denominators also moved by one or two studies.
            </li>
          </ul>
          <h2 id="benchmark-2026">2026 trial benchmark</h2>
          <p>The <Link href="/reports/peptide-research-2026/2026-12-16">research report</Link> compares first postings
            through December 16 with all interventional postings over matching dates.
            Its <Link href="/data/trial-cohort/2026-12-16">899-study cohort</Link> is separate from the fixed trials index,
            which retains its original study selection.</p>
          <h2 id="refresh-2026-12-13">2026-12-13 — scheduled dataset refresh</h2>
          <ul>
            <li>
              A monthly job re-queries the trials index studies by NCT ID and re-checks the FDA label excerpts. When
              anything changed upstream it prepares a dated snapshot for review. Unchanged months publish nothing.
            </li>
            <li>
              The trials index is now a fixed set of studies: the 25 rows chosen on 2026-11-19, five per query term.
              Re-running the searches returned mostly different studies as ClinicalTrials.gov ranking drifted, so
              snapshot diffs would not have shown real changes.
            </li>
          </ul>
          <h2>2026-12-13 — dataset snapshot and erratum E-002</h2>
          <ul>
            <li id="dataset-2026-12-13">
              Released dataset snapshot 2026-12-13. The half-life table corrects tesamorelin to 0.1333–0.1833 h (8–11
              min) under <a href="/errata#e-002">E-002</a>, and the structured reference for EGRIFTA now cites the
              current labels. Compound identity (111 rows) and the trials index (25 studies) are carried forward
              unchanged; the trials index keeps its 2026-11-19 retrieval date.
            </li>
            <li>
              Published half-life claims release <code>2026-12-13-r2</code>, built from the corrected table. Every
              label value now falls inside the table range. Release <code>2026-12-13</code> stays as published.
            </li>
            <li>
              Added a <Link href="/data/compound-history/2026-12-13">compound identity release</Link> for the new
              snapshot. It records no changes.
            </li>
          </ul>
          <h2 id="feedback-2026-12-13">2026-12-13 — draft review</h2>
          <ul>
            <li>
              Opened public review of the Evidence Tier Schema draft:{" "}
              <Link href="/standards/evidence-tier/feedback">/standards/evidence-tier/feedback</Link>. It describes how
              feedback becomes errata or a release and lists six open questions found while writing the half-life
              claims.
            </li>
            <li>Added issue forms for spec feedback and data corrections, and citation metadata for archiving releases.</li>
          </ul>
          <h2 id="claims-2026-12-13">2026-12-13 — half-life claims</h2>
          <ul>
            <li>
              Published the half-life table as Evidence Tier 0.1.1 claims:{" "}
              <Link href="/data/claims/pk-half-lives">/data/claims/pk-half-lives</Link>. Ten values are{" "}
              <code>clinical</code>, each with the quoted FDA label sentence it came from. Thirty-two have no structured
              source and are <code>community</code>. Three rows store no value and are listed, not claimed.
            </li>
            <li>
              The current EGRIFTA SV and EGRIFTA WR labels state a tesamorelin half-life of 8 and 11 minutes. The
              calculator table stores 0.4–0.6 h. The table is unchanged; the claims file reports the difference.
            </li>
            <li>
              The 2026-11-18 table snapshot is unchanged. The claims are a new file and do not replace it.
            </li>
          </ul>
          <h2 id="blend-screen-2026-11-19">2026-11-19 — blend screen</h2>
          <ul>
            <li>
              Published the beta post-reconstitution screen:{" "}
              <Link href="/methods/blend-screen">/methods/blend-screen</Link>, with{" "}
              <code>packages/calculators/blend-screen.ts</code> checked against american-peptide{" "}
              <code>d35605d66498</code> (pull request 203). The module takes a sequence and a copper flag. It does not
              ship the catalog.
            </li>
            <li>
              The blend module now returns the over-delivery sentence when the over fraction is above 0.02, the same
              highlight the website already used.
            </li>
          </ul>
          <h2>2026-11-19 — method section anchors</h2>
          <ul>
            <li>
              Reconstitution, blend, and pharmacokinetic method pages list their sections and give each heading a
              fragment. The reconstitution formulas are{" "}
              <Link href="/methods/reconstitution#formulas">/methods/reconstitution#formulas</Link>.
            </li>
          </ul>
          <h2>2026-11-19 — example claims</h2>
          <ul>
            <li>
              Published two records that satisfy schema 0.1.1:{" "}
              <a href="/standards/evidence-tier/0.1.1/examples/vendor-price.json">a vendor price</a> and{" "}
              <a href="/standards/evidence-tier/0.1.1/examples/rodent-half-life.json">a rodent half-life</a>. The reading
              copy is <Link href="/standards/evidence-tier/examples">example claims</Link>.
            </li>
          </ul>
          <h2>2026-11-19 — section anchors</h2>
          <ul>
            <li>
              Spec headings now have stable fragment ids, and each spec page lists them. A section can be cited as{" "}
              <a href="/standards/evidence-tier/v0.1#4-freshness-and-revalidation">
                /standards/evidence-tier/v0.1#4-freshness-and-revalidation
              </a>
              .
            </li>
          </ul>
          <h2 id="citations-2026-11-18">2026-11-18 — citation forms</h2>
          <ul>
            <li>
              Published <Link href="/cite">how to cite</Link>, with BibTeX for Evidence Tier Schema 0.1.1 and the
              2026-11-18 dataset snapshot. The suggested citation also sits at the top of each spec page.
            </li>
          </ul>
          <h2>2026-11-18 — site opens</h2>
          <ul>
            <li>
              Published <Link href="/standards/evidence-tier/v0.1">Evidence Tier Schema v0.1</Link>, frozen to patch
              0.1.1, with JSON Schema. Patch pins:{" "}
              <Link href="/standards/evidence-tier/0.1.1">0.1.1</Link> and archived{" "}
              <Link href="/standards/evidence-tier/0.1.0">0.1.0</Link>.
            </li>
            <li>
              Recorded erratum <a href="/errata#e-001">E-001</a>: the 0.1.0 freshness table mixed an estimate kind
              into the tier column. 0.1.1 states that the kind override wins and <code>commercial</code> is 30 days.
            </li>
            <li>
              Published methods for <Link href="/methods/reconstitution">reconstitution</Link>,{" "}
              <Link href="/methods/blend">blends</Link>, and{" "}
              <Link href="/methods/pharmacokinetics">pharmacokinetics</Link>, matching the reference modules.
            </li>
            <li id="dataset-2026-11-18">
              Released dataset snapshot 2026-11-18: compound identity (111 rows), half-life inputs (44 rows), trials
              index (25 studies), and structured references. License CC BY 4.0.
            </li>
          </ul>
          <h2 id="before">Before this site</h2>
          <ul>
            <li>
              Schema 0.1.0 existed as code in the americanpeptide.com repository (<code>SCHEMA_VERSION</code>) without a
              citable URL. The written spec begins with the 0.1.1 text published here.
            </li>
          </ul>
        </div>
      </div>
    </article>
  );
}
