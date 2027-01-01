import { citationReference, datasetTitles, paths, type SchemaSelection } from "./citation-links";
import { CURRENT_SCHEMA, DATASET_SNAPSHOT, datasetSnapshots, releases, releasePath } from "./releases";
import { cohortDir, cohortPath, priorCohortDate, priorCohortDir, priorCohortPath, priorReportPath, reportPath } from "./trial-cohort";
import { REPO, SITE } from "./site";

export { citationFile, paths } from "./citation-links";

const revision = process.env.NEXT_PUBLIC_SOURCE_REVISION;
const author = "American Peptide Project";
export const citationLicense = "https://creativecommons.org/licenses/by/4.0/";

export function citation(path: string, selected?: SchemaSelection, snapshot = DATASET_SNAPSHOT) {
  const reference = citationReference(path, selected, snapshot);
  if (!reference) return null;
  const { version, versions, title, dataset } = reference;
  if (path === cohortPath || path === priorCohortPath || path === reportPath || path === priorReportPath) {
    const url = path === cohortPath ? `${SITE}${cohortDir}/cohort.json`
      : path === priorCohortPath ? `${SITE}${priorCohortDir}/cohort.json` : SITE + path;
    const text = `${author}. ${title}. Snapshot ${reference.snapshot}. ${url}`;
    return { ...reference, url, text, path, renderedUrl: SITE + path, versionNote: "", source: undefined, from: undefined };
  }
  const pinnedPath = path.endsWith("/v0.1") ? releasePath(version) : path;
  const query = new URLSearchParams();
  if (selected?.from) query.set("from", selected.from);
  if (selected) query.set(selected.from ? "to" : "version", selected.to);
  const frozenSpec = /^\/standards\/evidence-tier\/\d+\.\d+\.\d+$/.test(pinnedPath);
  const renderedUrl = dataset
    ? `${SITE}/data/${snapshot}/${dataset}.json`
    : `${SITE}${pinnedPath}${query.size ? `?${query}` : ""}`;
  const source = revision && `${REPO}/blob/${revision}/app${path === "/" ? "" : path.split("#")[0]}/page.tsx`;
  const url = frozenSpec || dataset ? renderedUrl : source || renderedUrl;
  const versionNote = revision && !frozenSpec && !dataset ? `; source revision ${revision}` : "";
  const text = `${author}. ${title}. Evidence Tier Schema ${versions}; dataset snapshot ${snapshot}${versionNote}. ${url}`;
  return { ...reference, from: selected?.from, url, text, path, source, renderedUrl, versionNote };
}

const compare = "/standards/evidence-tier/compare";
const validate = "/standards/evidence-tier/validate";
export const citations = paths.flatMap((path) =>
  citation(path, path === validate ? { to: CURRENT_SCHEMA } : undefined) ?? []);

export const datasetCitations = [...datasetSnapshots].reverse().flatMap(({ date }) =>
  Object.keys(datasetTitles).map(id => citation(`/data#${id}`, undefined, date)!));

export const citationDownloads = [
  ...citations,
  ...datasetCitations,
  ...releases.flatMap(({ version }) => [
    ...releases.map(({ version: from }) => citation(compare, { from, to: version })!),
    ...(version === CURRENT_SCHEMA ? [] : [citation(validate, { to: version })!]),
  ]),
];

export function bibtex(record: NonNullable<ReturnType<typeof citation>>) {
  return `@${record.dataset ? "dataset" : "misc"}{${record.key},
  author = {{${author}}},
  title = {{${record.title}}},
  publisher = {${author}},
  year = {${record.snapshot.slice(0, 4)}},
  version = {${record.dataset ? record.snapshot : record.versions}},
  note = {Dataset snapshot ${record.snapshot}${record.versionNote}},
  url = {${record.url}}
}
`;
}

export function dataCite(record: NonNullable<ReturnType<typeof citation>>) {
  return {
    creators: [{ name: author, nameType: "Organizational" }],
    titles: [{ title: record.title }],
    publisher: author,
    publicationYear: Number(record.snapshot.slice(0, 4)),
    types: { resourceTypeGeneral: record.dataset ? "Dataset" : "Text" },
    version: record.dataset ? record.snapshot : record.versions,
    url: record.url,
    alternateIdentifiers: [
      ...new Set([record.url, record.renderedUrl]),
    ].map((url) => ({ alternateIdentifier: url, alternateIdentifierType: "URL" })),
    relatedIdentifiers: [
      ...(record.source && record.source !== record.url ? [{ relatedIdentifier: record.source, relatedIdentifierType: "URL", relationType: "IsDerivedFrom" }] : []),
      ...(record.path === cohortPath || record.path === priorCohortPath || record.path === reportPath || record.path === priorReportPath ? [
        { relatedIdentifier: `${SITE}${(record.snapshot === priorCohortDate ? priorCohortDir : cohortDir)}/${record.path === cohortPath || record.path === priorCohortPath ? "source" : "cohort"}.json`, relatedIdentifierType: "URL", relationType: "IsDerivedFrom" },
        { relatedIdentifier: `${SITE}${(record.snapshot === priorCohortDate ? priorCohortDir : cohortDir)}/manifest.json`, relatedIdentifierType: "URL", relationType: "References" },
      ] : [
        ...[...new Set([record.from, record.version])].flatMap((version) => version ? [
          { relatedIdentifier: `${SITE}${releasePath(version)}`, relatedIdentifierType: "URL", relationType: "References" },
        ] : []),
        { relatedIdentifier: `${SITE}/data/${record.snapshot}/manifest.json`, relatedIdentifierType: "URL", relationType: "References" },
      ]),
    ],
    rightsList: [{ rights: "Creative Commons Attribution 4.0 International", rightsUri: citationLicense, rightsIdentifier: "CC-BY-4.0" }],
  };
}

export function ris(record: NonNullable<ReturnType<typeof citation>>) {
  return [
    `TY  - ${record.dataset ? "DATA" : "ELEC"}`,
    `ID  - ${record.key}`,
    `TI  - ${record.title}`,
    `AU  - ${author},`,
    `PB  - ${author}`,
    `PY  - ${record.snapshot.slice(0, 4)}`,
    `ET  - ${record.dataset ? record.snapshot : record.versions}`,
    `UR  - ${record.url}`,
    `N1  - ${record.text}`,
    "ER  - ", "", "",
  ].join("\r\n");
}
