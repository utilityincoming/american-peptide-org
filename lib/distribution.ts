import manifest from "@/public/data/trial-cohort/2027-01-01/manifest.json";
import priorManifest from "@/public/data/trial-cohort/2026-12-16/manifest.json";
import { cohortDate, cohortDir, cohortPath, cohortTitle, priorCohortDate, priorCohortDir } from "./trial-cohort";
import { readManifest } from "./datasets";
import { DATASET_SNAPSHOT, datasetSnapshots } from "./releases";
import { PROJECT_NAME, publisher, SITE, website } from "./site";

const formats = {
  json: "application/json",
  csv: "text/csv",
  parquet: "application/vnd.apache.parquet",
};

const descriptions: Record<string, string> = {
  compounds: "Compound identity records with identifiers for matching across sources.",
  "pk-half-lives": "Half-life inputs for the published pharmacokinetic methods.",
  "trials-index": "Selected ClinicalTrials.gov records. Queries can overlap, so rows do not count unique studies.",
};

export function datasets(date: string) {
  return readManifest(date).map(dataset => ({
    "@type": "Dataset",
    "@id": `${SITE}${dataset.files.json.url}#dataset`,
    url: date === DATASET_SNAPSHOT ? `${SITE}/data#${dataset.id}` : `${SITE}${dataset.files.json.url}`,
    identifier: `${SITE}${dataset.files.json.url}`,
    name: dataset.title,
    description: `${descriptions[dataset.id]} This export contains ${dataset.rowCount} rows.`,
    version: date,
    datePublished: date,
    license: dataset.license,
    creator: publisher,
    isPartOf: website,
    distribution: Object.entries(dataset.files).map(([format, file]) => ({
      "@type": "DataDownload",
      encodingFormat: formats[format as keyof typeof formats],
      contentUrl: `${SITE}${file.url}`,
      sha256: file.sha256,
    })),
  }));
}

function cohortRecord(date: string, dir: string, rowCount: number, license: string, source: string, current: boolean) {
  return {
    "@type": "Dataset",
    "@id": `${SITE}${dir}/cohort.json#dataset`,
    url: current ? SITE + cohortPath : SITE + priorCohortDir,
    identifier: `${SITE}${dir}/cohort.json`,
    name: cohortTitle,
    description: `Search ${rowCount} ClinicalTrials.gov studies across five peptide names by NCT ID, compound or condition. Download the cohort in CSV, JSON or Parquet.`,
    version: date,
    datePublished: date,
    creator: publisher,
    license,
    isPartOf: website,
    isBasedOn: source,
    distribution: (Object.keys(formats) as (keyof typeof formats)[]).map(format => ({
      "@type": "DataDownload",
      encodingFormat: formats[format],
      contentUrl: `${SITE}${dir}/cohort.${format}`,
      sha256: (current ? manifest : priorManifest).sha256[`cohort.${format}`],
    })),
  };
}

export const cohortMetadata = cohortRecord(
  cohortDate, cohortDir, manifest.row_count, manifest.license, manifest.source, true,
);
export const priorCohortMetadata = cohortRecord(
  priorCohortDate, priorCohortDir, priorManifest.row_count, priorManifest.license, priorManifest.source, false,
);

export function catalog() {
  return {
    "@context": "https://schema.org",
    "@type": "DataCatalog",
    name: `${PROJECT_NAME} dataset snapshots`,
    url: `${SITE}/data`,
    dataset: [...datasetSnapshots.flatMap(({ date }) => datasets(date)), cohortMetadata, priorCohortMetadata],
  };
}

export function releaseFeed() {
  const releases = [
    ...datasetSnapshots.map(({ date }) => ({
      date, title: "Dataset snapshot", url: `/changelog#dataset-${date}`,
      manifest: `/data/${date}/manifest.json`,
      summary: `Download the dated datasets, field schemas and SHA-256 checksums for ${date}.`,
    })),
    { date: cohortDate, title: cohortTitle, url: cohortPath, manifest: `${cohortDir}/manifest.json`,
      summary: cohortMetadata.description },
    { date: priorCohortDate, title: cohortTitle, url: priorCohortDir, manifest: `${priorCohortDir}/manifest.json`,
      summary: priorCohortMetadata.description },
  ].sort((a, b) => b.date.localeCompare(a.date));
  const entries = releases.map(({ date, title, url, manifest, summary }) => `<entry>
      <id>${SITE}${manifest}</id>
      <title>${title} · ${date}</title>
      <updated>${date}T00:00:00Z</updated>
      <link href="${SITE}${url}"/>
      <link rel="enclosure" type="application/json" href="${SITE}${manifest}"/>
      <summary>${summary}</summary>
    </entry>`);
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${PROJECT_NAME} · Dataset releases</title>
  <id>${SITE}/cite/records/releases.xml</id>
  <link rel="self" href="${SITE}/cite/records/releases.xml"/>
  <link href="${SITE}/data"/>
  <author><name>${PROJECT_NAME}</name></author>
  <updated>${releases[0].date}T00:00:00Z</updated>
  ${entries.join("\n")}
</feed>`;
}

// Count exported rows only. A trial may appear under more than one query.
export function coverageFigure(date: string) {
  const tables = readManifest(date);
  const max = Math.max(1, ...tables.map(table => table.rowCount));
  const height = 264 + 76 * tables.length;
  const bars = tables.map(({ title, rowCount }, i) => `
    <g transform="translate(48 ${158 + i * 76})">
      <text>${title.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</text>
      <rect x="322" y="-19" width="446" height="22" rx="3" fill="#e1eeef"/>
      <rect x="322" y="-19" width="${446 * rowCount / max}" height="22" rx="3" fill="#006c70"/>
      <text x="864" text-anchor="end" font-weight="bold">${rowCount}</text>
    </g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}" role="img" aria-labelledby="title">
  <title id="title">Rows per dataset on ${date}</title>
  <rect width="960" height="${height}" fill="white"/>
  <g font-family="Arial, sans-serif" fill="#123249" font-size="22">
    <text x="48" y="50" fill="#006c70" font-size="18" font-weight="bold">AMERICAN PEPTIDE PROJECT</text>
    <text x="912" y="50" text-anchor="end">${date}</text>
    <text x="48" y="98" font-size="34" font-weight="bold">Rows per dataset</text>
    ${bars}
    <g font-size="18">
      <text x="48" y="${height - 76}">A study can appear under multiple queries in the ClinicalTrials.gov snapshot.</text>
      <text x="48" y="${height - 38}">${SITE}/data/${date}/manifest.json · CC BY 4.0</text>
    </g>
  </g>
</svg>`;
}
