"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { filters, findPublications } from "@/lib/publications";
import { Arrow } from "./Arrow";
import styles from "./PublicationSearch.module.css";

function Magnifier() {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" />
  </svg>;
}

export function PublicationSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<typeof filters[number]>("All");
  const results = open ? findPublications(query, filter) : [];

  const showSearch = useCallback(() => {
    if (!dialog.current?.open) {
      setQuery("");
      setFilter("All");
      setOpen(true);
      dialog.current?.showModal();
    }
    input.current?.focus();
  }, []);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        showSearch();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [showSearch]);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);

  useEffect(() => { list.current?.scrollTo(0, 0); }, [query, filter]);

  return <>
    <button type="button" className={styles.trigger} aria-label="Search publications" aria-haspopup="dialog"
      aria-keyshortcuts="Control+k Meta+k" onClick={showSearch}>
      <Magnifier /><span>Search</span>
    </button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="search-title"
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onClose={event => {
        // A queued close event can arrive after the keyboard shortcut reopens the dialog.
        if (!event.currentTarget.open) setOpen(false);
      }}>
      {open && <div className={styles.panel}>
        <div className={styles.heading}>
          <h2 id="search-title">Find a publication</h2>
          <button type="button" aria-label="Close search" onClick={() => dialog.current?.close()}>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6" /></svg>
          </button>
        </div>
        <label className={styles.field}>
          <Magnifier />
          <input ref={input} type="search" aria-label="Search publications" placeholder="Title, topic, version or date"
            autoComplete="off" spellCheck={false} value={query} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return;
              const first = list.current?.querySelector("a");
              if (event.key === "ArrowDown" && first) { event.preventDefault(); first.focus(); }
              if (event.key === "Enter") first?.click();
            }} />
        </label>
        <select className={styles.category} aria-label="Publication category" value={filter}
          onChange={event => setFilter(event.target.value as typeof filter)}>
          {filters.map(label => <option key={label} value={label}>{label === "All" ? "All categories" : label}</option>)}
        </select>
        <div className={styles.filters} role="group" aria-label="Publication category">
          {filters.map(label => <button key={label} type="button" aria-pressed={filter === label}
            onClick={() => setFilter(label)}>{label}</button>)}
        </div>
        <p role="status" className={styles.count}>{results.length === 1 ? "1 result" : results.length + " results"}</p>
        <ul ref={list} className={styles.list} onKeyDown={event => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          const item = (event.target as HTMLElement).closest("li");
          const next = event.key === "ArrowDown" ? item?.nextElementSibling : item?.previousElementSibling;
          if (next) next.querySelector("a")?.focus();
          else if (event.key === "ArrowUp") input.current?.focus();
        }}>
          {results.map(({ path, title, category }) => <li key={path}>
            <a href={path} onClick={() => dialog.current?.close()}>
              <span>{category}</span><strong>{title}</strong><Arrow />
            </a>
          </li>)}
        </ul>
        {!results.length && <div className={styles.empty}>
          <p>Try a different title, version or category.</p>
          <button type="button" onClick={() => { setFilter("All"); setQuery(""); input.current?.focus(); }}>Clear filters</button>
        </div>}
      </div>}
    </dialog>
  </>;
}
