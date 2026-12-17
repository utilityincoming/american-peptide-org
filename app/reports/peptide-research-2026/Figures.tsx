"use client";

import { useState } from "react";
import figures from "@/public/reports/2026/figures.json";
import styles from "./report.module.css";

export function Figures() {
  const [view, select] = useState(0);
  const chart = figures.charts[view];
  const max = Math.max(...chart.bars.map(bar => bar.count));
  return <section className={styles.figure} aria-label="Study counts">
    <div className={styles.controls} role="group" aria-label="Group studies by">
      {figures.charts.map(({ key, label }, i) =>
        <button key={key} type="button" aria-pressed={view === i} onClick={() => select(i)}>{label}</button>)}
    </div>
    <div aria-live="polite" aria-atomic="true">
      <h2>{chart.title}</h2>
      <p>{chart.scope}</p>
    </div>
    <ul className={styles.bars} data-series={chart.key}>
      {chart.bars.map(({ label, count }) => <li key={label}>
        <span>{label}</span>
        <span className={styles.track} aria-hidden="true"><span style={{width: 100 * count / max + "%"}} /></span>
        <strong>{count}</strong>
      </li>)}
    </ul>
    <div className={styles.actions}>
      <a href={`/reports/2026/${chart.key}.png`} download>Download chart (PNG)</a>
      <a href="/reports/2026/figures.csv" download>All chart data (CSV)</a>
    </div>
  </section>;
}
