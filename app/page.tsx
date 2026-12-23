import { Arrow } from "@/components/Arrow";
import Link from "next/link";
import { HOME_DESCRIPTION, publisher, website } from "@/lib/site";
import { DATASET_SNAPSHOT, longDate } from "@/lib/releases";

const CARDS = [
  {
    href: "/standards/evidence-tier/0.1.1",
    icon: "M5 2h10l4 4v16H5z M14 2v5h5M9 11h6M9 15h6",
    kicker: "Cite this",
    title: "Evidence Tier Schema 0.1.1",
    body: "A versioned spec for claim-level provenance. The public text of the 0.1 line, with a JSON Schema and a changelog.",
  },
  {
    href: "/methods",
    icon: "M8 3h8M10 3v7l-6 10q0 1 2 1h12q2 0 2-1l-6-10V3M8 14h8",
    kicker: "How the numbers are made",
    title: "Calculator methods",
    body: "Reconstitution, blend draws, the beta blend screen, and single-compartment pharmacokinetics: formulas, assumptions, edge cases, and the unit-arithmetic scope note.",
  },
  {
    href: "/data",
    icon: "M3 6a9 3 0 1 0 18 0 9 3 0 1 0-18 0v12a9 3 0 0 0 18 0V6M3 12a9 3 0 0 0 18 0",
    kicker: "CC BY 4.0",
    title: "Dataset exports",
    body: "Compound identity table, half-life inputs, a ClinicalTrials.gov snapshot, and structured references.",
  },
  {
    href: "/open-source",
    icon: "M6 7l-5 5 5 5m12-10 5 5-5 5M14 4l-4 16",
    kicker: "MIT",
    title: "Reference modules",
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
        <div>
          <p className="kicker">The American Peptide Project</p>
          <h1>Standards <em>you can cite.</em></h1>
          <p className="lede">
            American Peptide is an American peptide company building open research infrastructure. We publish
            evidence standards, scientific methods, and versioned datasets at no cost, with open-source code
            you can inspect and reuse.
          </p>
          <p className="hero-links">
            <Link prefetch={false} href="/standards/evidence-tier">Read the evidence standard <Arrow /></Link>
            <Link prefetch={false} href="/open-source">Explore the open-source code</Link>
          </p>
        </div>
        <img className="hero-art" src="/assets/ribbon.svg" alt="" width="600" height="450"
          loading="eager" fetchPriority="high" />
      </section>
      <div className="grid publications">
        {CARDS.map((card) => (
          <Link prefetch={false} key={card.href} href={card.href} className="card">
            <div className="card-icons">
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={card.icon} /></svg>
              <Arrow />
            </div>
            <p className="kicker">{card.kicker}</p>
            <h2>{card.title}</h2>
            <p>{card.body}</p>
          </Link>
        ))}
      </div>
      <section className="versions">
        <h2 className="kicker">Current public versions</h2>
        <ul>
          <li>
            <Link prefetch={false} href="/standards/evidence-tier/v0.1">Evidence Tier Schema v0.1</Link> — frozen to patch 0.1.1
            (18 November 2026). <Link prefetch={false} href="/standards/evidence-tier/0.1.0">0.1.0 is archived</Link>.
          </li>
          <li>
            Erratum <Link prefetch={false} href="/errata#e-001">E-001</Link> records the 0.1.0 freshness ambiguity and the
            correction. <Link prefetch={false} href="/errata#e-002">E-002</Link> corrects the tesamorelin half-life and{" "}
            <Link prefetch={false} href="/errata#e-003">E-003</Link> corrects three FDA approval values.
          </li>
          <li><Link prefetch={false} href="/news/2026-trial-benchmark">Project news · More studies, a small shift in registry share</Link></li>
          <li><Link prefetch={false} href="/reports/peptide-research-2026">Peptide research 2026</Link> covers 899 registered studies across five interventions.</li>
          <li>
            Dataset snapshot <time dateTime={DATASET_SNAPSHOT}>{longDate(DATASET_SNAPSHOT)}</time>. See the{" "}
            <Link prefetch={false} href="/changelog">changelog</Link> and the <Link prefetch={false} href="/cite">citation forms</Link>.
          </li>
        </ul>
      </section>
    </>
  );
}
