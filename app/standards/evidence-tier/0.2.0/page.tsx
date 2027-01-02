import { publicationMetadata } from "@/lib/publication-metadata";
import type { Metadata } from "next";
import { SpecPage } from "@/components/SpecPage";

export const metadata: Metadata = {
  title: "Evidence Tier Schema 0.2.0",
  description: "Canonical text of the American Peptide Evidence Tier Schema, version 0.2.0. Provenance tiers for factual claims.",
  ...publicationMetadata("/standards/evidence-tier/0.2.0", "og-release-0.2.0.png", "article"),
};

export default function Page() {
  return <SpecPage file="evidence-tier-0.2.0.md" version="0.2.0" />;
}
