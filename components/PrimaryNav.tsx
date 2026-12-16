"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "@/lib/site";

export function PrimaryNav() {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="Primary">
      {NAV.map(({ href, label }) => (
        <Link prefetch={false} key={href} href={href} aria-current={
          pathname === href ? "page" : pathname?.startsWith(`${href}/`) ? "location" : undefined
        }>
          {label}
        </Link>
      ))}
    </nav>
  );
}
