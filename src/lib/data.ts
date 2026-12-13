// Dataset loading. District pages are generated from whatever JSON files
// exist in src/data/districts/ at build time — never a hardcoded list.
// Zero files is a valid state (site builds with honest "not yet covered"
// copy); 100+ files need no code change.

import statesJson from '../data/states.json';
import { CURRENT_YEAR } from './site.ts';
import type { District, StateInfo, YearRecord } from './types.ts';

const modules = import.meta.glob<{ default: District }>('../data/districts/*.json', {
  eager: true,
});

export const districts: District[] = Object.values(modules)
  .map((m) => m.default)
  .sort((a, b) => a.short_name.localeCompare(b.short_name));

export const states: StateInfo[] = statesJson as StateInfo[];

export function stateBySlug(slug: string): StateInfo | undefined {
  return states.find((s) => s.slug === slug);
}

export function stateByCode(code: string): StateInfo | undefined {
  return states.find((s) => s.code === code);
}

export function districtsInState(code: string): District[] {
  return districts.filter((d) => d.state === code);
}

/** Year label to display for a district: current year if present, else latest. */
export function displayYear(district: District): string {
  if (district.years[CURRENT_YEAR]) return CURRENT_YEAR;
  return Object.keys(district.years).sort().at(-1) ?? CURRENT_YEAR;
}

export function displayRecord(district: District): { year: string; record: YearRecord } {
  const year = displayYear(district);
  return { year, record: district.years[year] };
}

/** Record for a specific year label, or undefined when not in the dataset. */
export function recordForYear(district: District, year: string): YearRecord | undefined {
  return district.years[year];
}

/* ---- Enrichment precomputation (CONTENT-ENRICHMENT-PLAN.md) ----
   Modal-week summaries computed once per build and shared by all 516
   district pages, state pages, and hubs — never recomputed per page. */
import { breakWeekSummary } from './enrich.ts';
import type { DateSummary } from './aggregate.ts';

export type BreakField = 'spring_break' | 'winter_break' | 'thanksgiving_break';

export interface DistrictRecord {
  district: District;
  record: YearRecord;
}

/** All districts with a current-year record. */
export const currentRecords: DistrictRecord[] = districts
  .map((district) => ({ district, record: recordForYear(district, CURRENT_YEAR) }))
  .filter((r): r is DistrictRecord => Boolean(r.record));

const nationalCache = new Map<BreakField, DateSummary>();
export function nationalBreakSummary(field: BreakField): DateSummary {
  if (!nationalCache.has(field)) {
    nationalCache.set(field, breakWeekSummary(currentRecords.map((r) => r.record), field));
  }
  return nationalCache.get(field)!;
}

const stateCache = new Map<string, DateSummary>();
export function stateBreakSummary(code: string, field: BreakField): DateSummary {
  const key = `${code}:${field}`;
  if (!stateCache.has(key)) {
    stateCache.set(
      key,
      breakWeekSummary(
        currentRecords.filter((r) => r.district.state === code).map((r) => r.record),
        field,
      ),
    );
  }
  return stateCache.get(key)!;
}

export function peersInState(code: string): DistrictRecord[] {
  return currentRecords.filter((r) => r.district.state === code);
}
