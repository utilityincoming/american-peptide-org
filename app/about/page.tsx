import styles from "@/components/PublicationArchive.module.css";
import { PropertyRelationship } from "@/components/PropertyRelationship";
import type { Metadata } from "next";
import Link from "next/link";
import { COM, publisher, REPO, SITE, website } from "@/lib/site";

const description =
  "Who publishes the American Peptide Project, how to reach it, how to cite and reuse its work, and how it relates to AmericanPeptide.com.";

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
          <h2 id="publisher">Publisher</h2>
          <p>
            Work on this site is credited to the American Peptide Project, which is run by [PLACEHOLDER: legal name of
            the person or organization, and its form, for example LLC], based in [PLACEHOLDER: city, state and
            country]. The <a href={REPO}>public source repository</a> contains publication sources, release
            artifacts, and revision history.
          </p>
          <p>Funding: [PLACEHOLDER: who pays for this work, and any commercial interest in the compounds listed].</p>
        </section>
        <section>
          <h2 id="contact">Contact</h2>
          <p>
            Report a wrong value with the <a href={`${REPO}/issues/new?template=data-correction.yml`}>data correction
            form</a>, or comment on the schema with the <a href={`${REPO}/issues/new?template=spec-feedback.yml`}>spec
            feedback form</a>. Both open public GitHub issues. For anything else, write to [PLACEHOLDER: contact email].
          </p>
        </section>
        <section>
          <h2 id="americanpeptide-com">Relationship to AmericanPeptide.com</h2>
          <p>
            <a href={COM}>AmericanPeptide.com</a> is the project's catalog and interactive tools. This site publishes
            the standards, methods, and dated datasets behind them. The compound identity table is drawn from the .com
            catalog and corrected here through dated snapshots and errata, so the two can differ. Cite this site, not
            the live catalog. Both sites are operated by [PLACEHOLDER: confirm the same publisher, or name the .com
            operator].
          </p>
        </section>
        <section>
          <h2 id="affiliation">No affiliation with similarly named organizations</h2>
          <p>
            The American Peptide Project is not affiliated with the American Peptide Society or with the former
            American Peptide Company.
          </p>
        </section>
        <section>
          <h2>Privacy</h2>
          <p>The <Link href="/privacy">privacy page</Link> describes what this site collects.</p>
        </section>
      </div>
    </article>
  );
}
