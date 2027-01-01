"use client";

import { useEffect, useRef, useState } from "react";
import { citationReference } from "@/lib/citation-links";
import { DATASET_SNAPSHOT } from "@/lib/releases";
import { cohortDate, cohortPath, priorCohortPath } from "@/lib/trial-cohort";
import { SITE } from "@/lib/site";
import { Arrow } from "./Arrow";
import styles from "./DatasetBrowser.module.css";

export type Dataset = {
  id: string;
  title: string;
  snapshot: string;
  rowCount: number;
  rowKey: string;
  url: string;
  sha256: string;
};
type Row = Record<string, string | number | boolean | string[] | null>;
type Preview = { note: string; rows: Row[] };
const pageSize = 5;
const prefix = (file: Dataset) => `#record-${file.snapshot}-${file.id}-`;
const title = (row: Row) => String(row.name ?? row.label ?? row.title);
const names: Record<string, string> = {
  compounds: "Compounds", "pk-half-lives": "Half-life inputs", "trials-index": "Trials",
};

// A trial can appear under more than one query. Keep its original position
// within the immutable file, even when filtering or changing pages.
async function loadPreview(file: Dataset, signal: AbortSignal): Promise<Preview> {
  const response = await fetch(file.url, { signal });
  if (!response.ok) throw new Error("Snapshot unavailable");
  const bytes = await response.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  if (hash !== file.sha256) throw new Error("Snapshot checksum mismatch");
  const data = JSON.parse(new TextDecoder().decode(bytes));
  if (file.id === "trial-cohort") {
    if (!Array.isArray(data) || data.length !== file.rowCount) throw new Error("Unexpected cohort");
    return { rows: data, note: "Search by NCT ID, title, compound, condition or first posting date." };
  }
  const rows = data[file.rowKey];
  if (data.version !== file.snapshot || !Array.isArray(rows) || rows.length !== file.rowCount) {
    throw new Error("Unexpected snapshot");
  }
  return { rows, note: data.scope_note ?? data.note ?? data.fields_note };
}

function RecordDetail({ row, number, file, note }: { row: Row; number: number; file: Dataset; note: string }) {
  const [copied, setCopied] = useState<"copied" | "manual" | null>(null);
  const cohort = file.id === "trial-cohort";
  const cohortHref = file.snapshot === cohortDate ? cohortPath : priorCohortPath;
  const link = SITE + (cohort ? cohortHref : "/data") + prefix(file) + number;
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (copied === "manual") field.current?.select();
    if (copied !== "copied") return;
    const timer = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied("copied");
    } catch {
      setCopied("manual");
    }
  }
  return <>
    <div className={styles.line}>
      <span className={styles.stamp}>Row {number} of {file.rowCount}</span>
      <span>{!cohort && file.snapshot !== DATASET_SNAPSHOT && <strong className={styles.archived}>Earlier snapshot · </strong>}
        <time dateTime={file.snapshot}>{file.snapshot}</time>
      </span>
    </div>
    <h3>{title(row)}</h3>
    {file.id === "pk-half-lives" && <p className={styles.scope}>{note}</p>}
    <div className={styles.actions}>
      <button type="button" onClick={copy}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m9 15 6-6M8.5 10.5l-3 3a4 4 0 0 0 5.7 5.7l3-3M15.5 13.5l3-3a4 4 0 0 0-5.7-5.7l-3 3" />
        </svg>
        Copy record link
      </button>
      <a href={`/cite#${citationReference(cohort ? cohortHref : `/data#${file.id}`, undefined, file.snapshot)!.key}`}>Cite snapshot</a>
      <a href={file.url}>Snapshot JSON</a>
      {file.id === "pk-half-lives" && <a href="/errata#e-002">Erratum E-002</a>}
      {file.id === "compounds" && file.snapshot < "2026-12-23" && <a href="/errata#e-003">Erratum E-003</a>}
      {file.id === "compounds" && file.snapshot < "2026-12-24" && <a href="/errata#e-005">Erratum E-005</a>}
      {row.pubchem_cid && <a href={`https://pubchem.ncbi.nlm.nih.gov/compound/${row.pubchem_cid}`}>PubChem</a>}
      {row.nct_id && <a href={`https://clinicaltrials.gov/study/${row.nct_id}`}>ClinicalTrials.gov</a>}
    </div>
    <div role="status">{copied === "copied" && "Link copied"}</div>
    {copied === "manual" && <label className={styles.manual}>Use your device’s Copy command.
      <input ref={field} readOnly value={link} onFocus={event => event.target.select()} />
    </label>}
    <dl>
      {Object.entries(row).filter(([key]) => !["name", "label", "title"].includes(key)).map(([key, value]) =>
        <div key={key}>
          <dt><code>{key}</code></dt>
          <dd>{Array.isArray(value) && value.length ? value.join(", ") :
            value === null || Array.isArray(value) ? <code>{JSON.stringify(value)}</code> : String(value)}</dd>
        </div>
      )}
    </dl>
  </>;
}

