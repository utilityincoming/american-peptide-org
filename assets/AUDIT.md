# American Peptide visual audit · 52321d3

The text-only masthead omits the AP monogram embedded in scripts/generate-assets.mjs. PNG icons cover 16, 32, 180 (Apple) and 512 px. SVG, ICO, a web manifest and 192 px icon are missing. The site OG handler and publication metadata already provide 1200 × 630 PNGs. Source Sans 3 and Source Serif 4 load through next/font/google. No local font files or competing icon libraries were found.

Archival cream/navy and publication neutrals have separate token sets. The card paragraph rule overrides kicker styling. Links lack a primary action hierarchy and fixed radii compete with the shared radius. Preserve archival URLs, attributed diagrams and release identifiers. The methods index uses individual plates instead of its generated hero.

## Images before changes

83 graphics, including 12 unused legacy images and 4 unused methods hero variants. No byte-identical duplicates or files over 250 KB. All SVGs include a viewBox. The 1× and 2× PNG and WebP families are intentional. The generator records archival artwork in assets/manifest.json and public/assets/manifest.json.

Paths are relative to public. Source SVGs are editable social templates. Density and format variants share component references. Small icons are intentional. No other raster needs upscaling at its intended size.

|File|Pixels or SVG units|Bytes|Consumer or finding|
|---|---|---:|---|
| assets/diagrams/blend-draws.svg | 360×324 | 3307 | components/PublicationDiagram.tsx |
| assets/diagrams/blend-screen.svg | 360×260 | 3563 | components/PublicationDiagram.tsx |
| assets/diagrams/dataset-architecture.svg | 360×249 | 2896 | components/PublicationDiagram.tsx |
| assets/diagrams/evidence-architecture.svg | 360×427 | 3524 | components/PublicationDiagram.tsx |
| assets/diagrams/pharmacokinetics.svg | 360×400 | 5614 | components/PublicationDiagram.tsx |
| assets/diagrams/reconstitution.svg | 360×343 | 4024 | components/PublicationDiagram.tsx |
| assets/empty-record.png | 200×148 | 1460 | components/SchemaValidator.tsx |
| assets/empty-record.webp | 200×148 | 196 | components/SchemaValidator.tsx |
| assets/empty-record@2x.png | 400×296 | 4148 | components/SchemaValidator.tsx |
| assets/empty-record@2x.webp | 400×296 | 224 | components/SchemaValidator.tsx |
| assets/erratum-marker.png | 220×148 | 1709 | app/errata |
| assets/erratum-marker.webp | 220×148 | 426 | app/errata |
| assets/erratum-marker@2x.png | 440×296 | 4943 | app/errata |
| assets/erratum-marker@2x.webp | 440×296 | 548 | app/errata |
| assets/hero-data.png | 1200×630 | 23148 | components/AssetPicture.tsx → app/data |
| assets/hero-data.webp | 1200×630 | 1650 | components/AssetPicture.tsx → app/data |
| assets/hero-data@2x.png | 2400×1260 | 75864 | components/AssetPicture.tsx → app/data |
| assets/hero-data@2x.webp | 2400×1260 | 3488 | components/AssetPicture.tsx → app/data |
| assets/hero-evidence.png | 1200×630 | 28870 | components/AssetPicture.tsx → app/standards/evidence-tier |
| assets/hero-evidence.webp | 1200×630 | 4368 | components/AssetPicture.tsx → app/standards/evidence-tier |
| assets/hero-evidence@2x.png | 2400×1260 | 89590 | components/AssetPicture.tsx → app/standards/evidence-tier |
| assets/hero-evidence@2x.webp | 2400×1260 | 8478 | components/AssetPicture.tsx → app/standards/evidence-tier |
| assets/hero-methods.png | 1200×630 | 35187 | Unused |
| assets/hero-methods.webp | 1200×630 | 8140 | Unused |
| assets/hero-methods@2x.png | 2400×1260 | 103402 | Unused |
| assets/hero-methods@2x.webp | 2400×1260 | 15696 | Unused |
| assets/icon-16.png | 16×16 | 308 | app/layout.tsx · small sizes only |
| assets/icon-180.png | 180×180 | 3440 | app/layout.tsx |
| assets/icon-32.png | 32×32 | 542 | app/layout.tsx · small sizes only |
| assets/icon-512.png | 512×512 | 13959 | app/layout.tsx + lib/site.ts |
| assets/method-blend-screen.png | 480×220 | 9256 | app/methods + components/MethodIllustration.tsx |
| assets/method-blend-screen.webp | 480×220 | 4242 | app/methods + components/MethodIllustration.tsx |
| assets/method-blend-screen@2x.png | 960×440 | 24124 | app/methods + components/MethodIllustration.tsx + components/MethodSchema.tsx |
| assets/method-blend-screen@2x.webp | 960×440 | 7646 | app/methods + components/MethodIllustration.tsx |
| assets/method-blend.png | 480×220 | 5835 | app/methods + components/MethodIllustration.tsx |
| assets/method-blend.webp | 480×220 | 1194 | app/methods + components/MethodIllustration.tsx |
| assets/method-blend@2x.png | 960×440 | 16327 | app/methods + components/MethodIllustration.tsx + components/MethodSchema.tsx |
| assets/method-blend@2x.webp | 960×440 | 1758 | app/methods + components/MethodIllustration.tsx |
| assets/method-pharmacokinetics.png | 480×220 | 7017 | app/methods + components/MethodIllustration.tsx |
| assets/method-pharmacokinetics.webp | 480×220 | 2500 | app/methods + components/MethodIllustration.tsx |
| assets/method-pharmacokinetics@2x.png | 960×440 | 18785 | app/methods + components/MethodIllustration.tsx + components/MethodSchema.tsx |
| assets/method-pharmacokinetics@2x.webp | 960×440 | 4694 | app/methods + components/MethodIllustration.tsx |
| assets/method-reconstitution.png | 480×220 | 4884 | app/methods + components/MethodIllustration.tsx |
| assets/method-reconstitution.webp | 480×220 | 990 | app/methods + components/MethodIllustration.tsx |
| assets/method-reconstitution@2x.png | 960×440 | 13740 | app/methods + components/MethodIllustration.tsx + components/MethodSchema.tsx |
| assets/method-reconstitution@2x.webp | 960×440 | 1480 | app/methods + components/MethodIllustration.tsx |
| assets/og-data.png | 1200×630 | 43760 | lib/publication-metadata.ts + app/data |
| assets/og-data.svg | 1200×630 | 1571 | Source only · scripts/generate-assets.mjs |
| assets/og-evidence.png | 1200×630 | 49871 | lib/publication-metadata.ts + app/standards/evidence-tier |
| assets/og-evidence.svg | 1200×630 | 2509 | Source only · scripts/generate-assets.mjs |
| assets/og-methods.png | 1200×630 | 50973 | lib/publication-metadata.ts + app/methods |
| assets/og-methods.svg | 1200×630 | 3797 | Source only · scripts/generate-assets.mjs |
| assets/og-release-0.1.0.png | 1200×630 | 42207 | lib/publication-metadata.ts + app/standards/evidence-tier |
| assets/og-release-0.1.0.svg | 1200×630 | 1458 | Source only · scripts/generate-assets.mjs |
| assets/og-release-0.1.1.png | 1200×630 | 41967 | lib/publication-metadata.ts + app/standards/evidence-tier |
| assets/og-release-0.1.1.svg | 1200×630 | 1458 | Source only · scripts/generate-assets.mjs |
| assets/og-site.png | 1200×630 | 49048 | app/opengraph-image.tsx |
| assets/og-site.svg | 1200×630 | 2402 | Source only · scripts/generate-assets.mjs |
| assets/release-0.1.0.png | 250×120 | 1276 | app/changelog |
| assets/release-0.1.0.webp | 250×120 | 250 | app/changelog |
| assets/release-0.1.0@2x.png | 500×240 | 3836 | app/changelog |
| assets/release-0.1.0@2x.webp | 500×240 | 278 | app/changelog |
| assets/release-0.1.1.png | 250×120 | 1283 | app/changelog |
| assets/release-0.1.1.webp | 250×120 | 256 | app/changelog |
| assets/release-0.1.1@2x.png | 500×240 | 3839 | app/changelog |
| assets/release-0.1.1@2x.webp | 500×240 | 278 | app/changelog |
| assets/schema-flow-stacked.svg | 320×570 | 2540 | components/AssetPicture.tsx |
| assets/schema-flow-stacked@2x.png | 640×1140 | 39059 | components/AssetPicture.tsx |
| assets/schema-flow.svg | 960×210 | 2554 | components/AssetPicture.tsx |
| assets/schema-flow@2x.png | 1920×420 | 36968 | components/AssetPicture.tsx |
| badges/evidence-tier-0.1.1.svg | 346×30 | 415 | app/open-source/page.tsx |
| illustrations/method-blend-screen.webp | 356×356 | 10104 | Unused legacy art |
| illustrations/method-blend.webp | 356×356 | 9584 | Unused legacy art |
| illustrations/method-pharmacokinetics.webp | 356×356 | 4734 | Unused legacy art |
| illustrations/method-reconstitution.webp | 356×356 | 13296 | Unused legacy art |
| illustrations/og-0.1.0.png | 1200×630 | 151104 | Unused legacy art |
| illustrations/og-0.1.1.png | 1200×630 | 172386 | Unused legacy art |
| illustrations/pipeline-citation.webp | 356×356 | 7648 | Unused legacy art |
| illustrations/pipeline-claim.webp | 356×356 | 4192 | Unused legacy art |
| illustrations/pipeline-source.webp | 356×356 | 10720 | Unused legacy art |
| illustrations/pipeline-tier.webp | 356×356 | 3292 | Unused legacy art |
| illustrations/release-0.1.0.webp | 356×356 | 6392 | Unused legacy art |
| illustrations/release-0.1.1.webp | 356×356 | 9610 | Unused legacy art |

