import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/PublicationArchive.module.css";
import { COM, REPO } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What AmericanPeptide.org collects when you visit, which services process it, and what stays in your browser.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <article className={`reader ${styles.archive}`}>
      <div className="prose">
        <p className="kicker">Privacy</p>
        <h1>What this site collects</h1>
        <p className="lede">
          AmericanPeptide.org has no accounts, contact forms, advertising, or payments. It counts page views and some downloads.
        </p>
        <p className="meta">Effective [PLACEHOLDER: effective date]</p>

        <h2 id="analytics">Analytics</h2>
        <p>
          The site uses <a href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics</a>. For each
          page view, Vercel may record the time, page address, referring page, approximate location (country, region and
          city), operating system, browser, and device type. Vercel says it tells visits apart with a hash of the
          request, discards that after 24 hours, and does not use third-party cookies.
        </p>
        <p>
          Selecting a download from the 2026 research report or the trial cohort also records the file name.
        </p>

        <h2 id="hosting">Hosting</h2>
        <p>
          Vercel hosts the site and Cloudflare delivers it. Both process your IP address and browser request to send you
          a page and protect the service. Their logs are kept for [PLACEHOLDER: log retention set in the Vercel and
          Cloudflare accounts].
        </p>

        <h2 id="browser">What stays in your browser</h2>
        <p>
          The site's own code sets no cookies and saves nothing in browser storage. Records you paste into the{" "}
          <Link href="/standards/evidence-tier/validate">validator</Link>, files you check against a snapshot, and
          searches are processed on your device and are not sent to us.
        </p>

        <h2 id="other-sites">Other sites</h2>
        <p>
          Corrections and feedback go through <a href={REPO}>GitHub</a>, where issues are public and GitHub's privacy
          terms apply. <a href={COM}>AmericanPeptide.com</a> collects more than this site does and has its own{" "}
          <a href={`${COM}/privacy`}>privacy policy</a>.
        </p>

        <h2 id="requests">Questions and requests</h2>
        <p>
          The party responsible for this site is [PLACEHOLDER: legal name of the publisher]. To ask what is held about
          you or request its deletion, write to [PLACEHOLDER: privacy contact email]. [PLACEHOLDER: any rights statement
          required where the publisher operates.]
        </p>
        <p>Changes to this page are recorded in the <a href={`${REPO}/commits/main/app/privacy/page.tsx`}>public revision history</a>.</p>
      </div>
    </article>
  );
}
