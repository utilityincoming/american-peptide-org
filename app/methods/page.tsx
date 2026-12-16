import { Arrow } from "@/components/Arrow";
import { publicationMetadata } from "@/lib/publication-metadata";
import { AssetPicture } from "@/components/AssetPicture";
import { methods } from "@/lib/calculator-methods";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Calculator methods",
  description: "Methodology for the American Peptide reconstitution, blend, and pharmacokinetic calculators.",
  ...publicationMetadata("/methods", "og-methods.png"),
};

export default function MethodsPage() {
  return (
    <article className="library">
      <p className="kicker">Methods</p>
      <h1 className="page-title">How the calculators work</h1>
      <p className="lede">
        These pages document the formulas, assumptions, edge cases, and scope notes behind the calculators.
      </p>
      <nav aria-label="Calculator methods">
        <ul className="pipeline">
          {methods.map((method, index) => (
            <li key={method.id}>
              <Link href={`/methods/${method.id}`} className="card">
                <AssetPicture name={`method-${method.id}`} width={480} height={220} alt="" eager={index === 0} />
                <span>{method.title} <Arrow /></span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="method-context">
        <p className="note">
          Every output of these calculators is estimate kind <code>computed</code> and tier <code>reference</code> when
          the inputs are the reader’s own figures. The canonical scope note is: “Unit arithmetic or a registry lookup
          from the stated inputs. This is a value, not a dosing recommendation.” Registry-backed inputs, such as a
          half-life copied from a label, keep the tier of that source. The arithmetic does not promote them.
        </p>
        <p>
          Reference implementations: <Link href="/open-source">open-source modules</Link>. Worked numbers in the tests
          match the examples on these pages.
        </p>
      </div>
    </article>
  );
}
