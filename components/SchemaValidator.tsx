"use client";

import { AssetPicture } from "./AssetPicture";
import example011 from "@/public/standards/evidence-tier/0.1.1/examples/vendor-price.json";
import example020 from "@/public/standards/evidence-tier/0.2.0/examples/label-range.json";
import collectionExample from "@/public/standards/evidence-tier/0.2.0/examples/collection.json";
import styles from "./ResearchTools.module.css";

import { useEffect, useRef, useState } from "react";
import type { ErrorObject, ValidateFunction } from "ajv";
import { citationReference, citationFile } from "@/lib/citation-links";
import { selectSchema, useSchemaSelection } from "./useSchemaSelection";
import { releases, releasePath } from "@/lib/releases";

type RecordKind = "claim" | "provenance" | "collection";

const weights: Record<string, number> = {
  reference: 60, clinical: 50, preclinical: 40, third_party: 30, vendor_reported: 20, community: 10,
};

function section(error: ErrorObject, version: string, kind: RecordKind) {
  if (version === "0.1.0") return "what-0-1-0-defined";
  if (kind === "collection") return "11-claim-collections";
  const field = error.params.missingProperty ?? error.params.additionalProperty ?? error.instancePath.split("/")[1];
  if (kind === "provenance" || error.instancePath.startsWith("/provenance")) {
    return field === "retrieved_at" || error.instancePath.endsWith("/retrieved_at")
      ? "4-freshness-and-revalidation" : "3-the-claim-record";
  }
  if (field === "tier") return "2-tiers";
  if (field === "scope_note") return "5-scope-notes";
  if (field === "freshness" || error.instancePath.endsWith("/retrieved_at")) return "4-freshness-and-revalidation";
  if (field === "superseded_by" || field === "formulation") return "8-supersession";
  if (field === "field" && version === "0.2.0") return "10-field-vocabulary";
  return "3-the-claim-record";
}

function exampleFor(version: string, kind: RecordKind) {
  if (kind === "collection") return version === "0.2.0" ? collectionExample : null;
  const claim = version === "0.2.0" ? example020 : version === "0.1.1" ? example011 : null;
  if (!claim) return null;
  return kind === "provenance" ? claim.provenance : claim;
}

function floorMismatch(record: unknown) {
  if (!record || typeof record !== "object") return "";
  const collection = record as { evidence_floor?: string; claims?: { tier?: string }[] };
  if (!collection.evidence_floor || !Array.isArray(collection.claims) || !collection.claims.length) return "";
  const lowest = collection.claims.reduce((current, claim) => {
    const tier = claim.tier ?? "";
    return (weights[tier] ?? 99) < (weights[current] ?? 99) ? tier : current;
  }, collection.claims[0].tier ?? "");
  return lowest && lowest !== collection.evidence_floor
    ? `evidence_floor is ${collection.evidence_floor}, but the lowest claim tier is ${lowest}.`
    : "";
}

const validators = new Map<string, Promise<ValidateFunction>>();
function getValidator(version: string, kind: RecordKind) {
  const key = `${version}:${kind}`;
  const existing = validators.get(key);
  if (existing) return existing;
  const pending = Promise.all([
    import("ajv/dist/2020"), import("ajv-formats"),
    fetch(`${releasePath(version)}/schema.json`),
    kind === "collection" ? fetch(`${releasePath(version)}/collection.schema.json`) : Promise.resolve(null),
  ]).then(async ([{ default: Ajv }, { default: addFormats }, response, collectionResponse]) => {
    if (!response.ok) throw new Error("The selected schema could not be loaded.");
    const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
    addFormats(ajv);
    const schema = await response.json();
    if (kind === "claim") return ajv.compile(schema);
    ajv.addSchema(schema);
    if (kind === "provenance") return ajv.compile({ $ref: `${schema.$id}#/properties/provenance` });
    if (!collectionResponse?.ok) throw new Error("The selected collection schema could not be loaded.");
    return ajv.compile(await collectionResponse.json());
  }).catch((error: unknown) => {
    validators.delete(key);
    throw error;
  });
  validators.set(key, pending);
  return pending;
}

export default function SchemaValidator() {
  const { version } = useSchemaSelection();
  const [kind, setKind] = useState<RecordKind>("claim");
  const [input, setInput] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<"valid" | "invalid" | "error" | null>(null);
  const [errors, setErrors] = useState<ErrorObject[]>([]);
  const request = useRef(0);
  const editor = useRef<HTMLTextAreaElement>(null);
  const activeKind = kind === "collection" && version !== "0.2.0" ? "claim" : kind;
  const example = exampleFor(version, activeKind);
  const sample = example ? JSON.stringify(example, null, 2) : "";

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
      const check = await getValidator(version, activeKind);
      if (id !== request.current) return;
      const valid = check(record);
      const floor = valid && activeKind === "collection" ? floorMismatch(record) : "";
      setResult(valid && !floor ? "valid" : "invalid");
      setErrors(check.errors ?? []);
      setMessage(floor || (valid ? `Valid under JSON Schema ${version}.` : `Invalid under JSON Schema ${version}.`));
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
      <label>Record type <select value={activeKind} onChange={(event) => {
        reset(); setKind(event.target.value as RecordKind);
      }}>
        <option value="claim">Claim</option><option value="provenance">Provenance</option>
        {version === "0.2.0" && <option value="collection">Collection</option>}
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
      {sample && (!input.trim() || input === sample) && (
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
        <a href={`${releasePath(version)}#${section(error, version, activeKind)}`}>Spec section</a>
      </li>)}</ul>}
    <div className={styles.links}>
      <a href={citationFile(record.key, "bib")} download>Cite schema selection (BibTeX)</a>
      <a href={citationFile(record.key, "ris")} download>RIS</a>
      <a href={citationFile(record.key, "json")}>DataCite metadata</a>
    </div>
  </form>;
}
