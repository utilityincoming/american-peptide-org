import styles from "@/components/PublicationArchive.module.css";
import { SectionNav } from "@/components/SectionNav";
import type { Metadata } from "next";
import Link from "next/link";
import { REPO } from "@/lib/site";

const PATH = "/standards/evidence-tier/feedback";
const NEW_ISSUE = `${REPO}/issues/new?template=spec-feedback.yml`;

export const metadata: Metadata = {
  title: "Comment on the Evidence Tier Schema",
  description: "How to review the public draft of the Evidence Tier Schema, how feedback is handled, and the questions answered in 0.2.0.",
  alternates: { canonical: PATH },
};

const questions = [
  {
    id: "OQ-1",
    title: "Regulatory labels have no source type",
    found: "Writing the ten FDA label half-lives",
    body: <>
      <code>provenance.source_type</code> offers <code>registry</code>, <code>publication</code>, <code>trial</code>,{" "}
      <code>assay</code>, <code>vendor</code>, and <code>aggregate</code>. A prescribing label summarizes trials
      but is none of these exactly. The half-life claims file it as <code>publication</code>. Should a{" "}
      <code>label</code> or <code>regulatory</code> type be added in a minor release?
    </>,
    answer: <>0.2.0 adds <code>label</code>. Existing <code>publication</code> records stay valid.</>,
  },
  {
    id: "OQ-2",
    title: "Retrieval dates known only to the day",
    found: "Claiming the 2026-11-18 table snapshot",
    body: <>
      <code>retrieved_at</code> must be a full date-time, and §7 says not to invent one. The snapshot records a
      date and no time, so the claims use midnight UTC and say so in <code>method</code>. Should a full date be
      accepted, or should precision be recorded in its own field?
    </>,
    answer: <>0.2.0 accepts a calendar date. A date-only retrieval is treated as 00:00:00Z for freshness arithmetic.</>,
  },
  {
    id: "OQ-3",
    title: "Scope cannot name a formulation",
    found: "Tesamorelin, where two labels give 8 and 11 minutes",
    body: <>
      Both EGRIFTA claims are <code>clinical</code>, <code>human.sc</code>, and the same field, so neither can
      supersede the other and nothing in the record says why they differ. The difference is the formulation. Is
      that a third <code>scope</code> segment, a new field, or scope-note text only?
    </>,
    answer: <>0.2.0 adds optional <code>formulation</code>. A mismatch blocks supersession.</>,
  },
  {
    id: "OQ-4",
    title: "There is no shared field vocabulary",
    found: "Choosing half_life_elimination",
    body: <>
      §3 asks for a stable machine name and gives <code>half_life_subcutaneous</code> as an example, which folds
      the route into the field even though <code>scope</code> now carries the route. Supersession only compares
      claims with the same <code>field</code>, so two publishers who name a field differently never interact.
      Should the project publish a field registry?
    </>,
    answer: <>0.2.0 publishes a starter registry. Unknown field names remain valid.</>,
  },
  {
    id: "OQ-5",
    title: "A source that gives only a range",
    found: "Table rows stored as a low and high value",
    body: <>
      <code>value</code> is required. For a range-only source the claims store the midpoint and the range, and the
      scope note says the value is a midpoint. Should <code>value</code> be optional when <code>range</code> is
      present?
    </>,
    answer: <>0.2.0 allows a claim with <code>range</code> and no <code>value</code>. Midpoint records stay valid.</>,
  },
  {
    id: "OQ-6",
    title: "Files of claims have no defined envelope",
    found: "Publishing 51 claims in one file",
    body: <>
      The schema describes one claim. The claims file adds its own header with a summary, the evidence floor, and
      cross-checks. Should a collection envelope be specified, so a validator can check a whole file and its
      stated floor?
    </>,
    answer: <>0.2.0 specifies a collection envelope. The published half-life file keeps its own 0.1.1 header.</>,
  },
];

export default function FeedbackPage() {
  return (
    <article className={`reader ${styles.archive}`}>
      <div className="prose">
        <p className="kicker">Standard · Public draft</p>
        <h1>Comment on the Evidence Tier Schema</h1>
        <p className="lede">
          Version <Link href="/standards/evidence-tier/0.2.0">0.2.0</Link> is a public draft. Review is open to anyone
          who publishes, curates, or reuses peptide reference data. Comments are public GitHub issues in the{" "}
          <a href={REPO}>source repository</a>.
        </p>
        <p className="hero-links"><a href={NEW_ISSUE}>Open a feedback issue</a><a href={`${REPO}/issues?q=label%3Aspec-feedback`}>Read existing feedback</a></p>
      </div>
      <SectionNav items={[
        { id: "process", label: "How feedback is handled" },
        { id: "open-questions", label: "Answered questions" },
        ...questions.map(({ id, title }) => ({ id: id.toLowerCase(), label: `${id} · ${title}` })),
      ]} />
      <div className="prose">
        <h2 id="process">How feedback is handled</h2>
        <ol>
          <li>Each issue is read and labelled as a question, a defect, or a proposal.</li>
          <li>A defect in published text is recorded under <Link href="/errata">errata</Link> with an id, as E-001 was.</li>
          <li>An accepted change is scheduled for a release under the <Link href="/changelog#versioning">versioning policy</Link>. Clarifications go in a patch; new optional fields go in a minor.</li>
          <li>The release notes name the issue each change came from. A published version is never edited.</li>
        </ol>
        <p>
          Report a wrong value in a dataset with the{" "}
          <a href={`${REPO}/issues/new?template=data-correction.yml`}>data correction form</a> instead.
        </p>

        <h2 id="open-questions">Questions answered in 0.2.0</h2>
        <p>
          These came up while applying 0.1.1 to real data in the{" "}
          <Link href="/data/claims/pk-half-lives">half-life claims</Link>.{" "}
          <Link href="/standards/evidence-tier/0.2.0">Version 0.2.0</Link> answers each one. The ids stay citable.
          New comments can still use the issue form.
        </p>
        {questions.map((question) => (
          <section className={styles.question} key={question.id} id={question.id.toLowerCase()}>
            <h3><a href={`#${question.id.toLowerCase()}`}>{question.id}. {question.title}</a></h3>
            <p>{question.body}</p>
            <p>{question.answer}</p>
            <p className="meta">Found while: {question.found}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
