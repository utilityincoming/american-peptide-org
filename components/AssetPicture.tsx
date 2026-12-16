import assets from "@/assets/manifest.json";

type AssetPictureProps = {
  name: string;
  width: number;
  height: number;
  alt: string;
  eager?: boolean;
};

export function AssetPicture({ name, width, height, alt, eager }: AssetPictureProps) {
  const asset = `/assets/${name}`;
  return <picture>
    <source type="image/webp" srcSet={`${asset}.webp 1x, ${asset}@2x.webp 2x`} />
    <img src={`${asset}.png`} srcSet={`${asset}.png 1x, ${asset}@2x.png 2x`}
      width={width} height={height} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" />
  </picture>;
}

const heroAlt = {
  evidence: assets.files["hero-evidence.png"].alt,
  methods: assets.files["hero-methods.png"].alt,
  data: assets.files["hero-data.png"].alt,
} as const;

export function SectionHero({ name }: { name: keyof typeof heroAlt }) {
  return (
    <div className="section-art">
      <svg className="line-diagram" viewBox="0 0 320 72" role="img" aria-label={heroAlt[name]}>
        <title>{heroAlt[name]}</title>
        <path d="M8 36c18-20 36-20 54 0s36 20 54 0 36-20 54 0 36 20 54 0 36-20 54 0" fill="none" stroke="currentColor" strokeWidth="1.25" />
        <path d="M8 36c18 20 36 20 54 0s36-20 54 0 36 20 54 0 36-20 54 0" fill="none" stroke="currentColor" strokeWidth="1.25" />
      </svg>
    </div>
  );
}

export function SchemaFlow() {
  const label = "Four connected stages show the evidence pipeline in order: claim, source, tier, and citation.";
  const nodes = ["Claim", "Source", "Tier", "Citation"];
  return (
    <svg className="schema-flow line-diagram" viewBox="0 0 640 96" role="img" aria-label={label}>
      <title>{label}</title>
      {nodes.map((node, index) => {
        const x = 16 + index * 156;
        return (
          <g key={node}>
            {index < nodes.length - 1 && (
              <path d={`M${x + 120} 40h28`} fill="none" stroke="currentColor" strokeWidth="1.25" />
            )}
            <rect x={x} y="16" width="120" height="48" fill="none" stroke="currentColor" strokeWidth="1.25" />
            <text x={x + 60} y="46" textAnchor="middle" fill="currentColor" fontSize="14" fontFamily="ui-monospace, monospace">{node}</text>
          </g>
        );
      })}
    </svg>
  );
}
