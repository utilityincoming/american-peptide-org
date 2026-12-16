import { bibtex, citationDownloads, dataCite, ris } from "@/lib/citations";
import { datasetSnapshots } from "@/lib/releases";
import { catalog, coverageFigure, releaseFeed } from "@/lib/distribution";

export const dynamic = "force-static";
export const dynamicParams = false;

const formats = ["bib", "ris", "json"];
const library = ["library.bib", "library.ris", "catalog.json", "releases.xml"];

export function generateStaticParams() {
  return [
    ...library,
    ...datasetSnapshots.map(({ date }) => `coverage-${date}.svg`),
    ...citationDownloads.flatMap(({ key }) => formats.map(ext => `${key}.${ext}`)),
  ].map(file => ({ file }));
}

export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  const { file } = await context.params;
  const snapshot = datasetSnapshots.find(({ date }) => file === `coverage-${date}.svg`);
  if (snapshot) {
    return new Response(coverageFigure(snapshot.date), { headers: { "content-type": "image/svg+xml" } });
  }
  if (file === "catalog.json") return Response.json(catalog());
  if (file === "releases.xml") {
    return new Response(releaseFeed(), { headers: { "content-type": "application/atom+xml; charset=utf-8" } });
  }

  const records = library.includes(file) ? citationDownloads :
    citationDownloads.filter(({ key }) => formats.some(ext => file === `${key}.${ext}`));
  if (!records.length) return new Response(null, { status: 404 });
  if (file.endsWith(".json")) return Response.json(dataCite(records[0]));
  const isRis = file.endsWith(".ris");
  return new Response(records.map(isRis ? ris : bibtex).join(""), {
    headers: { "content-type": isRis ? "application/x-research-info-systems; charset=utf-8" : "application/x-bibtex; charset=utf-8" },
  });
}
