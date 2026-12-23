import type { methods } from "@/lib/calculator-methods";
import { publicationTitles } from "@/lib/citation-links";
import { publisher, SITE, website } from "@/lib/site";

export function MethodSchema({ id }: { id: (typeof methods)[number]["id"] }) {
  return <TechnicalArticle path={`/methods/${id}`} image={`method-${id}@2x.png`} />;
}

export function TechnicalArticle({ path, image }: { path: keyof typeof publicationTitles; image: string }) {
  const url = SITE + path;
  const article = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${url}#article`,
    url,
    headline: publicationTitles[path],
    image: `${SITE}/assets/${image}`,
    inLanguage: "en",
    isAccessibleForFree: true,
    author: publisher,
    publisher: { "@id": publisher["@id"] },
    isPartOf: website,
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article) }} />;
}
