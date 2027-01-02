import CalculatorExample from "@/components/CalculatorExample";
import { calculatorSource, methods, METHODS_REVISION } from "@/lib/calculator-methods";
import { REPO, SITE } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Open-source peptide calculators",
  description: "Run the peptide calculator examples, download the TypeScript modules and check the Evidence Tier JSON Schema. Each release links to its method and license.",
  alternates: { canonical: "/open-source" },
};

export default function OpenSourcePage() {
  return (
    <article className="prose">
      <p className="kicker">Project</p>
      <h1>Open-source home</h1>
      <p>
        The repository is <a href={REPO}>{REPO}</a>. Two trees are meant to be reused. The website around them is the
        reading copy.
      </p>
      <h2>Calculators</h2>
      <p>
        <code>packages/calculators</code> is dependency-free TypeScript: <code>reconstitution.ts</code>,{" "}
        <code>blend.ts</code>, <code>blend-screen.ts</code>, and <code>pharmacokinetics.ts</code>. The screen module
        records the application source revision it was checked against.
        The modules use the MIT license. See the <Link href="/methods">calculator methods</Link> for assumptions
        and edge cases.
      </p>
      <pre className="formula">{`node --test packages/calculators/calculators.test.ts`}</pre>
      <p>
        Both trees carry npm manifests. <code>npm pack ./packages/calculators</code> builds JavaScript with type
        declarations, one subpath per module. The packages are not yet on the npm registry; download the files
        below or build from the repository.
      </p>
      {methods.map((method) => <section key={method.id} id={method.id}>
        <h3>{method.title}</h3>
        <p><a href={calculatorSource(method.id)} download>Download {method.id}.ts</a>{" · "}
          <Link href={`/methods/${method.id}`}>{method.title} method</Link>{" · "}
          <a href={`${REPO}/blob/${METHODS_REVISION}/app/methods/${method.id}/page.tsx`}>Revision <code>{METHODS_REVISION.slice(0, 12)}</code></a>{" · "}
          <a href={`/calculators/${METHODS_REVISION}/LICENSE`}>License</a>
        </p>
        <CalculatorExample id={method.id} />
      </section>)}
      <h2>Evidence tier schema</h2>
      <p>Use this badge after checking a record against the <Link href="/standards/evidence-tier/0.2.0">0.2.0 release</Link>.
        The badge refers to JSON Schema validation. The <Link href="/standards/evidence-tier/0.1.1">0.1.1 badge</Link> stays
        available for records checked against that release.</p>
      <img loading="lazy" decoding="async" src="/badges/evidence-tier-0.2.0.svg" width="346" height="30" alt="Validated against americanpeptide.org v0.2.0" />
      <pre className="formula">{`<a href="${SITE}/standards/evidence-tier/0.2.0"><img src="${SITE}/badges/evidence-tier-0.2.0.svg" alt="Validated against americanpeptide.org v0.2.0"></a>`}</pre>
      <p>
        <code>packages/evidence-tier</code> holds JSON Schema draft 2020-12 for a claim.{" "}
        <code>schema-0.2.0.json</code> is the current text of record. <code>schema-0.1.1.json</code> stays frozen.
        <code>schema-0.1.0.json</code> is the archived shape without <code>scope</code>. The same files are served at:
      </p>
      <ul>
        <li>
          <a href="/standards/evidence-tier/0.2.0/schema.json">/standards/evidence-tier/0.2.0/schema.json</a>
        </li>
        <li>
          <a href="/standards/evidence-tier/0.1.1/schema.json">/standards/evidence-tier/0.1.1/schema.json</a>
        </li>
        <li>
          <a href="/standards/evidence-tier/0.1.0/schema.json">/standards/evidence-tier/0.1.0/schema.json</a>
        </li>
      </ul>
      <p>
        Worked records that pass the required fields are on{" "}
        <Link href="/standards/evidence-tier/examples">example claims</Link>. The schema documents are{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, like the spec
        prose. Normative rules — when a scope note is required, how windows combine, when supersession is blocked —
        live in the <Link href="/standards/evidence-tier/0.2.0">spec</Link>, which a validator will not check for you
        beyond the required fields.
      </p>
      <p>For the scope of the publications and their relationship to the interactive tools, see <Link href="/about">About the project</Link>.</p>
    </article>
  );
}
