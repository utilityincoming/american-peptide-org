import { TechnicalArticle } from "@/components/MethodSchema";
import { publicationTitles } from "@/lib/citation-links";
import { publicationMetadata } from "@/lib/publication-metadata";
import { PROJECT_NAME } from "@/lib/site";
import { ClaimSourceTrace } from "@/components/ClaimSourceTrace";
import { WorkedExample } from "@/components/WorkedExample";
import type { Metadata } from "next";
import Link from "next/link";

const path = "/standards/evidence-tier/examples";
const title = publicationTitles[path];

export const metadata: Metadata = {
  title,
  description: "Check the source, scope and date of a peptide claim. Compare a clinical trial record, a registry formula and two examples from the Evidence Tier Schema.",
  ...publicationMetadata(path, "og-evidence.png", "article"),
};

export default function ExamplesPage() {
  return (
    <article className="prose">
      <TechnicalArticle path={path} image="og-evidence.png" />
      <p className="breadcrumb kicker"><Link href="/standards/evidence-tier">Evidence Tier Schema</Link> / Examples</p>
      <h1>{title}</h1>
      <p className="lede">
        Start with one statement you want to check. The same peptide can have a formula from a registry,
        a half-life from an animal study and a result from a human trial. Each claim needs its own source.
      </p>
      <p className="meta">By the {PROJECT_NAME} · Schema 0.1.1</p>
      <ol>
        <li><strong>Find the original record.</strong> Match the identifier and field to the value being quoted.</li>
        <li><strong>Check its scope.</strong> Look for the species, population, route and measured outcome.</li>
        <li><strong>Check the date.</strong> A registry entry can change. Record the snapshot and look for
          any <Link href="/errata">published corrections</Link>.</li>
      </ol>
      <h2 id="clinical-trials">How are clinical trial claims classified?</h2>
      <p>
        Take <a href="https://clinicaltrials.gov/study/NCT03951753">NCT03951753</a>. Its intervention fields
        name both semaglutide and tirzepatide. In the <Link href="/data/trial-cohort">trial cohort</Link>,
        this study contributes once to each name and once to the total. The statement that both names
        appear is a registry lookup, so its tier is <code>reference</code>.
      </p>
      <p>
        A claim about an outcome measured in the human participants needs the actual results. That claim
        can be <code>clinical</code> under the <Link href="/standards/evidence-tier/0.2.0">published specification</Link>.
        The tier identifies the source. To judge the strength of the finding, inspect the comparison group,
        sample size, outcome definition and uncertainty in the reported effect.
      </p>
      <p>
        The <Link href="/reports/peptide-research-2026">2026 research report</Link> counts public postings.
        A rise in that count alone says nothing about whether a treatment worked.
      </p>

      <ClaimSourceTrace />
      <p>
        Compare this registry formula with an <Link href="/methods/averagine">averagine estimate</Link> for
        the same mass. The next two records are illustrative examples of how dates and scope affect a claim.
      </p>

      <h2>Vendor price</h2>
      <p>
        <a href="/standards/evidence-tier/0.1.1/examples/vendor-price.json">vendor-price.json</a> is{" "}
        <code>vendor_reported</code> and <code>commercial</code>. The tier default would wait 6 months. The kind
        override is 30 days, and the override wins. Retrieved 18 November 2026, the claim is stale on 18 December
        2026.
      </p>
      <pre className="formula">{`tier           vendor_reported
estimate_kind  commercial
window         30 days`}</pre>

      <WorkedExample />

      <p>
        Compare the <Link href="/data/claims/pk-half-lives">published half-life claims</Link> with their sources.
        Use the <Link href="/standards/evidence-tier/validate">schema validator</Link> to check record structure
        and the specification to check <Link href="/standards/evidence-tier/0.2.0#4-freshness-and-revalidation">freshness</Link>{" "}
        and <Link href="/standards/evidence-tier/0.2.0#5-scope-notes">scope notes</Link>.
        A 0.2.0 range-only label example is{" "}
        <a href="/standards/evidence-tier/0.2.0/examples/label-range.json">label-range.json</a>.
      </p>
    </article>
  );
}
