import { publicationMetadata } from "@/lib/publication-metadata";
import { PublicationDiagram } from "@/components/PublicationDiagram";
import { ReleasePanel } from "@/components/ReleasePanel";
import styles from "@/components/PublicationVisuals.module.css";
import { citation, citationFile, citationLicense } from "@/lib/citations";
import { releases, releasePath } from "@/lib/releases";
import { EvidenceTierDiagram } from "@/components/EvidenceTierDiagram";
import { SectionHero, SchemaFlow } from "@/components/AssetPicture";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Evidence Tier Schema",
  description: "Trace peptide research claims to their sources with the Evidence Tier Schema. Compare releases, download the JSON Schema and review worked examples.",
  ...publicationMetadata("/standards/evidence-tier", "og-evidence.png"),
};

export default function StandardsIndex() {
  const release = releases[releases.length - 1];
  const spec = releasePath(release.version);
  const record = citation(spec)!;

  return (
    <article className="library">
      <header className="library-intro">
        <div>
          <p className="kicker">Standard</p>
          <h1 className="page-title">Evidence Tier Schema</h1>
          <p className="lede">
            Each tier tells you where a claim came from. Use the standard to record the source, scope
            and retrieval date of a value, then check whether the source supports the claim.
          </p>
          <p className="hero-links">
            <Link href="/standards/evidence-tier/examples">See worked evidence examples</Link>
            <Link href="/data/claims/pk-half-lives">Check half-life sources</Link>
          </p>
        </div>
        <SectionHero name="evidence" />
      </header>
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
      <SchemaFlow />
      <div className="library-pair">
        <EvidenceTierDiagram />
        <PublicationDiagram name="evidence-architecture" />
      </div>
      <div className="grid">
        <Link href="/standards/evidence-tier/compare" className="card">
          <h2>Compare releases</h2><p>See what changed between two releases.</p>
        </Link>
        <Link href="/standards/evidence-tier/validate" className="card">
          <h2>Validate a claim</h2><p>Check a JSON record against a published schema.</p>
        </Link>
        <Link href="/standards/evidence-tier/0.1.1" className="card">
          <p className="kicker">Previous minor</p>
          <h2>0.1.1</h2>
          <p>The frozen 0.1 text. Records valid under 0.1.1 stay valid under 0.2.0.</p>
        </Link>
        <Link href="/standards/evidence-tier/v0.1" className="card">
          <p className="kicker">Frozen alias</p>
          <h2>v0.1</h2>
          <p>The same text as 0.1.1. It will not move to a later patch, so cite 0.1.1.</p>
        </Link>
        <Link href="/standards/evidence-tier/examples" className="card">
          <p className="kicker">Worked records</p>
          <h2>Evaluate a research claim</h2>
          <p>Distinguish trial registration from human outcomes and check the scope and freshness of a source.</p>
        </Link>
        <Link href="/standards/evidence-tier/feedback" className="card">
          <p className="kicker">Public draft</p>
          <h2>Comment on the draft</h2>
          <p>How review works, and the six questions answered in 0.2.0.</p>
        </Link>
        <Link href="/standards/evidence-tier/0.1.0" className="card">
          <p className="kicker">Superseded</p>
          <h2>0.1.0</h2>
          <p>Archived code-stamped shape, including the freshness defect corrected in 0.1.1.</p>
        </Link>
      </div>
      <p className="stability">
        <strong>Stability.</strong> Each version is frozen at its URL and never rewritten. Patch and minor releases
        stay backward compatible; a breaking change means a new major at a new URL. Cite the full version, such as <code>0.2.0</code>. The <code>v0.1</code> URL is frozen to 0.1.1. The full rule, including the
        deprecation window, is in the <Link href="/changelog#versioning">versioning policy</Link>.
      </p>
    </article>
  );
}