function Records({ file, selected, onReset }: { file: Dataset; selected: number; onReset: () => void }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const search = useRef<HTMLInputElement>(null);
  const detail = useRef<HTMLElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loadPreview(file, signal).then(data => {
      if (!signal.aborted) setPreview(data);
    }).catch(() => { if (!signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [file, attempt]);

  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = preview?.rows.flatMap((row, index) => {
    const text = [title(row), row.aliases, row.slug, row.cas, row.pubchem_cid, row.uniprot_id,
      row.nct_id, row.query, row.sponsor, row.compounds, row.conditions, row.mesh_conditions, row.first_posted].join(" ").toLowerCase();
    return terms.every(term => text.includes(term)) ? [index + 1] : [];
  }) ?? [];
  const index = matches.indexOf(selected);
  const offset = (index < 0 ? page : Math.floor(index / pageSize)) * pageSize;
  const visible = matches.slice(offset, offset + pageSize);
  const current = index < 0 ? visible[0] : selected;

  useEffect(() => {
    if (selected && preview && index === -1) setQuery("");
  }, [selected, preview, index]);

  useEffect(() => {
    if (!selected || !preview || !detail.current || index < 0) return;
    const pane = detail.current;
    pane.focus({ preventScroll: true });
    // On small screens the record follows the list. On desktop keep the two
    // panes in view together, including the selected snapshot and dataset.
    const stacked = pane.offsetTop !== (pane.previousElementSibling as HTMLElement).offsetTop;
    const target = stacked ? pane : pane.closest("#records");
    target?.scrollIntoView({ block: "start" });
  }, [selected, preview, index]);

  function filter(value: string) {
    onReset();
    setQuery(value);
    setPage(0);
  }

  if (failed) return <div className={styles.message}>
    <p role="alert">This snapshot could not be loaded or verified.</p>
    <button type="button" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>Retry</button>
  </div>;
  if (!preview) return <p className={styles.message} role="status">Loading {file.title}…</p>;
  return <>
    {file.id !== "pk-half-lives" && <p className={styles.note}>{preview.note}</p>}
    <div className={styles.columns}>
      <div className={styles.results}>
        <label className={styles.search}>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" /></svg>
          <input type="search" ref={search} aria-label="Search records" autoComplete="off" spellCheck={false}
            placeholder={file.id === "trial-cohort" ? "Search studies" : file.id === "trials-index" ? "Study, NCT ID or sponsor" : file.id === "compounds" ? "Name, alias or registry ID" : "Name or slug"}
            value={query} onChange={event => filter(event.target.value)} />
        </label>
        <div className={styles.line}>
          <span role="status">{matches.length ? `${offset + 1}–${offset + visible.length} of ${matches.length}` : "No matching records"}</span>
          <div className={styles.pages}>
            <button type="button" aria-label="Previous records" disabled={!offset}
              onClick={() => { onReset(); setPage(offset / pageSize - 1); }}><Arrow /></button>
            <button type="button" aria-label="Next records" disabled={offset + pageSize >= matches.length}
              onClick={() => { onReset(); setPage(offset / pageSize + 1); }}><Arrow /></button>
          </div>
        </div>
        <ul>
          {visible.map(number => {
            const row = preview.rows[number - 1];
            return <li key={number}>
              <a href={prefix(file) + number} aria-current={current === number ? "true" : undefined}>
                <span><strong>{title(row)}</strong>
                  <small>{row.nct_id ? `${row.nct_id} · ${row.query ?? (Array.isArray(row.compounds) ? row.compounds.join(", ") : "")}` : row.cas ? `CAS ${row.cas}` : row.slug}</small>
                </span>
                <Arrow />
              </a>
            </li>;
          })}
        </ul>
        {!matches.length && <button type="button" onClick={() => { filter(""); search.current?.focus(); }}>Clear search</button>}
      </div>
      <section className={styles.detail} ref={detail} tabIndex={-1} aria-label="Record details"
        id={selected ? prefix(file).slice(1) + selected : undefined}>
        {current ? <RecordDetail key={current} number={current} row={preview.rows[current - 1]} file={file} note={preview.note} />
          : <p>Try another name or identifier.</p>}
        <button className={styles.back} type="button" onClick={() => {
          search.current?.focus({ preventScroll: true });
          search.current?.scrollIntoView({ block: "center" });
        }}>Back to results</button>
      </section>
    </div>
  </>;
}

export function DatasetBrowser({ files }: { files: Dataset[] }) {
  const [file, setFile] = useState(files[0]);
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const dates = [...new Set(files.map(item => item.snapshot))];

  useEffect(() => {
    function navigate() {
      const hash = location.hash;
      if (hash !== "#records" && !hash.startsWith("#record-")) {
        setOpen(false);
        return;
      }
      const target = files.find(item => hash.startsWith(prefix(item)));
      const suffix = target ? hash.slice(prefix(target).length) : "";
      const number = /^[1-9]\d*$/.test(suffix) ? Number(suffix) : 0;
      const valid = target && Number.isInteger(number) && number > 0 && number <= target.rowCount;
      setInvalid(hash !== "#records" && !valid);
      setSelected(valid ? number : 0);
      if (valid) setFile(target);
      setOpen(true);
      if (!valid) requestAnimationFrame(() => {
        panel.current?.focus({ preventScroll: true });
        panel.current?.scrollIntoView({ block: "start" });
      });
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, [files]);

  function reset() {
    if (location.hash !== "#records") history.replaceState(history.state, "", "#records");
    setSelected(0);
    setInvalid(false);
  }

  const datasets = files.filter(item => item.snapshot === file.snapshot);
  return <section id="records" ref={panel} tabIndex={-1} hidden={!open} className={styles.browser} aria-labelledby="browser-title">
    {open && <>
      <div className={styles.heading}>
        <h2 id="browser-title">Browse records</h2>
        {dates.length === 1 ? <time dateTime={file.snapshot}>{file.snapshot}</time> : <label>Snapshot
          <select value={file.snapshot} onChange={event => {
            const dated = files.filter(item => item.snapshot === event.target.value);
            reset();
            setFile(dated.find(item => item.id === file.id) ?? dated[0]);
          }}>{dates.map(date => <option key={date}>{date}</option>)}</select>
        </label>}
        <a href="#data-title" aria-label="Close record browser" title="Close record browser">
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6" /></svg>
        </a>
      </div>
      {datasets.length > 1 && <div className={styles.datasets} role="group" aria-label="Choose dataset">
        {datasets.map(item => <button key={item.id} type="button" aria-pressed={item.url === file.url}
          onClick={() => { reset(); setFile(item); }}>
          {names[item.id] ?? item.title} <span>{item.rowCount}</span>
        </button>)}
      </div>}
      {invalid ? <div className={styles.message}>
        <p role="alert">This link does not match a published record.</p>
        <button type="button" onClick={reset}>Browse all records</button>
      </div> : <Records key={file.url} file={file} selected={selected} onReset={reset} />}
    </>}
  </section>;
}
