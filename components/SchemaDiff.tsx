"use client";

import { useState } from "react";
import styles from "./ResearchTools.module.css";
import { selectSchema, useSchemaSelection } from "./useSchemaSelection";
import { citationReference, citationFile } from "@/lib/citation-links";
import { releases, releasePath } from "@/lib/releases";

type Schema = {
  required?: string[];
  properties: Record<string, Record<string, unknown>>;
  $defs?: Record<string, { enum?: string[]; properties?: Schema["properties"]; required?: string[] }>;
};
function terms(schema: Schema) {
  const entries = new Map<string, Record<string, unknown>>();

  function collect(fields: Schema["properties"], required: string[], prefix = "") {
    for (const [name, field] of Object.entries(fields)) {
      const key = `${prefix}${name}`;
      const reference = typeof field.$ref === "string" && field.$ref.startsWith("#/$defs/")
        ? schema.$defs?.[field.$ref.slice("#/$defs/".length)]
        : undefined;
      const definition = reference ?? field;
      const { properties, required: nestedRequired, ...attributes } = definition;
      entries.set(key, { ...attributes, required: required.includes(name) });
      if (Array.isArray(definition.enum)) {
        for (const member of definition.enum) entries.set(`${key}.${member}`, { const: member });
      }
      if (properties && typeof properties === "object") {
        collect(properties as Schema["properties"], Array.isArray(nestedRequired) ? nestedRequired : [], `${key}.`);
      }
    }
  }

  collect(schema.properties, schema.required ?? []);
  return entries;
}

export default function SchemaDiff({ schemas }: { schemas: Record<string, Schema> }) {
  const { from: left, to: right } = useSchemaSelection();
  const [changesOnly, setChangesOnly] = useState(false);
  const before = terms(schemas[left]);
  const after = terms(schemas[right]);
  const versions: string[] = releases.map(({ version }) => version);
  const start = Math.min(versions.indexOf(left), versions.indexOf(right));
  const end = Math.max(versions.indexOf(left), versions.indexOf(right));
  const notes = new Map<string, {
    status: "added" | "changed" | "deprecated"; anchor: string; erratum?: string;
    release: { version: string; notes: string };
  }>(releases.slice(start + 1, end + 1).flatMap((release) =>
    Object.entries(release.terms).map(([name, note]) => [name, { ...note, release }] as const)));
  const names = [...new Set([...before.keys(), ...after.keys(), ...notes.keys()])].sort();
  const record = citationReference("/standards/evidence-tier/compare", { from: left, to: right })!;
  const rows = names.map(name => {
    const a = before.get(name);
    const b = after.get(name);
    const note = notes.get(name);
    const sameJSON = JSON.stringify(a) === JSON.stringify(b);
    const status = !a && b ? "Added" : a && !b ? "Removed" : note?.status === "deprecated" ? "Deprecated" :
      note || !sameJSON ? "Changed" : "";
    return { name, a, b, note, status, sameJSON };
  });
  const changed = rows.filter(row => row.status);
  const visible = changesOnly ? changed : rows;

  return <>
    <div className={styles.comparison}>
      <div className={styles.selectors}>
        <label>Left release <select value={left} onChange={(event) => selectSchema({ from: event.target.value, to: right })}>
          {versions.map((version) => <option key={version}>{version}</option>)}
        </select></label>
        <button className={styles.secondary} type="button" aria-label="Swap releases" title="Swap releases"
          onClick={() => selectSchema({ from: right, to: left })}>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 7h17l-4-4m5 14H4l4 4" />
          </svg>
        </button>
        <label>Right release <select value={right} onChange={(event) => selectSchema({ from: left, to: event.target.value })}>
          {versions.map((version) => <option key={version}>{version}</option>)}
        </select></label>
      </div>
      <div className={styles.segment} role="group" aria-label="Terms to display">
        <button type="button" aria-pressed={!changesOnly} onClick={() => setChangesOnly(false)}>All terms ({rows.length})</button>
        <button type="button" aria-pressed={changesOnly} onClick={() => setChangesOnly(true)}>Differences ({changed.length})</button>
      </div>
    </div>
    <div className={styles.links}>
      <a href={citationFile(record.key, "bib")} download>Cite this comparison (BibTeX)</a>
      <a href={citationFile(record.key, "ris")} download>RIS</a>
      <a href={citationFile(record.key, "json")}>DataCite metadata</a>
    </div>
    <div role="status">{!visible.length && <p className={styles.empty}>No differences between these releases.</p>}</div>
    <div className={`table-scroll ${styles.diff}`} hidden={!visible.length} tabIndex={0} role="region" aria-label="Schema release comparison">
      <table className="diff-table" role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Term</th>
            <th role="columnheader" scope="col"><a href={releasePath(left)}>{left}</a></th>
            <th role="columnheader" scope="col"><a href={releasePath(right)}>{right}</a></th>
          </tr>
        </thead>
        <tbody role="rowgroup">{visible.map(({ name, a, b, note, status, sameJSON }) => {
          const id = `term-${encodeURIComponent(name)}`;
          return <tr role="row" key={name} id={id} data-status={status}>
            <th role="rowheader" scope="row">
              <a href={`#${id}`}><code>{name}</code></a>
              {status && <span className="term-status">{status}</span>}
              {note && sameJSON && <small>Same JSON. See the release log.</small>}
              {note && <small><a href={`${releasePath(note.release.version)}#${note.anchor}`}>Spec</a>{" · "}
                <a href={`/changelog#${note.release.notes}`}>Log</a>
                {note.erratum && <>{" · "}<a href={`/errata#${note.erratum}`}>Erratum</a></>}
              </small>}
            </th>
            <td role="cell"><span aria-hidden="true">{left}</span>{a ? <pre>{JSON.stringify(a, null, 2)}</pre> : "—"}</td>
            <td role="cell"><span aria-hidden="true">{right}</span>{b ? <pre>{JSON.stringify(b, null, 2)}</pre> : "—"}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </>;
}
