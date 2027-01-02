import { Arrow } from "@/components/Arrow";
import Link from "next/link";
import { HOME_DESCRIPTION, publisher, website } from "@/lib/site";
import { DATASET_SNAPSHOT, longDate } from "@/lib/releases";

const CARDS = [
  {
    href: "/standards/evidence-tier/0.2.0",
    icon: "M5 2h10l4 4v16H5z M14 2v5h5M9 11h6M9 15h6",
    kicker: "Cite this",
    title: "Evidence Tier Schema 0.2.0",
    body: "A versioned spec for claim-level provenance. The current minor release, with a JSON Schema and a changelog.",
  },
  {
    href: "/methods",
    icon: "M8 3h8M10 3v7l-6 10q0 1 2 1h12q2 0 2-1l-6-10V3M8 14h8",
    kicker: "How the numbers are made",
    title: "Calculator methods",
    body: "Check formulas and worked examples for reconstitution, blends and pharmacokinetic half-life.",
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
            American Peptide publishes open standards, calculator methods and research data for peptide science.
            Trace claims to their sources, explore clinical trial records and cite the exact version you used.
          </p>
          <p className="hero-links">
            <Link prefetch={false} href="/standards/evidence-tier">Read the evidence standard <Arrow /></Link>
            <Link prefetch={false} href="/methods/reconstitution">Reconstitution calculator method</Link>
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
      <section className="versions prose">
        <p className="kicker">Research spotlight · 31 December 2026</p>
        <h2>Five peptides in the trial registry</h2>
        <p>
          ClinicalTrials.gov first posted 178 interventional studies naming at least one of five selected peptides
          from January 1 through December 31, 2026. The same period in 2025 had 138. The registry also grew,
          so the share changed much less than the study count.
        </p>
        <div className="hero-links">
          <Link prefetch={false} href="/reports/peptide-research-2026">Read the 2026 research report <Arrow /></Link>
          <Link prefetch={false} href="/data/trial-cohort">Browse all 902 studies</Link>
        </div>
      </section>
      <section className="versions">
        <h2 className="kicker">Current public versions</h2>
        <ul>
          <li>
            <Link prefetch={false} href="/standards/evidence-tier/0.2.0">Evidence Tier Schema 0.2.0</Link> (1 January 2027). <Link prefetch={false} href="/standards/evidence-tier/0.1.1">0.1.1 stays frozen</Link>. <Link prefetch={false} href="/standards/evidence-tier/0.1.0">0.1.0 is archived</Link>.
          </li>
          <li>
            Erratum <Link prefetch={false} href="/errata#e-001">E-001</Link> records the 0.1.0 freshness ambiguity and the
            correction. <Link prefetch={false} href="/errata#e-002">E-002</Link> corrects the tesamorelin half-life and{" "}
            <Link prefetch={false} href="/errata#e-003">E-003</Link> corrects three FDA approval values.{" "}
            <Link prefetch={false} href="/errata#e-004">E-004</Link> records that 0.1.1 added a field in a patch release, and{" "}
            <Link prefetch={false} href="/errata#e-005">E-005</Link> states the meaning of the FDA approval flag.
          </li>
          <li><Link prefetch={false} href="/news/evidence-tier-0-2-0">Project news · Evidence Tier Schema 0.2.0 answers the half-life questions</Link></li>
          <li><Link prefetch={false} href="/news/2026-full-year-benchmark">Project news · Full-year postings rose, and the registry share barely moved</Link></li>
          <li>
            Dataset snapshot <time dateTime={DATASET_SNAPSHOT}>{longDate(DATASET_SNAPSHOT)}</time>. See the{" "}
            <Link prefetch={false} href="/changelog">changelog</Link> and the <Link prefetch={false} href="/cite">citation forms</Link>.
          </li>
        </ul>
      </section>
    </>
  );
}
