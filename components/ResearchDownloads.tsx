"use client";

import { track } from "@vercel/analytics";
import { useEffect } from "react";

export function ResearchDownloads() {
  useEffect(() => {
    function clicked(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a[download]") : null;
      if (!(link instanceof HTMLAnchorElement) || event.defaultPrevented || link.origin !== location.origin) return;
      const match = link.pathname.match(/^\/(?:reports\/2026(?:-12-31)?|data\/trial-cohort\/202[67]-\d{2}-\d{2})\/([a-z0-9.-]+)$/);
      if (match) track("Research download click", { file: match[1] });
    }
    document.addEventListener("click", clicked);
    return () => document.removeEventListener("click", clicked);
  }, []);
  return null;
}
