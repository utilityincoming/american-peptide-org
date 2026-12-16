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
      </div>
    </article>
  );
}
