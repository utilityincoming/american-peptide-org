import type { Metadata } from "next";
import assets from "@/assets/manifest.json";
import { SITE_NAME } from "./site";

type Preview = Extract<keyof typeof assets.files, `og-${string}.png`>;

export function publicationMetadata(
  canonical: string,
  preview: Preview,
  type: "article" | "website" = "website",
): Metadata {
  const { width, height, alt } = assets.files[preview];
  const images = [{ url: `/assets/${preview}`, width, height, alt, type: "image/png" }];
  return {
    alternates: { canonical },
    openGraph: { type, siteName: SITE_NAME, url: canonical, images },
    twitter: { card: "summary_large_image", images },
  };
}
