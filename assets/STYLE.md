# Illustration style

American Peptide Project · CC BY 4.0

Use flat technical diagrams with solid fills, generous margins, and a consistent
stroke weight. The first root block of `app/globals.css` defines the palette
used by `npm run assets`. Use navy for outlines, teal for selected features
and crimson for corrections. Keep dark-mode colors in the same stylesheet.
The generator embeds the matching dark colors in the SVG illustrations.

Keep geometry clear at thumbnail scale. Use solid colors and place all
meaning-bearing labels in HTML or SVG text. The social PNGs are rendered from
the editable SVG card templates for crawlers that require raster images. Use
an exact-size PNG fallback and lossless WebP for browser images. Layouts reserve
space using the 1× intrinsic dimensions. High-density variants double both axes.

## Artwork brief

- Standards hero — four overlapping archival sheets with distinct document,
  source, tier, and citation glyphs.
- Methods overview — a four-panel composition for the social card. The index uses individual method illustrations.
- Dataset hero — a ruled table with selected cells and an outward export arrow.
- Compound history — three stacked tables identify dated snapshots. Edit
  `public/assets/snapshots.svg` directly, including its dark palette.
- Method headers — concentration vessel, converging paths into a common
  chamber, two profiles inside a screening window, and a single compartment
  beside a schematic decay curve.
- Schema flow — four named nodes with connecting arrows. Keep the same
  accessible title, description, and labels in both orientations.
- Release marker — a folio tab and precision registration marks. The release
  identifier is page text and the accent is a CSS palette token.
- Errata — a margin bracket marking a correction on an archival sheet.
- Empty state — an unfilled record with guide lines. Icon — the AP monogram
  from `public/favicon.svg`. Social cards — a large title and short subtitle
  with their companion motif.

Edit the geometry in `scripts/generate-assets.mjs` and run `npm run assets`.
The script updates the social cards, Apple touch icon, PNG icons and the
generated illustrations. The homepage ribbon, favicon SVG, ICO and technical
plates are maintained separately. The brief and
source revision are recorded in the manifest.

## Technical plates

The standalone SVGs in `public/assets/diagrams/` use a 360-unit viewBox.
Each SVG declares its own light and dark tokens so it also works as a download.
Keep its text, surface, accent, caution, and provenance colors aligned with
the publication tokens in `app/globals.css`. Use slate for axes and connectors.
Use pale teal for inputs, slate blue for computed outputs, and pale amber for
interpretive limits or override rules. The separate Evidence Tier diagram uses
teal for reference and clinical, slate for preclinical and third-party, and
amber for vendor-reported and community. Color supplements explicit labels.

Use 1.7-unit connectors and 2.5-unit plotted curves. Use system sans-serif
at 19 units for titles, 15 for labels, and at least 14 for supporting text.
Keep adjacent stages connected and independent calculations in distinct
columns. Use a dashed line for model reference markers. Every SVG includes a
title, description, and CC BY 4.0 attribution metadata.

Place the method plates immediately after the Formulas or Rules headings, the
provenance plate after the tier list, and the dataset plate after the citation
panel. Keep the surrounding formulas, scope notes, and machine-readable
references in HTML. `components/PublicationDiagram.tsx` owns the page alt
text, captions, and download links.
