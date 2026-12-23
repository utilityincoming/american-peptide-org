import { publicationTitles } from "@/lib/citation-links";
import { Arrow } from "@/components/Arrow";
import { publicationMetadata } from "@/lib/publication-metadata";
import { AssetPicture } from "@/components/AssetPicture";
import { methods } from "@/lib/calculator-methods";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Peptide calculator methods",
  description: "Review peptide calculator formulas for reconstitution, blends and pharmacokinetic half-life. Follow worked examples and check the source of each input.",
  ...publicationMetadata("/methods", "og-methods.png"),
};

export default function MethodsPage() {
  return (
    <article className="library">
      <p className="kicker">Methods</p>
      <h1 className="page-title">How the peptide calculators work</h1>
      <p className="lede">
        Each method lists the inputs, shows the calculation and explains when its assumptions break down.
        Use the worked examples to compare a result with the reference code.
      </p>
      <nav aria-label="Calculator methods">
        <ul className="pipeline">
          {methods.map((method, index) => (
            <li key={method.id}>
              <Link href={`/methods/${method.id}`} className="card">
                <AssetPicture name={`method-${method.id}`} width={480} height={220} alt={method.imageAlt} eager={index === 0} />
                <span>{publicationTitles[`/methods/${method.id}`]} <Arrow /></span>
                <p>{method.output}</p>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <section className="prose">
        <h2>How to check a calculation</h2>
        <p>
          Start with the units. In the <Link href="/methods/reconstitution#worked-example">reconstitution example</Link>,
          concentration describes an amount per volume. The scale on the syringe measures volume.
          To see how the two relate, trace each unit through the formula before comparing rounded results.
        </p>
        <p>
          A <Link href="/methods/blend">blend calculation</Link> asks whether the same volume can meet several
          targets. The <Link href="/methods/blend-screen">screening rules</Link> answer a separate question about
          potential concerns with a pair. Passing a screen cannot establish compatibility.
        </p>
        <h2>Where did the inputs come from?</h2>
        <p>
          A <Link href="/methods/pharmacokinetics">half-life model</Link> can produce a precise curve from an
          uncertain estimate. Compare the <Link href="/data/claims/pk-half-lives">source claims</Link> with
          the calculator table and check the route and population before interpreting the curve.
        </p>
        <p>
          Mass spectrometry has a similar distinction between a model and a recorded value.
          See <Link href="/methods/averagine">what averagine estimates</Link> and how it compares with
          the molecular formula for glutathione.
        </p>
      </section>
      <div className="method-context">
        <p className="note">
          With your own inputs, the result has estimate kind <code>computed</code> and tier <code>reference</code>.
          The underlying inputs keep their original evidence tiers. See the{" "}
          <Link href="/standards/evidence-tier/0.1.1#5-scope-notes">scope note</Link> for the limits of unit
          arithmetic. Calculator results cannot establish a dose.
        </p>
        <p>
          Run the <Link href="/open-source">open-source examples</Link> or check the{" "}
          <Link href="/standards/evidence-tier/examples">evidence tier examples</Link> to see how the project
          records the source of a number.
        </p>
      </div>
    </article>
  );
}
