import type { Metadata } from "next";
import Link from "next/link";

// Next adds noindex to the static 404. Clear the inherited homepage metadata.
export const metadata: Metadata = {
  title: "Page not found",
  description: null,
  alternates: null,
  openGraph: null,
  twitter: null,
};

export default function NotFound() {
  return (
    <section className="prose">
      <p className="kicker">Error 404</p>
      <h1>Page not found</h1>
      <p>Check the address or use one of these links to find a publication.</p>
      <ul>
        <li><Link href="/">American Peptide home</Link></li>
        <li><Link href="/standards/evidence-tier">Evidence Tier Schema and releases</Link></li>
        <li><Link href="/methods">Calculator methods</Link></li>
        <li><Link href="/data">Dataset exports</Link></li>
      </ul>
    </section>
  );
}
