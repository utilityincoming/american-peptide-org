"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { NAV } from "@/lib/site";

function Item({ href, label, pathname }: { href: string; label: string; pathname: string | null }) {
  const current = pathname === href ? "page" : pathname?.startsWith(`${href}/`) ? "location" : undefined;
  return (
    <Link href={href} aria-current={current}>
      {label}
    </Link>
  );
}

export function PrimaryNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const root = panel.current;
    const focusable = root?.querySelectorAll<HTMLElement>("a, button");
    focusable?.[0]?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
      if (event.key !== "Tab" || !focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <nav className="nav" aria-label="Primary">
        {NAV.map((item) => (
          <Item key={item.href} {...item} pathname={pathname} />
        ))}
      </nav>
      <Link href="/changelog" className="status-chip">
        schema 0.1.1 · snapshot 2026-12-13
      </Link>
      <button
        ref={toggle}
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="primary-sheet"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Close" : "Menu"}
      </button>
      {open && (
        <div className="nav-sheet" id="primary-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={panel}>
          <div className="nav-sheet-bar">
            <p id={titleId} className="nav-sheet-title">Menu</p>
            <button type="button" onClick={() => { setOpen(false); toggle.current?.focus(); }}>Close</button>
          </div>
          <nav aria-label="Primary">
            {NAV.map((item) => (
              <Item key={item.href} {...item} pathname={pathname} />
            ))}
            <Link href="/changelog">Changelog</Link>
          </nav>
        </div>
      )}
    </>
  );
}
