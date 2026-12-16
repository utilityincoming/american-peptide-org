import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/Arrow";
import styles from "@/components/PublicationArchive.module.css";
import { compoundHistoryPath, compoundReleases, readCompoundSnapshot } from "@/lib/compound-history";

export const metadata: Metadata = {
  title: "Compound identity release history",
  description: "Dated compound identity snapshots and citable changes between releases.",
  alternates: { canonical: compoundHistoryPath },
};

export default function CompoundHistory() {
  return (
    <article className={styles.archive}>
      <div className="library-intro">
        <div>
          <p className="kicker">Dataset history</p>
          <h1 className="page-title">Compound identity release history</h1>
          <p className="lede">Browse dated releases and cite individual changes when a comparison is available.</p>
        </div>
        <img src="/assets/snapshots.svg" width="480" height="260" alt="" loading="eager" fetchPriority="high" />
      </div>
      <ul className={styles.history}>
        {[...compoundReleases].reverse().map(({ date, previous }) => {
          const { rows, url, manifest } = readCompoundSnapshot(date);
          return (
            <li key={date}>
              <div>
                <Link href={`${compoundHistoryPath}/${date}`}><time dateTime={date}>{date}</time> <Arrow /></Link>
                <span>{previous ? `Changes since ${previous}` : "Baseline snapshot"}</span>
              </div>
              <span>{rows.length} records</span>
              <div className={styles.resources}>
                <a href={url} download aria-label={`Download JSON for ${date}`}>Download JSON</a>
                <a href={manifest} aria-label={`Manifest for ${date}`}>Manifest</a>
                <a href={`/changelog#dataset-${date}`} aria-label={`Release notes for ${date}`}>Release notes</a>
              </div>
            </li>
          );
        })}
      </ul>
      <p><Link className="action" href="/data#compounds">Compound identity table and downloads</Link></p>
    </article>
  );
}
