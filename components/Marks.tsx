export function Monogram({ size = 24 }: { size?: number }) {
  return (
    <svg className="monogram" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="7" cy="12" r="2.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="17" cy="12" r="2.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9.2 12h5.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Helix({ className = "helix" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 72" aria-hidden="true" focusable="false">
      <path
        d="M8 36c12-22 24-22 36 0s24 22 36 0 24-22 36 0 24 22 36 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M8 36c12 22 24 22 36 0s24-22 36 0 24 22 36 0 24-22 36 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}

export function Glyph({ name }: { name: "standard" | "method" | "data" | "code" | "compare" | "check" | "draft" | "archive" }) {
  const paths: Record<typeof name, string> = {
    standard: "M4 3h9l4 4v14H4zM13 3v4h4M7 11h8M7 15h6",
    method: "M5 19V5h3l4 8 4-8h3v14",
    data: "M4 6h16M4 12h16M4 18h16M8 4v16",
    code: "M8 7 3 12l5 5M16 7l5 5-5 5M13 5l-2 14",
    compare: "M5 6h6M5 12h10M5 18h8M15 8l4 4-4 4",
    check: "M5 12h14M12 5v14",
    draft: "M6 4h8l4 4v12H6zM14 4v4h4M8 13h8M8 17h5",
    archive: "M4 8h16v11H4zM4 8l2-3h12l2 3M12 12v4",
  };
  return (
    <svg className="glyph" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path d={paths[name]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
