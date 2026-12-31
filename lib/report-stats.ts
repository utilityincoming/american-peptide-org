import { reportCutoff } from "./trial-cohort";

export type Period = {
  year: number;
  through: string;
  cohort: number;
  registry: number;
  per_10000: number;
  semaglutide_without_tirzepatide: number;
  tirzepatide_without_semaglutide: number;
  both: number;
  neither: number;
  phase_2_only: number;
  phase_3_only: number;
};

export type CohortRow = {
  compounds: string[];
  first_posted: string;
  mesh_conditions: string[];
  phases: string[];
};

export type CohortSummary = {
  by_compound: Record<string, number>;
  by_mesh_condition: Record<string, number>;
  by_phase: Record<string, number>;
  distinct_studies: number;
  missing_mesh: number;
  multiple_compounds: number;
};

const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export const countWord = (value: number) => words[value] ?? String(value);
export const pct = (next: number, previous: number) => Math.round((next / previous - 1) * 1000) / 10;
export const shareChange = (current: Period, previous: Period) =>
  Math.round(((current.cohort / current.registry) / (previous.cohort / previous.registry) - 1) * 1000) / 10;

export function annualPeriods(periods: Period[], cutoff = reportCutoff) {
  return periods.filter(row => row.through === cutoff);
}

export function reportStats(periods: Period[], rows: CohortRow[], summary: CohortSummary, cutoff = reportCutoff) {
  const annual = annualPeriods(periods, cutoff);
  const previous = annual.find(row => row.year === 2025)!;
  const current = annual.find(row => row.year === 2026)!;
  const named = current.semaglutide_without_tirzepatide + current.tirzepatide_without_semaglutide + current.both;
  const bothNames = rows.filter(row => row.compounds.includes("semaglutide") || row.compounds.includes("tirzepatide")).length;
  const phases = Object.entries(summary.by_phase)
    .filter(([label]) => !label.includes("/"))
    .sort((a, b) => b[1] - a[1]);
  const conditions = Object.entries(summary.by_mesh_condition)
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => [label.split(" ").slice(1).join(" "), count] as const);
  return {
    previous, current, named, bothNames,
    added: current.cohort - previous.cohort,
    cohortGrowth: pct(current.cohort, previous.cohort),
    registryGrowth: pct(current.registry, previous.registry),
    shareGrowth: shareChange(current, previous),
    shareDelta: Math.round((current.per_10000 - previous.per_10000) * 100) / 100,
    namedShare: Math.round(1000 * bothNames / rows.length) / 10,
    phases, conditions,
    june: {
      previous: periods.find(row => row.year === 2025 && row.through === "06-30")!,
      current: periods.find(row => row.year === 2026 && row.through === "06-30")!,
    },
    september: {
      previous: periods.find(row => row.year === 2025 && row.through === "09-30")!,
      current: periods.find(row => row.year === 2026 && row.through === "09-30")!,
    },
  };
}
