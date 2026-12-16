"use client";

import { useRef, useState } from "react";
import styles from "./PublicationArchive.module.css";

type Result = { state: "checking" | "match" | "mismatch" | "error"; message: string };

export function SnapshotCheck({ sha256, bytes }: { sha256: string; bytes: number }) {
  const [result, setResult] = useState<Result | null>(null);
  const request = useRef(0);

  async function verify(file: File) {
    const id = ++request.current;
    const mismatch = { state: "mismatch", message: `${file.name} does not match this snapshot.` } as const;
    // Different lengths cannot be the same file. Avoid reading a large unrelated file.
    if (file.size !== bytes) {
      setResult(mismatch);
      return;
    }
    setResult({ state: "checking", message: "Checking file…" });
    try {
      const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
      const hex = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
      if (request.current !== id) return;
      setResult(hex === sha256
        ? { state: "match", message: `${file.name} matches the published SHA-256 checksum.` }
        : mismatch);
    } catch {
      if (request.current === id) setResult({ state: "error", message: "Unable to check this file. Compare the SHA-256 checksum manually." });
    }
  }

  return (
    <div className={styles.verifier}>
      <label>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3 4 6v6c0 4 4 7.5 8 9 4-1.5 8-5 8-9V6zM8.5 12l2.5 2.5 5-5" />
        </svg>
        Check a downloaded file
        <input type="file" accept=".json,application/json" aria-describedby="check-privacy"
          onChange={event => {
            const file = event.currentTarget.files?.[0];
            if (file) void verify(file);
            event.currentTarget.value = "";
          }} />
      </label>
      <span id="check-privacy">Checked locally in your browser. No upload.</span>
      <div role="status" data-state={result?.state}>{result?.message}</div>
    </div>
  );
}
