// Computed aggregation for state pages and seasonal hubs (DATASET-SPEC §7).
// Every modal claim carries its denominator; unpublished values are excluded
// from the denominator and counted separately. Nothing here is hand-written
// data — all numbers derive from the district records passed in.

import { isPublished, mondayOfWeek } from './dates.ts';

export interface ModalResult {
  value: string;
  count: number;
  /** True when another value ties for the highest count. */
  tied: boolean;
  tiedValues: string[];
}

export interface DateSummary {
  /** Districts with a published value (the denominator for modal claims). */
  published: number;
  /** Districts whose value is "unpublished" or absent. */
  unpublished: number;
  earliest: string | null;
  latest: string | null;
  modal: ModalResult | null;
}

/** Most common value; ties resolve to the earliest value and are flagged. */
export function modalValue(values: string[]): ModalResult | null {
  if (values.length === 0) return null;
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best = -1;
  for (const c of counts.values()) best = Math.max(best, c);
  const winners = [...counts.entries()]
    .filter(([, c]) => c === best)
    .map(([v]) => v)
    .sort();
  return { value: winners[0], count: best, tied: winners.length > 1, tiedValues: winners };
}

/** Summarize a list of date-or-unpublished values. */
export function summarizeDates(values: (string | null | undefined)[]): DateSummary {
  const published = values.filter(isPublished).sort();
  return {
    published: published.length,
    unpublished: values.length - published.length,
    earliest: published[0] ?? null,
    latest: published[published.length - 1] ?? null,
    modal: modalValue(published),
  };
}

/**
 * Summarize break starts grouped by week (Monday of the start week), so
 * "most common spring break week" is meaningful even when districts start
 * on different weekdays within the same week.
 */
export function summarizeBreakWeeks(starts: (string | null | undefined)[]): DateSummary {
  const weeks = starts.map((s) => (isPublished(s) ? mondayOfWeek(s) : s));
  return summarizeDates(weeks);
}

export interface WeekBucket {
  week: string; // Monday ISO
  count: number;
  share: number; // 0..1 of published
}

/** Distribution of dates by week, sorted chronologically. */
export function distributionByWeek(values: (string | null | undefined)[]): {
  buckets: WeekBucket[];
  published: number;
  unpublished: number;
} {
  const published = values.filter(isPublished);
  const counts = new Map<string, number>();
  for (const v of published) {
    const w = mondayOfWeek(v);
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  const buckets = [...counts.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([week, count]) => ({ week, count, share: published.length ? count / published.length : 0 }));
  return { buckets, published: published.length, unpublished: values.length - published.length };
}

/** Percentage label with honest rounding: "64%" / "<1%" / "0%". */
export function percentLabel(share: number): string {
  if (share <= 0) return '0%';
  const pct = Math.round(share * 100);
  return pct === 0 ? '<1%' : `${pct}%`;
}