## Styles before changes

Distinct declarations include shorthand values and variable references. Print rules included.

### app/globals.css

- border-radius  ·  `0 0.6rem 0.6rem 0`, `0.25rem`, `0.8rem`, `4px`, `5px`, `999px`, `var(--radius)`
- box-shadow  ·  `0 1px 0 rgba(16, 30, 54, 0.04)`, `inset 4px 0 var(--accent)`
- colors  ·  `#000`, `#101e36`, `#11171e`, `#151b22`, `#176258`, `#1a2744`, `#1b3a5f`, `#202832`, `#202b34`, `#203c34`, `#234f79`, `#293e56`, `#333`, `#382e23`, `#3d5571`, `#402927`, `#42516a`, `#455360`, `#485666`, `#5a6270`, `#6e7885`, `#785019`, `#8a6840`, `#8c9bac`, `#8cdbcb`, `#8e2f34`, `#a9c7ed`, `#a9d1fa`, `#b7c3d1`, `#c7c3b9`, `#d4cbb8`, `#ddc39f`, `#e3f0e8`, `#e5edf5`, `#e6decc`, `#e9edf2`, `#edf0f5`, `#efebe2`, `#f1c987`, `#f4efe4`, `#f4f4f4`, `#f7e6e3`, `#f8f5ee`, `#faf0db`, `#fff`, `#fffdf8`, `rgba(16, 30, 54, 0.04)`
- column-gap  ·  `1.25rem`, `2.5rem`
- font-family  ·  `monospace`, `ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`, `var(--font-sans), "Source Sans 3", sans-serif`, `var(--font-serif), Georgia, serif`
- font-size  ·  `.82rem`, `0.72rem`, `0.74rem`, `0.75rem`, `0.78rem`, `0.82rem`, `0.85rem`, `0.86em`, `0.88rem`, `0.92rem`, `0.94rem`, `0.95rem`, `0.98rem`, `0.9rem`, `1.05rem`, `1.15rem`, `1.35rem`, `1.4rem`, `clamp(1.1rem, 1rem + 0.4vw, 1.25rem)`, `clamp(1.35rem, 1.2rem + 0.65vw, 1.7rem)`, `clamp(1.7rem, 3vw, 2.35rem)`, `clamp(2rem, 1.5rem + 2.5vw, 3.3rem)`
- gap  ·  `.25rem`, `.8rem`, `0.15rem 0.35rem`, `0.25rem 0.8rem`, `0.35rem 0.9rem`, `0.3rem 1.5rem`, `0.4rem`, `0.5rem`, `0.6rem`, `0.9rem`, `1.5rem`, `1.8rem 2rem`, `1rem`
- letter-spacing  ·  `-0.02em`, `-0.035em`, `-0.03em`, `0.04em`, `0.08em`, `0.14em`, `0.16em`
- line-height  ·  `1.08`, `1.15`, `1.24`, `1.55`, `1.6`
- margin  ·  `.4rem 0 .8rem`, `0`, `0 0 0.65rem`, `0 0 1.6rem`, `0 auto`, `0.25rem 0`, `0.2rem 0 0.4rem`, `0.35rem 0 0`, `0.3rem 0 0.8rem`, `0.55rem 0 0`, `1.3rem 0 0.3rem`, `1.4rem 0`, `1.5rem 0`, `1rem 0`, `1rem 0 1.3rem`, `1rem 0 1.5rem`, `2rem 0 0.55rem`
- margin-block  ·  `0`, `1.25rem`
- margin-bottom  ·  `1.2rem`, `1rem`
- margin-inline  ·  `auto`
- margin-inline-start  ·  `0.8rem`
- margin-top  ·  `.35rem`, `0.25rem`, `2rem`
- padding  ·  `.35rem .6rem`, `.45rem .65rem`, `.55rem`, `0`, `0.05em 0.35em`, `0.05rem 0.4rem`, `0.1rem 0.5rem`, `0.2rem 0.35rem`, `0.45rem 0.6rem`, `0.6rem 0.8rem`, `0.75rem 1.2rem`, `0.7rem 0.9rem`, `0.7rem 1rem`, `0.85rem 1rem 0.95rem`, `0.8rem 1rem`, `0.9rem 1.4rem`, `0.9rem 1rem`, `1.1rem 1.15rem 1.15rem`, `2.8rem 0 1.4rem`, `clamp(0.45rem, 2vw, 0.9rem)`, `clamp(1.5rem, 4vw, 2.5rem) 0 4rem`
- padding-block  ·  `0.55rem`
- padding-inline  ·  `5%`
- padding-left  ·  `1.2rem`
- padding-top  ·  `1rem`, `6rem`

### components/PublicationVisuals.module.css

- border-radius  ·  `var(--radius)`
- font-size  ·  `0.85rem`
- gap  ·  `0`, `0.25rem 0.5rem`, `0.35rem 1rem`, `0.55rem`, `0.5rem 1rem`, `0.75rem`, `0.7rem 1rem`
- margin  ·  `0`, `0.2rem 0 0`, `0.5rem 0 0.8rem`, `0.75rem 0 0`, `0.85rem 0`, `0.85rem 0 0`, `1.5rem 0`
- margin-block-end  ·  `0`
- margin-bottom  ·  `0.7rem`, `0.85rem`
- margin-inline-start  ·  `0.35rem`
- padding  ·  `0`, `0.3rem`, `0.55rem 0`, `0.5rem 0.25rem`, `0.65rem`, `0.7rem`, `clamp(0.8rem, 3vw, 1.5rem)`
- padding-bottom  ·  `0.4rem`
- padding-inline  ·  `0.5rem`
- padding-inline-start  ·  `1.25rem`

### app/page.tsx

- marginTop  ·  `"2.4rem", maxWidth: "46rem"`

### app/standards/evidence-tier/page.tsx

- marginTop  ·  `"1.5rem"`
