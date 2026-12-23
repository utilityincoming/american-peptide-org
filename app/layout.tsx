import { PrimaryNav } from "@/components/PrimaryNav";
import { PublicationSearch } from "@/components/PublicationSearch";
import PageCitation, { PrintSource } from "@/components/PageCitation";
import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { HOME_DESCRIPTION, HOME_TITLE, NAV, SITE, SITE_NAME } from "@/lib/site";
import { ResearchDownloads } from "@/components/ResearchDownloads";
import { Analytics } from "@vercel/analytics/next";

const sans = Source_Sans_3({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: HOME_TITLE, template: "%s · American Peptide" },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/assets/icon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/assets/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/assets/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: { type: "website", url: "./", siteName: SITE_NAME },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <div className="shell">
          <header className="top">
            <Link href="/" className="brand">
              <img src="/favicon.svg" width="32" height="32" alt="" />
              <strong>American Peptide</strong>
              <span>standards &amp; methods</span>
            </Link>
            <div className="header-actions">
              <PrimaryNav />
              <PublicationSearch />
            </div>
          </header>
          <main id="main" tabIndex={-1}>
            <div className="wrap">
              <PrintSource />
              {children}
            </div>
          </main>
          <footer className="footer">
            <div className="wrap">
              <div className="footer-groups">
                <div className="footer-identity">
                  <Link prefetch={false} href="/" className="footer-wordmark">
                    <img src="/favicon.svg" width="32" height="32" alt="" loading="lazy" />
                    {SITE_NAME}
                  </Link>
                  <p>Open standards, methods, and research data.</p>
                </div>
                <nav aria-label="Publications">
                  <h2>Publications</h2>
                  <ul>
                    {NAV.filter(({ href }) => href !== "/about").map(({ href, label }) => (
                      <li key={href}><Link prefetch={false} href={href}>{label}</Link></li>
                    ))}
                    <li><Link prefetch={false} href="/reports/peptide-research-2026">2026 research report</Link></li>
                    <li><Link prefetch={false} href="/cite">Citation guide</Link></li>
                  </ul>
                </nav>
                <nav aria-label="Project">
                  <h2>Project</h2>
                  <ul>
                    <li><Link prefetch={false} href="/about">About</Link></li>
                    <li><Link prefetch={false} href="/changelog">Changelog</Link></li>
                    <li><Link prefetch={false} href="/data/compound-history">Compound history</Link></li>
                    <li><Link prefetch={false} href="/errata">Errata</Link></li>
                    <li><Link prefetch={false} href="/privacy">Privacy</Link></li>
                  </ul>
                </nav>
              </div>
              <div className="footer-meta">
                <p>© {new Date().getUTCFullYear()} AmericanPeptide.org</p>
                <PageCitation />
              </div>
            </div>
          </footer>
        </div>
        <Analytics />
        <ResearchDownloads />
      </body>
    </html>
  );
}
