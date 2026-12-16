"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";
import styles from "./SectionNav.module.css";

type Section = { id: string; label: string };

function CopyLink({ url, section }: { url: string; section?: string }) {
  const [result, setResult] = useState<"copied" | "manual" | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const label = section ? "Copy section link" : "Copy page link";

  useEffect(() => {
    if (result === "manual") {
      field.current?.focus({ preventScroll: true });
      field.current?.select();
    }
    if (result !== "copied") return;
    const timeout = setTimeout(() => setResult(null), 2500);
    return () => clearTimeout(timeout);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult("manual");
    }
  }

  return <>
    <button type="button" ref={button} className={styles.copy} onClick={copy}
      aria-label={section ? label + " for " + section : label} title={label}>
      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
        {result === "copied" ? <path d="m4 12 5 5L20 6" /> :
          <path d="m9 15 6-6M8.5 10.5l-3 3a4 4 0 0 0 5.7 5.7l3-3M15.5 13.5l3-3a4 4 0 0 0-5.7-5.7l-3 3" />}
      </svg>
      <span>{label}</span>
    </button>
    <span role="status" className={styles.feedback}>{result === "copied" && "Link copied"}</span>
    {result === "manual" && <label className={styles.manual}>
      Use your device’s Copy command.
      <input ref={field} readOnly value={url} onFocus={event => event.currentTarget.select()}
        onBlur={() => setResult(null)}
        onKeyDown={event => { if (event.key === "Escape") button.current?.focus(); }} />
    </label>}
  </>;
}

export function SectionNav({ items, linkPath }: { items: readonly Section[]; linkPath?: string }) {
  const pathname = usePathname();
  const [active, setActive] = useState("");
  const listId = useId();
  const [expanded, setExpanded] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const current = items.find(item => item.id === active);
  const url = SITE + (linkPath ?? pathname) + (active ? "#" + active : "");

  useEffect(() => {
    const headings = items.map(({ id }) => document.getElementById(id)).reverse();
    const header = document.querySelector<HTMLElement>(".top");
    const panel = nav.current!;
    let frame = 0;
    function update() {
      frame = 0;
      const masthead = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
      const bar = toggle.current?.offsetHeight && getComputedStyle(panel).position === "sticky" ? panel.offsetHeight : 0;
      const offset = masthead + bar + 48;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      // Several final headings may share the same maximum scroll position.
      const target = atEnd && headings.find(heading => heading && "#" + heading.id === location.hash
        && heading.getBoundingClientRect().top >= masthead + bar - 1);
      const heading = target || headings.find(item => item && (atEnd || item.getBoundingClientRect().top <= offset));
      setActive(heading?.id ?? "");
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  useEffect(() => {
    const panel = list.current;
    const link = panel?.querySelector<HTMLAnchorElement>("[aria-current]");
    if (!panel || !link || !panel.clientHeight || panel.contains(document.activeElement)) return;
    const top = link.offsetTop;
    if (top < panel.scrollTop || top + link.offsetHeight > panel.scrollTop + panel.clientHeight) {
      panel.scrollTop = top - panel.clientHeight / 2;
    }
  }, [active, expanded]);

  return (
    <nav ref={nav} className={`toc ${styles.index}`} aria-label="Sections"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
      onKeyDown={event => {
        if (event.key === "Escape" && expanded) {
          setExpanded(false);
          toggle.current?.focus();
        }
      }}>
      <div className={styles.heading}>
        <span className="kicker">Sections</span>
        <span>{current ? items.indexOf(current) + 1 + " of " + items.length : items.length}</span>
      </div>
      <button ref={toggle} type="button" className={styles.toggle} aria-controls={listId} aria-expanded={expanded}
        aria-label={current ? "Sections, " + current.label : undefined}
        onClick={() => {
          if (!expanded && nav.current && nav.current.getBoundingClientRect().bottom > window.innerHeight - 240) {
            nav.current.scrollIntoView({ block: "start", behavior: "instant" });
          }
          setExpanded(!expanded);
        }}>
        <span>{current?.label ?? `Sections (${items.length})`}</span>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <ol ref={list} id={listId}>
        {items.map(({ id, label }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={active === id ? "location" : undefined}
              onClick={() => setExpanded(false)}>{label}</a>
          </li>
        ))}
      </ol>
      <div className={styles.actions} onFocus={() => setExpanded(false)}>
        <CopyLink key={url} url={url} section={current?.label} />
        <a href="#main" title="Back to top" aria-label="Back to top">
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5m-7 7 7-7 7 7" /></svg>
        </a>
      </div>
    </nav>
  );
}
