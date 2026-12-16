"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { NAV } from "@/lib/site";

export function PrimaryNav() {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const links = NAV.map(({ href, label }) => (
    <Link prefetch={false} key={href} href={href} aria-current={
      pathname === href ? "page" : pathname?.startsWith(`${href}/`) ? "location" : undefined
    }>
      {label}
    </Link>
  ));

  return (
    <nav className="nav" aria-label="Primary">
      <div className="desktop-links">{links}</div>
      <details ref={menu} key={pathname}
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}
        onKeyDown={event => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}>
        <summary>
          Menu
          <svg viewBox="0 0 24 24" className="icon" aria-hidden="true">
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
        </summary>
        <div className="mobile-links" onClick={() => { if (menu.current) menu.current.open = false; }}>
          {links}
        </div>
      </details>
    </nav>
  );
}
