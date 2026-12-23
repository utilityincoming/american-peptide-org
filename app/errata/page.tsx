import styles from "@/components/PublicationArchive.module.css";
import { SectionNav } from "@/components/SectionNav";
import { AssetPicture } from "@/components/AssetPicture";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Errata",
  description: "Corrections to published American Peptide specifications and datasets.",
  alternates: { canonical: "/errata" },
};

export default function ErrataPage() {
  return (
    <article className={`reader ${styles.archive}`}>
      <div className="prose">
        <p className="kicker">Errata</p>
        <h1>Corrections</h1>
        <p className="lede">
          An erratum names a defect in a published version. The old URL stays up. The fix ships as a new version, linked
          from here and from the <Link href="/changelog">changelog</Link>.
        </p>
      </div>
      <SectionNav items={[
        { id: "e-001", label: "E-001 · Price freshness" },
        { id: "e-002", label: "E-002 · Tesamorelin half-life" },
        { id: "e-003", label: "E-003 · Compound identity" },
        { id: "e-004", label: "E-004 · Patch policy" },
        { id: "e-005", label: "E-005 · Meaning of FDA approval" },
      ]} />
      <div className="prose">
        <section className={styles.notice}>
          <div className={styles.noticeHeading}>
            <AssetPicture name="erratum-marker" width={220} height={148} alt="" />
            <h2 id="e-001">E-001 — Price freshness matched two windows</h2>
          </div>
          <p className="meta">Affects schema 0.1.0 · Corrected in 0.1.1 · Filed 18 November 2026</p>
          <p>
            <strong>What was wrong.</strong> Notes accompanying schema 0.1.0 put revalidation windows in a single table
            headed as tiers, and that table included a <code>commercial</code> row of 30 days.{" "}
            <code>commercial</code> is an estimate kind, not a tier. A vendor price is{" "}
            <code>vendor_reported</code> (6 months in the same table) and <code>commercial</code> at once, so the notes
            named two windows and no rule for which one applies.
          </p>
          <p className={styles.correction}>
            <strong>What to do instead.</strong> Use{" "}
            <Link href="/standards/evidence-tier/v0.1">schema 0.1.1</Link>. Windows exist on both axes. An estimate-kind
            override wins when one is defined. <code>commercial</code> is 30 days. A vendor price therefore revalidates
            every 30 days, and the 6-month <code>vendor_reported</code> default applies only when the kind has no
            override.
          </p>
          <p>
            <strong>What did not change.</strong> Tier weights, the claim fields required in 0.1.0, and records that
            leave <code>scope</code> unset. Adding <code>scope</code> in 0.1.1 is a compatible extension, not part of this
            erratum. The archived text is{" "}
            <Link href="/standards/evidence-tier/0.1.0">/standards/evidence-tier/0.1.0</Link>.
          </p>
          <a className="action" href="/changelog#evidence-tier-0.1.1">Release notes</a>
        </section>
        <section className={styles.notice}>
          <div className={styles.noticeHeading}>
            <AssetPicture name="erratum-marker" width={220} height={148} alt="" />
            <h2 id="e-002">E-002 — Tesamorelin half-life was from a superseded label</h2>
          </div>
          <p className="meta">
            Affects dataset snapshot 2026-11-18 (half-life inputs, structured references) · Corrected in snapshot
            2026-12-13 · Filed 13 December 2026
          </p>
          <p>
            <strong>What was wrong.</strong> The half-life table gave tesamorelin 0.4–0.6 h, noted as “FDA label
            (Egrifta): ~26–38 min”, and the structured reference <code>fda-egrifta</code> repeated that figure. The
            current labels state a mean elimination half-life of 8 minutes for EGRIFTA SV (1.4 mg of the 2 mg/vial
            formulation) and 11 minutes for EGRIFTA WR (1.28 mg of the 11.6 mg/vial formulation), in healthy subjects
            after a single subcutaneous dose. The table range was three to five times the labelled value.
          </p>
          <p>
            <strong>How it was found.</strong> Building the <Link href="/data/claims/pk-half-lives">half-life
            claims</Link> compared every FDA label value with the table's stored range. Tesamorelin was the only
            compound outside it. The quoted label sentences and SPL set ids are in the{" "}
            <a href="/data/sources/fda-label-half-lives-2026-12-13.json">label excerpts</a>.
          </p>
          <p className={styles.correction}>
            <strong>What to do instead.</strong> Use the{" "}
            <a href="/data/2026-12-13/pk-half-lives.json">2026-12-13 half-life table</a>, which stores 0.1333–0.1833 h
            (8–11 min). In the single-compartment model every time-based output scales with the half-life, so times to
            clear or to reach steady state computed from the old range were three to five times too long. Recompute
            tesamorelin results that used the 2026-11-18 table.
          </p>
          <p>
            <strong>What did not change.</strong> The other 43 half-life rows, the compound identity table, and the
            trials index. Those datasets are carried into the 2026-12-13 snapshot unchanged. The 2026-11-18 files stay
            at their URLs, and the{" "}
            <a href="/data/claims/pk-half-lives-2026-12-13.json">first claims release</a>, which recorded the
            disagreement, is kept as published.
          </p>
          <a className="action" href="/changelog#dataset-2026-12-13">Release notes</a>
        </section>
        <section className={styles.notice}>
          <div className={styles.noticeHeading}>
            <AssetPicture name="erratum-marker" width={220} height={148} alt="" />
            <h2 id="e-003">E-003 — Three FDA approvals, an alias, and a CAS number were wrong</h2>
          </div>
          <p className="meta">
            Affects dataset snapshots 2026-11-18 and 2026-12-13 (compound identity table) · Corrected in snapshot
            2026-12-23 · Filed 23 December 2026
          </p>
          <p>
            <strong>What was wrong.</strong> Both snapshots gave <code>fda_approved: false</code> for three compounds
            that were already approved when the first snapshot was released:
          </p>
          <ul>
            <li><code>secretin</code>: human secretin is <a href="https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=021256">CHIRHOSTIM, NDA 021256</a>, approved 9 April 2004.</li>
            <li><code>ss-31</code>: elamipretide is <a href="https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=215244">FORZINITY, NDA 215244</a>, approved 19 September 2025.</li>
            <li><code>apitegromab</code>: <a href="https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=761463">ISEMBYLD, BLA 761463</a>, approved 11 September 2026.</li>
          </ul>
          <p>
            The <code>apitegromab</code> record also listed SRK-439 as an alias. SRK-439 is a different antibody from
            the same company. The <code>thymalin</code> record gave CAS 86402-19-7, which PubChem and the FDA/NCATS
            substance registry do not contain.
          </p>
          <p>
            <strong>How it was found.</strong> All 111 approval flags were compared with the Drugs@FDA data files
            dated 22 December 2026. The applications behind each value are in the{" "}
            <a href="/data/sources/fda-approvals-2026-12-23.json">approval evidence</a>.
          </p>
          <p className={styles.correction}>
            <strong>What to do instead.</strong> Use the{" "}
            <a href="/data/2026-12-23/compounds.json">2026-12-23 compound identity table</a>. The three flags are{" "}
            <code>true</code>, the SRK-439 alias is removed, and the thymalin CAS number is null until a registry
            source supports one. Each record now carries <code>fda_approval_source_url</code> and{" "}
            <code>fda_checked_at</code>.
          </p>
          <p>
            <strong>Not part of this erratum.</strong> <code>cagrisema</code> also changes to <code>true</code>. Both
            earlier snapshots were right when released: the combination was approved on 17 December 2026, after the
            2026-12-13 snapshot. See the <a href="/changelog#cagrisema-2026-12-17">changelog</a>.
          </p>
          <p>
            <strong>What did not change.</strong> The half-life inputs and the trials index. The earlier files stay at
            their URLs.
          </p>
          <a className="action" href="/changelog#dataset-2026-12-23">Release notes</a>
        </section>
        <section className={styles.notice}>
          <div className={styles.noticeHeading}>
            <AssetPicture name="erratum-marker" width={220} height={148} alt="" />
            <h2 id="e-004">E-004 — 0.1.1 added a field in a patch release</h2>
          </div>
          <p className="meta">Affects schema 0.1.1 and the versioning policy · Filed 23 December 2026</p>
          <p>
            <strong>What was wrong.</strong> The <Link href="/changelog#versioning">versioning policy</Link> says a
            patch adds no field and that a record valid under the old patch stays valid. Version 0.1.1 added the
            optional <code>scope</code> field and a supersession rule that reads it. Under the policy that is a minor
            change and should have been numbered 0.2.0. The policy was published on 19 November 2026, one day after
            0.1.1, and did not record the exception.
          </p>
          <p>
            The 0.1.1 JSON Schema is also stricter than 0.1.0: <code>id</code> and <code>source_name</code> cannot be
            empty, and <code>retrieved_at</code> must be a date-time.
          </p>
          <p className={styles.correction}>
            <strong>What to do instead.</strong> Treat 0.1.0 and 0.1.1 as different record shapes and cite the one you
            used by its full version, for example{" "}
            <Link href="/standards/evidence-tier/0.1.1">/standards/evidence-tier/0.1.1</Link>. The 0.1.0 schema rejects
            a record that sets <code>scope</code>.
          </p>
          <p>
            <strong>What the /v0.1 URL promises.</strong> The <code>v0.1</code> URL is frozen to the 0.1.1 text, as that
            text says. The policy also said it tracks the newest patch. That was wrong and has been removed.
          </p>
          <p>
            <strong>What did not change.</strong> The 0.1.0 and 0.1.1 texts and schemas stay as published, and 0.1.1
            keeps its number.
          </p>
        </section>
        <section className={styles.notice}>
          <div className={styles.noticeHeading}>
            <AssetPicture name="erratum-marker" width={220} height={148} alt="" />
            <h2 id="e-005">E-005 — The FDA approval flag had no stated meaning</h2>
          </div>
          <p className="meta">
            Affects dataset snapshots 2026-11-18, 2026-12-13 and 2026-12-23 (compound identity table) · Corrected in
            snapshot 2026-12-24 · Filed 24 December 2026
          </p>
          <p>
            <strong>What was wrong.</strong> The table did not say whether <code>fda_approved</code> covers products that were
            later discontinued, or approved only in combination. It was <code>true</code> for <code>pramlintide</code>, whose only
            product is discontinued, but <code>false</code> for two compounds in the same position:
          </p>
          <ul>
            <li><code>sermorelin</code>: <a href="https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=019863">GEREF, NDA 019863</a>, approved 28 December 1990.</li>
            <li><code>gonadorelin</code>: <a href="https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=018123">FACTREL, NDA 018123</a>, approved 30 September 1982, and <a href="https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=019687">LUTREPULSE, NDA 019687</a>, approved 10 October 1989.</li>
          </ul>
          <p>
            Snapshot 2026-12-23 also gave <code>false</code> for <code>cagrilintide</code>, which the FDA approved in
            combination with semaglutide as{" "}
            <a href="https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=220573">GLEMWAY, NDA 220573</a>,
            on 17 December 2026. The two earlier snapshots predate that approval and were right about cagrilintide.
          </p>
          <p className={styles.correction}>
            <strong>What to do instead.</strong> Use the{" "}
            <a href="/data/2026-12-24/compounds.json">2026-12-24 compound identity table</a>. The flag is{" "}
            <code>true</code> if the FDA has ever approved a product containing the entry, alone or in
            combination, so all three values are now{" "}
            <code>true</code>. The flag does not mean that a product is sold today. For that, see the marketing status in
            the <a href="/data/sources/fda-approvals-2026-12-23-r2.json">approval evidence</a>.
          </p>
          <p>
            <strong>What did not change.</strong> The other 108 approval flags, the half-life inputs, and the trials
            index. The earlier files stay at their URLs.
          </p>
          <a className="action" href="/changelog#dataset-2026-12-24">Release notes</a>
        </section>
      </div>
    </article>
  );
}
