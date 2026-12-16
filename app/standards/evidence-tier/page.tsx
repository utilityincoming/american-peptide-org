import { PublicationDiagram } from "@/components/PublicationDiagram";
import { ReleasePanel } from "@/components/ReleasePanel";
import styles from "@/components/PublicationVisuals.module.css";
import { citation, citationFile, citationLicense } from "@/lib/citations";
import { releases, releasePath } from "@/lib/releases";
import { EvidenceTierDiagram } from "@/components/EvidenceTierDiagram";
import { SITE_NAME } from "@/lib/site";
import { SectionHero, SchemaFlow } from "@/components/AssetPicture";
import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Evidence Tier Schema",
  description: "Version index for the American Peptide Evidence Tier Schema.",
  openGraph: { type: "website", siteName: SITE_NAME, url: "/standards/evidence-tier", images: [{ url: "/assets/og-evidence.png", width: 1200, height: 630, alt: "Evidence Tier Schema. Public methods and standards." }] },
  twitter: { card: "summary_large_image", images: ["/assets/og-evidence.png"] },
  alternates: { canonical: "/standards/evidence-tier" },
};

export default function StandardsIndex() {
  const release = releases[releases.length - 1];
  const spec = releasePath(release.version);
  const record = citation(spec)!;

  return (
    <article className="prose">
      <Breadcrumb current="Standards" />
      <p className="kicker">Standard</p>
      <h1 className="page-title">Evidence Tier Schema</h1>
      <p className="lede">
        A claim-level provenance standard for peptide reference data. A tier says where a number came from. It does not say how confident the prose
        sounds, and it is not a study-design ladder.
      </p>
      <ReleasePanel
        title="Cite and reuse the current schema"
        version={<>Version <strong>{release.version}</strong></>}
        license={citationLicense}
      >
        <ul className={styles.releaseLinks}>
          <li><Link href={spec}>Pinned specification</Link></li>
          <li><a href={`${spec}/schema.json`} download>JSON Schema</a></li>
          <li><a href={citationFile(record.key, "bib")} download>BibTeX</a></li>
          <li><a href={citationFile(record.key, "json")}>DataCite metadata</a></li>
          <li><Link href={`/changelog#${release.notes}`}>Release notes</Link></li>
        </ul>
      </ReleasePanel>
      <SectionHero name="evidence" />
      <SchemaFlow />
      <EvidenceTierDiagram />
      <PublicationDiagram name="evidence-architecture" />
      <div className="grid">
        <Link href="/standards/evidence-tier/compare" className="card">
          <h2>Compare releases</h2><p>See what changed between two releases.</p>
        </Link>
        <Link href="/standards/evidence-tier/validate" className="card">
          <h2>Validate a claim</h2><p>Check a JSON record against a published schema.</p>
        </Link>
        <Link href="/standards/evidence-tier/v0.1" className="card">
          <p className="kicker">Cite this URL</p>
          <h2>v0.1</h2>
          <p>Frozen to schema 0.1.1, the first public text. JSON Schema included.</p>
        </Link>
        <Link href="/standards/evidence-tier/examples" className="card">
          <p className="kicker">Worked records</p>
          <h2>Example claims</h2>
          <p>A vendor price, where the 30-day kind override wins, and a rodent half-life that a human figure cannot supersede.</p>
        </Link>
        <Link href="/standards/evidence-tier/feedback" className="card">
          <p className="kicker">Public draft</p>
          <h2>Comment on the draft</h2>
          <p>How review works, and six open questions found by applying 0.1.1 to the half-life table.</p>
        </Link>
        <Link href="/standards/evidence-tier/0.1.0" className="card">
          <p className="kicker">Superseded</p>
          <h2>0.1.0</h2>
          <p>Archived code-stamped shape, including the freshness defect corrected in 0.1.1.</p>
        </Link>
      </div>
      <p className="lede" style={{ marginTop: "1.5rem" }}>
        <strong>Stability.</strong> Each version is frozen at its URL and never rewritten. Patch and minor releases
        stay backward compatible; a breaking change means a new major at a new URL. To depend on an exact shape, cite
        a pinned patch such as <code>0.1.1</code> rather than <code>v0.1</code>. The full rule, including the
        deprecation window, is in the <Link href="/changelog#versioning">versioning policy</Link>.
      </p>
    </article>
  );
}
