import styles from "@/components/PublicationArchive.module.css";
import { PropertyRelationship } from "@/components/PropertyRelationship";
import type { Metadata } from "next";
import Link from "next/link";
import { publisher, REPO, SITE, website } from "@/lib/site";

const description =
  "What the American Peptide Project publishes, how to cite and reuse its work, and how its publications relate to the interactive tools.";

export const metadata: Metadata = {
  title: "About the American Peptide Project",
  description,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${SITE}/about#page`,
    url: `${SITE}/about`,
    name: "About the American Peptide Project",
    description,
    about: publisher,
    isPartOf: website,
  };

  return (
    <article className={styles.archive}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="library-intro">
        <div>
          <h1 className="page-title">About the American Peptide Project</h1>
          <p className="lede">
            AmericanPeptide.org publishes public evidence standards, scientific and computational methods,
            reference implementations, and versioned datasets for peptide science.
          </p>
        </div>
        <img src="/assets/ribbon.svg" alt="" width="600" height="450" loading="eager" fetchPriority="high" />
      </div>
      <PropertyRelationship />
      <div className={styles.about}>
        <section>
          <h2>Evidence and methodology</h2>
          <p>
            The <Link href="/standards/evidence-tier">Evidence Tier Schema</Link> defines how factual claims
            record provenance. The <Link href="/methods">calculator methods</Link> document formulas,
            assumptions, and scope. The <Link href="/data">dataset exports</Link> identify upstream sources
            and provide checksums and field schemas.
          </p>
        </section>
        <section>
          <h2>Versions, corrections, and citations</h2>
          <p>
            Use the <Link href="/changelog">changelog</Link> to track releases and <Link href="/errata">errata</Link>{" "}
            to find documented corrections. Cite the exact specification release or dated dataset snapshot
            you used. The <Link href="/cite">citation guide</Link> explains how to find versioned links and
            download citation records.
          </p>
        </section>
        <section>
          <h2 id="licensing">Licensing and reuse</h2>
          <p>
            The specification, schemas, datasets, and <a href="/assets/LICENSE.md">artwork</a> are available under{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. The{" "}
            <Link href="/open-source">calculator modules</Link> are available under the MIT License.
          </p>
        </section>
        <section>
          <h2>Project record</h2>
          <p>
            The American Peptide Project is credited as the publisher. The{" "}
            <a href={REPO}>public source repository</a> contains publication sources, release artifacts,
            and revision history.
          </p>
        </section>
      </div>
    </article>
  );
}
