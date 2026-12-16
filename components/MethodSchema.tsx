import { methods } from "@/lib/calculator-methods";
import { publisher, SITE, website } from "@/lib/site";

export function MethodSchema({ id }: { id: (typeof methods)[number]["id"] }) {
  const method = methods.find((item) => item.id === id)!;
  const url = `${SITE}/methods/${id}`;
  const article = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${url}#article`,
    url,
    headline: method.title,
    image: `${SITE}/assets/method-${id}@2x.png`,
    inLanguage: "en",
    isAccessibleForFree: true,
    author: publisher,
    publisher: { "@id": publisher["@id"] },
    isPartOf: website,
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article) }} />;
}
