"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { citationFile } from "@/lib/citation-links";
import styles from "./ResearchTools.module.css";

export function CitationCard({ text, children }: { text: string; children: ReactNode }) {
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 3500);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("Copied");
    } catch {
      // Leave exactly the citation selected if the browser denies clipboard access.
      if (paragraph.current) window.getSelection()?.selectAllChildren(paragraph.current);
      setFeedback("Use your device’s Copy command.");
    }
  }

  return <div className={styles.citation}>
    <p ref={paragraph}>{text}</p>
    <div className={styles.actions}>
      <button type="button" onClick={copy} className={styles.secondary}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="8" y="8" width="12" height="13" rx="2" />
          <path d="M15 5V3H4v12h1" />
        </svg>
        Copy citation
      </button>
      {children}
      <span role="status">{feedback}</span>
    </div>
  </div>;
}

type RecordEntry = { key: string; text: string; path: string; dataset: string; href: string };

export function CitationList({ records }: { records: RecordEntry[] }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const search = query.toLowerCase().trim();
  const matches = records.filter(record => (record.text + " " + record.path).toLowerCase().includes(search));

  return <div className={styles.directory}>
    <div className={styles.actions}>
      <label className={styles.search}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" />
        </svg>
        <input id="page-citations" ref={input} type="search" aria-label="Search page citations" placeholder="Search by title, version or date"
          value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <span role="status">{matches.length} of {records.length} citations</span>
      {query && <button className={styles.secondary} type="button" onClick={() => { setQuery(""); input.current?.focus(); }}>Clear search</button>}
    </div>
    {!matches.length && <p className={styles.empty}>No citations found. Try a different title or version.</p>}
    <ul className={styles.results}>
      {matches.map(({ key, text, href, dataset }) => <li key={key} id={key}>
        <CitationCard text={text}>
          <a href={href}>{dataset ? "Open snapshot" : "Open page"}</a>
          <a href={citationFile(key, "bib")} download>BibTeX</a>
          <a href={citationFile(key, "ris")} download>RIS</a>
          <a href={citationFile(key, "json")}>DataCite metadata</a>
        </CitationCard>
      </li>)}
    </ul>
  </div>;
}
