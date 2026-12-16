import { Helix } from "@/components/Marks";
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="not-found">
      <Helix />
      <p className="kicker">404</p>
      <h1 className="page-title">This page is not in the record.</h1>
      <p className="lede">The address does not match a published standard, method, or dataset.</p>
      <p className="cta-row">
        <Link className="btn" href="/">Home</Link>
        <Link className="btn btn-ghost" href="/standards/evidence-tier">Standards</Link>
        <Link className="btn btn-ghost" href="/changelog">Changelog</Link>
      </p>
    </section>
  );
}
