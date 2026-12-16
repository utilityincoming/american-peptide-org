"use client";

import { useSyncExternalStore } from "react";
import { CURRENT_SCHEMA, releases } from "@/lib/releases";

const changed = "schema-selection-changed";

function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener(changed, update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener(changed, update);
  };
}

function release(value: string | null, fallback: string) {
  return releases.find(item => item.version === value)?.version ?? fallback;
}

// Static pages render the default releases. After hydration the URL is shared
// by the controls, their citation links and the persistent site footer.
export function useSchemaSelection() {
  const search = useSyncExternalStore(subscribe, () => location.search, () => "");
  const query = new URLSearchParams(search);
  return {
    version: release(query.get("version"), CURRENT_SCHEMA),
    from: release(query.get("from"), releases[0].version),
    to: release(query.get("to"), CURRENT_SCHEMA),
  };
}

export function selectSchema(selection: { version: string } | { from: string; to: string }) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(selection)) url.searchParams.set(key, value);
  history.pushState(null, "", url);
  // pushState does not trigger popstate.
  window.dispatchEvent(new Event(changed));
}
