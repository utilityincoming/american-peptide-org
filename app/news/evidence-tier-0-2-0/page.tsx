import type { Metadata } from "next";
import Link from "next/link";
import { SITE, publisher } from "@/lib/site";

const path = "/news/evidence-tier-0-2-0";
const title = "Evidence Tier Schema 0.2.0 answers the half-life questions";
const description = "The 0.2.0 minor release answers six open questions from the half-life claims. Records valid under 0.1.1 stay valid.";
const images = [{ url: "/assets/og-release-0.2.0.png", width: 1200, height: 630, type: "image/png",
  alt: "Evidence Tier Schema. Release 0.2.0." }];
export const metadata: Metadata = {
  title, description, alternates: { canonical: path },
  openGraph: { type: "article", title, description, url: path, images, publishedTime: "2027-01-01" },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function SchemaReleaseAnnouncement() {
  return <article className="prose">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "NewsArticle", headline: title,
      datePublished: "2027-01-01", author: publisher, publisher, description, image: SITE + images[0].url,
      url: SITE + path, isBasedOn: SITE + "/standards/evidence-tier/0.2.0",
    }) }} />
    <p className="kicker">Project news · <time dateTime="2027-01-01">1 January 2027</time></p>
    <h1>{title}</h1>
    <p className="lede">Version 0.2.0 is a minor release of the Evidence Tier Schema. It adds optional
      fields and source rules found while applying 0.1.1 to the half-life table. A record that was valid
      under 0.1.1 stays valid.</p>
    <p>The <Link href="/standards/evidence-tier/0.2.0">pinned specification</Link> accepts a prescribing-label
      source type, a calendar retrieval date, an optional formulation, a range without a single value, a
      starter field registry, and a collection envelope for a file of claims. Cite version 0.2.0 at{" "}
      <Link href="/standards/evidence-tier/0.2.0">/standards/evidence-tier/0.2.0</Link>.</p>
    <h2>What stayed frozen</h2>
    <p>The <Link href="/standards/evidence-tier/0.1.1">0.1.1 text</Link> and its JSON Schema are unchanged.
      The <Link href="/standards/evidence-tier/v0.1">v0.1</Link> URL remains frozen to 0.1.1. The published
      half-life claims stay at their dated 0.1.1 URLs.</p>
    <p>The six questions and the release that answered them are listed on the{" "}
      <Link href="/standards/evidence-tier/feedback">feedback page</Link>. Compare the JSON Schema terms on
      the <Link href="/standards/evidence-tier/compare?from=0.1.1&to=0.2.0">release comparison</Link>.</p>
  </article>;
}
