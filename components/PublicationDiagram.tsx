const diagrams = {
  reconstitution: {
    height: 343,
    alt: "Vial mass A and diluent volume W give concentration C = A / W. Target dose D gives draw volume V = D / C. The U-100 scale aligns 1 mL with 100 units.",
    caption: "Symbolic unit arithmetic from stated inputs. The scale shows volume equivalence.",
  },
  "blend-draws": {
    height: 324,
    alt: "The smallest valid standalone count Sᵢ, rounded down, sets the shared draw count N. The draw volume is W / N. A component has positive over fraction when its delivered amount exceeds Dᵢ.",
    caption: "Apply the shared-volume and over-fraction formulas when N is positive. Solution screening is separate.",
  },
  "blend-screen": {
    height: 260,
    alt: "Parallel paths show draw arithmetic producing a shared draw and over fraction, and beta blend screening producing rule-based flags from dissolved components and catalog inputs.",
    caption: "The screen uses heuristics for solution pairs. Its flags do not change the draw count.",
  },
  pharmacokinetics: {
    height: 400,
    alt: "The normalized residual falls as the steady-state approach rises. They reach 3% and 97% at 5.06 half-lives. The midpoint sets the half-life for a reported range, and interval τ enters the accumulation ratio.",
    caption: "The 97% steady-state and 3% residual markers are model conventions. The curves use elapsed half-lives.",
  },
  "evidence-architecture": {
    height: 427,
    alt: "A claim records its source and retrieval time. A commercial estimate kind uses 30 days instead of its tier default. The archived 0.1.0 release and corrected 0.1.1 release remain pinned.",
    caption: "Tier orders provenance. Estimate kind can override its freshness window. Erratum E-001 records the rule clarified in 0.1.1.",
  },
  "dataset-architecture": {
    height: 249,
    alt: "A dated snapshot contains JSON, CSV, and Parquet. The manifest records field definitions and SHA-256 checksums used to verify the files. Citations identify the dated snapshot.",
    caption: "Use the manifest to verify the download and cite the exact snapshot used.",
  },
} as const;

export function PublicationDiagram({ name }: { name: keyof typeof diagrams }) {
  const { height, alt, caption } = diagrams[name];
  const source = `/assets/diagrams/${name}.svg`;
  return (
    <figure className="publication-diagram">
      <img src={source} width={360} height={height} alt={alt} loading="lazy" decoding="async" />
      <figcaption>
        {caption}{" · "}
        <a href={source} download>Download SVG</a>{" · "}
        <a href="/assets/LICENSE.md">CC BY 4.0</a>
      </figcaption>
    </figure>
  );
}
