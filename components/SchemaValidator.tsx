"use client";

import { AssetPicture } from "./AssetPicture";
import example from "@/public/standards/evidence-tier/0.1.1/examples/vendor-price.json";
import styles from "./ResearchTools.module.css";

import { useEffect, useRef, useState } from "react";
import type { ErrorObject, ValidateFunction } from "ajv";
import { citationReference, citationFile } from "@/lib/citation-links";
import { selectSchema, useSchemaSelection } from "./useSchemaSelection";
import { releases, releasePath } from "@/lib/releases";

function section(error: ErrorObject, version: string, provenanceOnly: boolean) {
  if (version === "0.1.0") return "what-0-1-0-defined";
  const field = error.params.missingProperty ?? error.params.additionalProperty ?? error.instancePath.split("/")[1];
  if (provenanceOnly || error.instancePath.startsWith("/provenance")) {
    return field === "retrieved_at" || error.instancePath.endsWith("/retrieved_at")
      ? "4-freshness-and-revalidation" : "3-the-claim-record";
  }
  if (field === "tier") return "2-tiers";
  if (field === "scope_note") return "5-scope-notes";
  if (field === "freshness" || error.instancePath.endsWith("/retrieved_at")) return "4-freshness-and-revalidation";
  if (field === "superseded_by") return "8-supersession";
  return "3-the-claim-record";
}

const validators = new Map<string, Promise<ValidateFunction>>();
function getValidator(version: string, provenanceOnly: boolean) {
  const key = `${version}:${provenanceOnly}`;
  const existing = validators.get(key);
  if (existing) return existing;
  const pending = Promise.all([
    import("ajv/dist/2020"), import("ajv-formats"), fetch(`${releasePath(version)}/schema.json`),
  ]).then(async ([{ default: Ajv }, { default: addFormats }, response]) => {
    if (!response.ok) throw new Error("The selected schema could not be loaded.");
    const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
    addFormats(ajv);
    const schema = await response.json();
    if (!provenanceOnly) return ajv.compile(schema);
    ajv.addSchema(schema);
    return ajv.compile({ $ref: `${schema.$id}#/properties/provenance` });
  }).catch((error: unknown) => {
    validators.delete(key);
    throw error;
  });
  validators.set(key, pending);
  return pending;
}

export default function SchemaValidator() {
  const { version } = useSchemaSelection();
  const [provenanceOnly, setProvenanceOnly] = useState(false);
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<"valid" | "invalid" | "error" | null>(null);
  const [errors, setErrors] = useState<ErrorObject[]>([]);
  const request = useRef(0);
  const editor = useRef<HTMLTextAreaElement>(null);
  const sample = JSON.stringify(provenanceOnly ? example.provenance : example, null, 2);

  // Changing the release, including via Back/Forward, invalidates pending
  // checks and earlier results without discarding the locally entered record.
  useEffect(reset, [version]);

  function reset() {
    request.current++;
    setResult(null);
    setErrors([]);
    setMessage("");
  }

  async function read(file?: File) {
    if (!file) return;
    reset();
    const id = request.current;
    try {
      const content = await file.text();
      if (id === request.current) setInput(content);
    } catch {
      if (id === request.current) {
        setResult("error");
        setMessage("The selected file could not be read.");
      }
    }
  }

  async function validate(event: React.FormEvent) {
    event.preventDefault();
    reset();
    const id = request.current;
    let record: unknown;
    try {
      record = JSON.parse(input);
    } catch (error) {
      setResult("invalid");
      setMessage(`Invalid JSON. ${error instanceof Error ? error.message : ""}`);
      return;
    }
    setMessage("Checking record…");
    try {
      const check = await getValidator(version, provenanceOnly);
      if (id !== request.current) return;
      const valid = check(record);
      setResult(valid ? "valid" : "invalid");
      setErrors(check.errors ?? []);
      setMessage(valid ? `Valid under JSON Schema ${version}.` : `Invalid under JSON Schema ${version}.`);
    } catch {
      if (id === request.current) {
        setResult("error");
        setMessage("The selected schema could not be loaded. Try again.");
      }
    }
  }

  const record = citationReference("/standards/evidence-tier/validate", { to: version })!;
  return <form className={styles.validator} onSubmit={validate}>
    <div className={styles.settings}>
      <label>Schema release <select value={version} onChange={(event) => selectSchema({ version: event.target.value })}>
        {releases.map(({ version }) => <option key={version}>{version}</option>)}
      </select></label>
      <label>Record type <select value={provenanceOnly ? "provenance" : "claim"} onChange={(event) => {
        reset(); setProvenanceOnly(event.target.value === "provenance");
      }}>
        <option value="claim">Claim</option><option value="provenance">Provenance</option>
      </select></label>
      <label className={styles.file}>
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5" />
        </svg>
        Open JSON file
        <input type="file" accept=".json,application/json" onChange={(event) => {
          void read(event.target.files?.[0]);
          event.target.value = "";
        }} />
      </label>
      {version === example.provenance.schema_version && (!input.trim() || input === sample) && (
        <button type="button" className={styles.secondary} onClick={() => {
          reset();
          setInput(input === sample ? "" : sample);
          editor.current?.focus();
        }}>{input === sample ? "Clear example" : "Load example"}</button>
      )}
    </div>
    <div className={styles.editor}>
      <label htmlFor="claim-json">Paste a JSON record or drop a JSON file here.</label>
      <div className={styles.inputArea}>
        <textarea id="claim-json" ref={editor} rows={12} value={input} spellCheck={false}
          aria-invalid={result === "invalid"} aria-describedby="validation-status"
          onChange={(event) => { reset(); setInput(event.target.value); }}
          onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) event.preventDefault(); }}
          onDrop={(event) => { if (event.dataTransfer.files.length) { event.preventDefault(); void read(event.dataTransfer.files[0]); } }} />
        {!input && <AssetPicture name="empty-record" width={200} height={148} alt="" />}
      </div>
    </div>
    <div className={styles.submit}>
      <button type="submit" disabled={!input.trim()}>Validate JSON</button>
      <p id="validation-status" role="status" data-result={result}>
        {result && <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d={result === "valid" ? "m8 12 3 3 5-6" : "M12 7v6m0 3v.2"} />
        </svg>}
        {message}
      </p>
    </div>
    {errors.length > 0 && <ul className={styles.errors}>{errors.map((error, index) =>
      <li key={index}>
        <div><code>{error.instancePath || "/"}</code> {error.message}</div>
        <code>{error.schemaPath}</code>
        <a href={`${releasePath(version)}#${section(error, version, provenanceOnly)}`}>Spec section</a>
      </li>)}</ul>}
    <div className={styles.links}>
      <a href={citationFile(record.key, "bib")} download>Cite schema selection (BibTeX)</a>
      <a href={citationFile(record.key, "ris")} download>RIS</a>
      <a href={citationFile(record.key, "json")}>DataCite metadata</a>
    </div>
  </form>;
}
