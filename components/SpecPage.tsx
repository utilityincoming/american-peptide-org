import { CitationCard } from "./CitationTools";
import { citationFile, citationReference } from "@/lib/citation-links";
import { EVIDENCE_ROOT, longDate, releasePath, releases } from "@/lib/releases";
import styles from "./SpecPage.module.css";
import { SectionNav } from "./SectionNav";
import fs from "node:fs";
import path from "node:path";
import { headingSlug, Markdown } from "@/lib/markdown";
import { publisher, SITE, website } from "@/lib/site";

export function SpecPage({
  file,
  version,
}: {
  file: string;
  version: string;
}) {
  // The v0.1 page renders the 0.1.1 text, so both name the pinned release as canonical.
  const canonical = releasePath(version);
  const source = fs.readFileSync(path.join(process.cwd(), "content", file), "utf8");
  const heading = source.match(/^# (.+)\r?\n/);
  if (!heading) throw new Error(`Missing title in ${file}`);
  const archived = version === "0.1.0";
  const release = releases.find((item) => item.version === version);
  if (!release) throw new Error(`Unknown schema release ${version}`);
  const published = longDate(release.date);
  const record = citationReference(releasePath(version))!;
  const sections = source
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .map((line) => {
      const title = line.slice(3);
      return { label: title.replace(/[`*]/g, ""), id: headingSlug(title) };
    });
  const ld = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: `American Peptide Evidence Tier Schema ${version}`,
    version,
    image: `${SITE}/assets/og-release-${version}.png`,
    datePublished: release.date,
    inLanguage: "en",
    url: `${SITE}${canonical}`,
    isAccessibleForFree: true,
    license: "https://creativecommons.org/licenses/by/4.0/",
    author: publisher,
    publisher: { "@id": publisher["@id"] },
    isPartOf: website,
    "@id": `${SITE}${canonical}#article`,
    citation: `American Peptide Project. Evidence Tier Schema, version ${version}. ${published}. ${SITE}${canonical}`,
  };
  return (
    <article className={`reader ${styles.spec}`} data-archived={archived}>
      <header className="prose">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
        <p className="breadcrumb kicker">
          <a href={EVIDENCE_ROOT}>Standards</a>
          <span aria-hidden="true">/</span>
          <span className="pill">{archived ? "Archived" : "Version " + version}</span>
        </p>
        <h1>{heading[1]}</h1>
        <div className={styles.tools}>
          <details>
            <summary>{archived ? "Archived record" : "Cite this release"}</summary>
            <p className="meta actions">Canonical URL <a href={canonical}>{canonical}</a></p>
            {archived ? <div className="cite"><p>{ld.citation}</p></div> :
              <CitationCard text={ld.citation}>
                <a href={citationFile(record.key, "bib")} download>BibTeX</a>
                <a href={citationFile(record.key, "ris")} download>RIS</a>
                <a href={citationFile(record.key, "json")}>DataCite metadata</a>
              </CitationCard>}
          </details>
          <div className={styles.links}>
            <a href={`${canonical}/schema.json`}>JSON Schema</a>
            <a href="/cite">How to cite</a>
            <a href={`${EVIDENCE_ROOT}/compare`}>Compare releases</a>
          </div>
        </div>
      </header>
      <SectionNav items={sections} linkPath={releasePath(version)} />
      <Markdown source={source.slice(heading[0].length)} />
    </article>
  );
}
