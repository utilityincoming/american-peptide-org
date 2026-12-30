"use client";

import { useMemo, useState } from "react";
import styles from "./CompoundExplorer.module.css";

type Compound = {
  slug: string; name: string; aliases: string[]; categories: string[];
  molecular_weight_da: number | null; molecular_formula: string | null;
  sequence: string | null; cas: string | null; pubchem_cid: number | null;
  uniprot_id: string | null; fda_approved: boolean;
  fda_approval_source_url: string | null; fda_checked_at: string | null;
  synthetic_features: string[]; synthesis_difficulty: string | null; unlisted: boolean;
};
type Category = { id: string; label: string; blurb: string };

const field = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === "" ? "Not recorded" : String(value);

export function CompoundExplorer({ compounds, categories, snapshot }: {
  compounds: Compound[]; categories: Category[]; snapshot: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [approval, setApproval] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const categoryNames = useMemo(() => new Map(categories.map(item => [item.id, item.label])), [categories]);

  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return compounds.filter(item => {
      const matchesText = !q || [item.name, item.slug, ...item.aliases, item.cas ?? "", item.molecular_formula ?? "", String(item.pubchem_cid ?? "")]
        .some(value => value.toLocaleLowerCase().includes(q));
      const matchesCategory = category === "all" || item.categories.includes(category);
      const matchesApproval = approval === "all" || (approval === "yes" ? item.fda_approved : !item.fda_approved);
      return matchesText && matchesCategory && matchesApproval;
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [compounds, query, category, approval]);

  const comparison = compounds.filter(item => selected.includes(item.slug));
  function toggle(slug: string) {
    setSelected(current => current.includes(slug) ? current.filter(value => value !== slug) :
      current.length < 3 ? [...current, slug] : current);
  }

  return <div className={styles.explorer}>
    <div className={styles.intro}>
      <div><p className="kicker">Research tools · Compound identities</p>
        <h2>Explore the reference table</h2>
        <p>Search identity fields, filter the published records, and compare up to three entries. Values are reproduced from the dated dataset; missing fields remain explicit.</p>
      </div>
      <div className={styles.snapshot}><span>Source snapshot</span><strong>{snapshot}</strong><a href="/data#compounds">Dataset, schema & downloads ↗</a></div>
    </div>
    <div className={styles.controls}>
      <label className={styles.search}> <span>Search compounds</span>
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name, alias, CAS, formula or PubChem CID" />
      </label>
      <label><span>Family</span><select value={category} onChange={event => setCategory(event.target.value)}>
        <option value="all">All families</option>{categories.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select></label>
      <label><span>FDA approval history</span><select value={approval} onChange={event => setApproval(event.target.value)}>
        <option value="all">All records</option><option value="yes">Ever approved</option><option value="no">Not recorded as ever approved</option>
      </select></label>
    </div>
    <div className={styles.resultbar}><p role="status">{results.length} of {compounds.length} records</p>
      <button type="button" onClick={() => { setQuery(""); setCategory("all"); setApproval("all"); }}>Reset filters</button>
    </div>
    <div className={styles.layout}>
      <section className={styles.results} aria-label="Compound results">
        {results.map(item => <article className={styles.record} key={item.slug}>
          <div className={styles.recordHead}><div><h3>{item.name}</h3><p>{item.aliases.length ? item.aliases.join(" · ") : "No aliases recorded"}</p></div>
            <label className={styles.compare}><input type="checkbox" checked={selected.includes(item.slug)} disabled={!selected.includes(item.slug) && selected.length >= 3} onChange={() => toggle(item.slug)} /> Compare</label>
          </div>
          <div className={styles.tags}>{item.categories.map(id => <span key={id}>{categoryNames.get(id) ?? id}</span>)}
            <span className={item.fda_approved ? styles.approved : styles.unapproved}>{item.fda_approved ? "Ever FDA-approved" : "No FDA approval recorded"}</span>
          </div>
          <dl className={styles.facts}>
            <div><dt>Formula</dt><dd>{field(item.molecular_formula)}</dd></div>
            <div><dt>MW (Da)</dt><dd>{field(item.molecular_weight_da)}</dd></div>
            <div><dt>CAS</dt><dd>{field(item.cas)}</dd></div>
            <div><dt>PubChem CID</dt><dd>{item.pubchem_cid ? <a href={`https://pubchem.ncbi.nlm.nih.gov/compound/${item.pubchem_cid}`}>{item.pubchem_cid}</a> : "Not recorded"}</dd></div>
          </dl>
          <a className={styles.source} href={`/data#compounds`}>Dataset definition & source notes ↗</a>
        </article>)}
        {!results.length && <div className={styles.empty}><strong>No matching records</strong><p>Try a broader term or reset the filters.</p></div>}
      </section>
      <aside className={styles.comparePanel} aria-label="Compound comparison">
        <div className={styles.compareTitle}><div><p className="kicker">Side by side</p><h3>Compare records</h3></div><span>{selected.length}/3</span></div>
        {comparison.length ? <>
          <div className={styles.compareNames}>{comparison.map(item => <div key={item.slug}><strong>{item.name}</strong><button type="button" aria-label={`Remove ${item.name} from comparison`} onClick={() => toggle(item.slug)}>Remove</button></div>)}</div>
          <div className={styles.tableWrap}><table><thead><tr><th scope="col">Field</th>{comparison.map(item => <th scope="col" key={item.slug}>{item.name}</th>)}</tr></thead>
            <tbody>{([
              ["Family", item => item.categories.map(id => categoryNames.get(id) ?? id).join(", ")],
              ["Molecular formula", item => field(item.molecular_formula)],
              ["Molecular weight (Da)", item => field(item.molecular_weight_da)],
              ["Sequence", item => field(item.sequence)],
              ["CAS", item => field(item.cas)],
              ["PubChem CID", item => field(item.pubchem_cid)],
              ["UniProt", item => field(item.uniprot_id)],
              ["FDA ever approved", item => item.fda_approved ? "Yes" : "No"],
              ["FDA check date", item => field(item.fda_checked_at)],
              ["Synthetic features", item => item.synthetic_features.length ? item.synthetic_features.join(", ") : "None recorded"],
              ["Synthesis difficulty", item => field(item.synthesis_difficulty)],
            ] as [string, (item: Compound) => string][]).map(([label, get]) => <tr key={label}><th scope="row">{label}</th>{comparison.map(item => <td key={item.slug}>{get(item)}</td>)}</tr>)}</tbody>
          </table></div>
          <p className={styles.note}>Comparisons show recorded identity metadata only. A blank or unrecorded value is not evidence of absence.</p>
        </> : <p className={styles.placeholder}>Select up to three compounds from the results to compare their published identity fields here.</p>}
      </aside>
    </div>
    <p className={styles.disclaimer}>FDA approval means a product containing the entry has been approved at some point, including discontinued products. It does not indicate current marketing status, approval of every formulation, or clinical suitability. See the <a href="/data#compounds">field definition and dated FDA evidence</a>.</p>
  </div>;
}
