import { calculatorSource, methods } from "@/lib/calculator-methods";
import styles from "./PublicationVisuals.module.css";

export default function MethodIllustration({ id }: { id: (typeof methods)[number]["id"] }) {
  const method = methods.find((entry) => entry.id === id)!;
  const rules = id === "blend-screen";

  return (
    <figure className={styles.panel}>
      <div className={styles.methodOverview}>
        <div className="method-art">
          <svg className="line-diagram" viewBox="0 0 320 88" role="img" aria-label={method.imageAlt}>
            <title>{method.imageAlt}</title>
            <path d="M16 64 V24 h28 l36 40 36-40 h28 v40" fill="none" stroke="currentColor" strokeWidth="1.25" />
            <path d="M16 72h288" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
        <dl className={styles.traceFields}>
          <div><dt>Inputs</dt><dd>{method.inputs}</dd></div>
          <div><dt>Output</dt><dd>{method.output}</dd></div>
          <div><dt>Assumptions</dt><dd>{method.assumptions}</dd></div>
        </dl>
      </div>
      <figcaption>
        <ul className={styles.releaseLinks}>
          <li><a href={rules ? "#rules" : "#formulas"}>{rules ? "Rules" : "Formulas"}</a></li>
          <li><a href={calculatorSource(id)} download>Pinned TypeScript module</a></li>
          <li><a href="/assets/LICENSE.md">Artwork license</a></li>
        </ul>
      </figcaption>
    </figure>
  );
}
