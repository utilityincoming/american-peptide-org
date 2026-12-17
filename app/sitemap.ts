import { compoundHistoryPath, compoundReleases } from "@/lib/compound-history";
import { paths } from "@/lib/citations";
import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const publications: MetadataRoute.Sitemap = paths.map((path) => ({
    url: `${SITE}${path}`,
    changeFrequency: path.includes("0.1") ? "yearly" : "monthly",
    priority: path === "/" || path.endsWith("v0.1") ? 1 : 0.6,
  }));
  return [
    ...publications,
    { url: `${SITE}/news/2026-trial-benchmark`, lastModified: "2026-12-17" },
    { url: `${SITE}/about` },
    { url: `${SITE}${compoundHistoryPath}` },
    { url: `${SITE}/data/claims/pk-half-lives`, lastModified: "2026-12-13" },
    ...compoundReleases.map(({ date }) => ({ url: `${SITE}${compoundHistoryPath}/${date}` })),
  ];
}
