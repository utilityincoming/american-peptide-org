"use client";

import { useState } from "react";

export function Formula({ children, lang = "formula" }: { children: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="codeblock">
      <div className="codeblock-bar">
        <span>{lang}</span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(children).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            });
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="formula">{children}</pre>
    </div>
  );
}
