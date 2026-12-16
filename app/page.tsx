import Link from "next/link";
import { Glyph, Helix } from "@/components/Marks";
import { COM, HOME_DESCRIPTION, publisher, website } from "@/lib/site";
import { DATASET_SNAPSHOT, longDate } from "@/lib/releases";

const CARDS = [
  {
    href: "/standards/evidence-tier/v0.1",
    kicker: "Cite this",
    title: "Evidence Tier Schema 0.1.1",
    glyph: "standard" as const,
    body: "A versioned spec for claim-level provenance. The public text of the 0.1 line, with a JSON Schema and a changelog.",
  },
  {
    href: "/methods",
    kicker: "How the numbers are made",
    title: "Calculator methods",
    glyph: "method" as const,
    body: "Reconstitution, blend draws, the beta blend screen, and single-compartment pharmacokinetics: formulas, assumptions, edge cases, and the unit-arithmetic scope note.",
  },
  {
    href: "/data",
    kicker: "CC BY 4.0",
    title: "Dataset exports",
    glyph: "data" as const,
    body: "Compound identity table, half-life inputs, a ClinicalTrials.gov snapshot, and structured references.",
  },
  {
    href: "/open-source",
    kicker: "MIT",
    title: "Reference modules",
    glyph: "code" as const,
    body: "The calculators as dependency-free TypeScript, and the tier schema as JSON you can validate against.",
  },
];

export default function HomePage() {
  const ld = {
    "@context": "https://schema.org",
    ...website,
    description: HOME_DESCRIPTION,
    publisher,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="hero">
        <Helix />
        <p className="kicker">The American Peptide Project</p>
        <h1>Standards you can cite.</h1>
        <p className="lede">
          American Peptide is an American peptide company building open research infrastructure. We publish
          evidence standards, scientific methods, and versioned datasets at no cost, with open-source code
          you can inspect and reuse.
        </p>
        <p className="cta-row">
          <Link className="btn" href="/standards/evidence-tier">Read the evidence standard</Link>
          <Link className="btn btn-ghost" href="/open-source">Explore the open-source code</Link>
        </p>
      </section>
      <div className="proof" aria-label="Publication counts">
        <div><span>Compounds</span>111 compounds</div>
        <div><span>Pharmacokinetics</span>44 PK inputs</div>
        <div><span>Provenance</span>6 tiers</div>
        <div><span>License</span>CC BY 4.0</div>
      </div>
      <div className="grid">
        {CARDS.map((card) => (
          <Link key={card.href} href={card.href} className="card">
            <Glyph name={card.glyph} />
            <p className="kicker">{card.kicker}</p>
            <h2>{card.title}</h2>
            <p>{card.body}</p>
          </Link>
        ))}
      </div>
      <section className="ledger-block">
        <h2>Current public versions</h2>
        <div className="table-wrap">
          <table className="ledger">
            <thead>
              <tr><th>Record</th><th>Date</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <Link href="/standards/evidence-tier/v0.1">Evidence Tier Schema v0.1</Link> — frozen to patch 0.1.1
                  (18 November 2026). <Link href="/standards/evidence-tier/0.1.0">0.1.0 is archived</Link>.
                </td>
                <td><time dateTime="2026-11-18">2026-11-18</time></td>
              </tr>
              <tr>
                <td>
                  Erratum <Link href="/errata#e-001">E-001</Link> records the 0.1.0 freshness ambiguity and the
                  correction. <Link href="/errata#e-002">E-002</Link> corrects the tesamorelin half-life.
                </td>
                <td><time dateTime="2026-12-13">2026-12-13</time></td>
              </tr>
              <tr>
                <td>
                  Dataset snapshot <time dateTime={DATASET_SNAPSHOT}>{longDate(DATASET_SNAPSHOT)}</time>. See the{" "}
                  <Link href="/changelog">changelog</Link> and the <Link href="/cite">citation forms</Link>.
                </td>
                <td><time dateTime={DATASET_SNAPSHOT}>{DATASET_SNAPSHOT}</time></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <aside className="close-band">
        <Helix className="helix-rule" />
        <p>Published specifications, methods, and data inform corresponding tools.</p>
        <a className="btn btn-ghost" href={COM}>americanpeptide.com</a>
      </aside>
    </>
  );
}
