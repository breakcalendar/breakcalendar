// Content-enrichment computed modules (CONTENT-ENRICHMENT-PLAN.md, 2026-12-13).
// Everything here derives from the verified dataset only. Denominators are
// carried through so templates can always show "X of Y covered districts".
// Duplication rule: each module must produce materially different output for
// two random districts, or it does not belong on a district page.

import { addDays, diffDays, formatDateShort, formatRange, formatWeek, isPublished, isWeekday, mondayOfWeek, weekday } from './dates.ts';
import { summarizeBreakWeeks, type DateSummary } from './aggregate.ts';
import type { BreakRange, District, YearRecord } from './types.ts';

/* ---------------- D1: break lengths ---------------- */

export interface BreakLength {
  /** Inclusive calendar days from first to last weekday out. */
  calendarDays: number;
  /** Weekdays (Mon–Fri) inside the range — weekdays students are out. */
  weekdays: number;
}

/** Length of a break range, or null when unpublished/absent. */
export function breakLength(range: BreakRange | null | undefined): BreakLength | null {
  if (!range || !isPublished(range.start) || !isPublished(range.end)) return null;
  if (range.end < range.start) return null;
  let weekdays = 0;
  for (let d = range.start; d <= range.end; d = addDays(d, 1)) {
    if (isWeekday(d)) weekdays++;
  }
  return { calendarDays: diffDays(range.start, range.end) + 1, weekdays };
}

/** "12 calendar days, 10 weekdays off" (singular-aware). */
export function breakLengthLabel(len: BreakLength): string {
  const cal = `${len.calendarDays} calendar day${len.calendarDays === 1 ? '' : 's'}`;
  const wk = `${len.weekdays} weekday${len.weekdays === 1 ? '' : 's'} off`;
  return len.calendarDays === len.weekdays ? wk : `${cal}, ${wk}`;
}

/* ---------------- D2: school-year span ---------------- */

export interface YearSpan {
  first: string;
  last: string;
  /** Inclusive calendar days from first to last day. */
  calendarDays: number;
  /** District-stated instructional total, only where published. Never estimated. */
  instructionalDays: number | null;
}

export function yearSpan(record: YearRecord): YearSpan | null {
  if (!isPublished(record.first_day_students) || !isPublished(record.last_day_students)) return null;
  if (record.last_day_students < record.first_day_students) return null;
  return {
    first: record.first_day_students,
    last: record.last_day_students,
    calendarDays: diffDays(record.first_day_students, record.last_day_students) + 1,
    instructionalDays: record.instructional_days_total ?? null,
  };
}

/* ---------------- D3: comparison context ---------------- */

/** Whole weeks between the Monday of `start`'s week and a modal Monday. */
export function weekDelta(start: string, modalMonday: string): number {
  return Math.round(diffDays(modalMonday, mondayOfWeek(start)) / 7);
}

export function weekDeltaLabel(delta: number): string {
  if (delta === 0) return 'the same week as';
  const n = Math.abs(delta);
  const weeks = n === 1 ? 'one week' : `${n} weeks`;
  return `${weeks} ${delta < 0 ? 'earlier' : 'later'} than`;
}

export interface BreakComparison {
  /** e.g. "one week earlier than the most common Texas week (week of Mar 15, 2027, 51 of 76 covered districts)" */
  stateClause: string | null;
  nationalClause: string | null;
}

/**
 * Comparison clauses for one district break vs state + national modal weeks.
 * Returns null clauses when the district date or modal is unpublished, or
 * when the state has too few covered districts for a modal claim to mean
 * anything (<3 published) — the district page then links the state page
 * without a modal claim.
 */
export function compareBreak(
  start: string,
  stateSummary: DateSummary,
  nationalSummary: DateSummary,
  stateName: string,
): BreakComparison {
  const clause = (summary: DateSummary, scope: string, minPublished: number): string | null => {
    if (!isPublished(start) || !summary.modal || summary.published < minPublished) return null;
    const delta = weekDelta(start, summary.modal.value);
    const tie = summary.modal.tied ? ', tied with another week' : '';
    return `${weekDeltaLabel(delta)} the most common ${scope} week (${formatWeek(summary.modal.value)}, ${summary.modal.count} of ${summary.published} covered districts${tie})`;
  };
  return {
    stateClause: clause(stateSummary, stateName, 3),
    nationalClause: clause(nationalSummary, 'national', 3),
  };
}

/** Modal-week summaries for a break field across a set of records. */
export function breakWeekSummary(
  records: YearRecord[],
  field: 'spring_break' | 'winter_break' | 'thanksgiving_break',
): DateSummary {
  return summarizeBreakWeeks(records.map((r) => r[field].start));
}

/* ---------------- D5: full no-school timeline ---------------- */

export type TimelineKind = 'break' | 'holiday' | 'no-school' | 'workday' | 'early-release' | 'contingency';

export interface TimelineEntry {
  date: string; // ISO start
  end: string; // ISO end (== date for single days)
  label: string;
  kind: TimelineKind;
  note?: string;
}

const KIND_LABELS: Record<TimelineKind, string> = {
  break: 'Break — no school',
  holiday: 'Holiday closure',
  'no-school': 'No school',
  workday: 'Teacher workday — no school for students',
  'early-release': 'Early release — school in session, ends early',
  contingency: 'Make-up contingency — school in session unless activated',
};

export function timelineKindLabel(kind: TimelineKind): string {
  return KIND_LABELS[kind];
}

/**
 * Chronological no-school timeline from every dated field in the record.
 * Single-day entries fully inside a named break range are dropped (the
 * break row already covers them). Contingency days are included but typed
 * as contingency — never presented as days off.
 */
export function noSchoolTimeline(record: YearRecord): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  const breakRanges: { start: string; end: string }[] = [];
  const pushBreak = (label: string, range: BreakRange | null | undefined) => {
    if (!range || !isPublished(range.start) || !isPublished(range.end)) return;
    breakRanges.push({ start: range.start, end: range.end });
    entries.push({ date: range.start, end: range.end, label, kind: 'break', note: range.note || undefined });
  };
  pushBreak('Fall break', record.fall_break);
  pushBreak('Thanksgiving break', record.thanksgiving_break);
  pushBreak('Winter break', record.winter_break);
  for (const extra of record.additional_breaks ?? []) pushBreak(extra.name, extra);
  pushBreak('Spring break', record.spring_break);

  const insideBreak = (date: string) => breakRanges.some((b) => date >= b.start && date <= b.end);
  const pushDay = (date: string, label: string, kind: TimelineKind, note?: string) => {
    if (!isPublished(date) || insideBreak(date)) return;
    if (entries.some((e) => e.date === date && e.kind === kind && e.label === label)) return;
    entries.push({ date, end: date, label, kind, note });
  };
  for (const h of record.federal_holiday_closures ?? []) pushDay(h.date, h.name, 'holiday');
  for (const d of record.other_no_school_days ?? []) pushDay(d.date, d.name, 'no-school');
  for (const date of record.teacher_workdays_no_students ?? []) pushDay(date, 'Teacher workday', 'workday');
  for (const date of record.early_release_days ?? []) pushDay(date, 'Early release', 'early-release');
  for (const m of record.makeup_contingency_days ?? []) {
    // Contingencies stay visible even inside breaks? No — a contingency
    // inside a break range is not a school day either way; keep it only
    // when it falls on a would-be school day.
    if (!insideBreak(m.date)) pushDay(m.date, 'Weather make-up contingency day', 'contingency', m.note);
  }
  return entries.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.label.localeCompare(b.label)));
}

export interface TimelineMonth {
  month: string; // "December 2026"
  entries: TimelineEntry[];
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function groupTimelineByMonth(entries: TimelineEntry[]): TimelineMonth[] {
  const groups: TimelineMonth[] = [];
  for (const entry of entries) {
    const [y, m] = entry.date.split('-').map(Number);
    const month = `${MONTH_NAMES[m - 1]} ${y}`;
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.entries.push(entry);
    else groups.push({ month, entries: [entry] });
  }
  return groups;
}

/* ---------------- D6: long weekends ---------------- */

export interface LongWeekend {
  start: string; // first day off (may be Saturday)
  end: string; // last day off (may be Sunday)
  days: number;
  /** Holiday/closure name inside the run, when known. */
  label: string | null;
}

/**
 * Runs of 3+ consecutive days off created by a Friday/Monday (or Thu–Fri /
 * Mon–Tue) closure next to a weekend. Runs overlapping a named break range
 * are excluded — those are breaks, not long weekends. Early-release and
 * contingency days never count as days off.
 */
export function longWeekends(record: YearRecord): LongWeekend[] {
  const breakRanges: { start: string; end: string }[] = [];
  const off = new Set<string>();
  const names = new Map<string, string>();
  const addRange = (range: BreakRange | null | undefined) => {
    if (!range || !isPublished(range.start) || !isPublished(range.end)) return;
    breakRanges.push({ start: range.start, end: range.end });
    for (let d = range.start; d <= range.end; d = addDays(d, 1)) off.add(d);
  };
  addRange(record.fall_break);
  addRange(record.thanksgiving_break);
  addRange(record.winter_break);
  for (const extra of record.additional_breaks ?? []) addRange(extra);
  addRange(record.spring_break);
  for (const h of record.federal_holiday_closures ?? []) {
    if (isPublished(h.date)) { off.add(h.date); names.set(h.date, h.name); }
  }
  for (const d of record.other_no_school_days ?? []) {
    if (isPublished(d.date)) { off.add(d.date); if (!names.has(d.date)) names.set(d.date, d.name); }
  }
  for (const date of record.teacher_workdays_no_students ?? []) {
    if (isPublished(date)) off.add(date);
  }

  const isOff = (date: string) => off.has(date) || !isWeekday(date);
  const inBreak = (date: string) => breakRanges.some((b) => date >= b.start && date <= b.end);

  const results: LongWeekend[] = [];
  const seen = new Set<string>();
  for (const date of [...off].sort()) {
    if (!isWeekday(date) || inBreak(date)) continue;
    // Expand to the maximal run of off days containing this closure.
    let start = date;
    while (isOff(addDays(start, -1))) start = addDays(start, -1);
    let end = date;
    while (isOff(addDays(end, 1))) end = addDays(end, 1);
    const days = diffDays(start, end) + 1;
    if (days < 3) continue;
    // Must actually include a weekend, and must not swallow a named break.
    let hasWeekend = false;
    let touchesBreak = false;
    let label: string | null = null;
    for (let d = start; d <= end; d = addDays(d, 1)) {
      if (!isWeekday(d)) hasWeekend = true;
      if (inBreak(d)) touchesBreak = true;
      if (!label && names.has(d)) label = names.get(d)!;
    }
    if (!hasWeekend || touchesBreak) continue;
    const key = `${start}:${end}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ start, end, days, label });
  }
  return results.sort((a, b) => (a.start < b.start ? -1 : 1));
}

/* ---------------- D4: same-state neighbors ---------------- */

export interface NeighborRow {
  district: District;
  record: YearRecord;
  isSelf: boolean;
}

/**
 * Same-state districts sorted by spring-break start (unpublished last),
 * windowed around the district itself when the state has many districts.
 */
export function neighborWindow(
  self: District,
  peers: { district: District; record: YearRecord }[],
  cap = 10,
): NeighborRow[] {
  const sorted = [...peers].sort((a, b) => {
    const sa = a.record.spring_break.start;
    const sb = b.record.spring_break.start;
    if (isPublished(sa) && isPublished(sb) && sa !== sb) return sa < sb ? -1 : 1;
    if (isPublished(sa) !== isPublished(sb)) return isPublished(sa) ? -1 : 1;
    return a.district.short_name.localeCompare(b.district.short_name);
  });
  let window = sorted;
  if (sorted.length > cap) {
    const idx = Math.max(0, sorted.findIndex((r) => r.district.slug === self.slug));
    let from = Math.min(Math.max(0, idx - Math.floor(cap / 2)), sorted.length - cap);
    window = sorted.slice(from, from + cap);
  }
  return window.map((r) => ({ ...r, isSelf: r.district.slug === self.slug }));
}

/* ---------------- D8: variant explainer ---------------- */

export interface VariantExplainer {
  kind: 'year-round' | 'four-day' | 'grade-band' | 'modified' | 'multi-track';
  heading: string;
  text: string;
}

/**
 * Authored explainer only where the calendar variant is non-trivial.
 * Standard/traditional calendars return null (no boilerplate).
 */
export function variantExplainer(record: YearRecord): VariantExplainer | null {
  const variant = record.calendar_variant ?? '';
  const applies = record.applies_to ?? '';
  const hay = `${variant} ${applies}`.toLowerCase();
  const vhay = variant.toLowerCase();
  // "Standard calendar (separate year-round calendar excluded)" describes
  // the standard calendar — the excluded variant must not relabel the page.
  const excludedVariant =
    /^(standard|traditional|regular)/.test(vhay) &&
    (/excluded/.test(vhay) || /\([^)]*(separate|excluded|year-round|four-day|modified)/.test(vhay));
  const specifics = `This page shows the ${variant.charAt(0).toLowerCase() + variant.slice(1)}; it applies to: ${applies}`;
  if (/five-day|5-day/.test(hay) && /four-day|4-day/.test(hay)) {
    return {
      kind: 'four-day',
      heading: 'Five-day and four-day calendars',
      text: `This district runs both five-day and four-day school calendars. The dates above are the standard five-day calendar — four-day schools in the district follow a different schedule with one weekday regularly off. ${specifics} Confirm which calendar your school follows before planning around these dates.`,
    };
  }
  if (!excludedVariant && /four-day|4-day/.test(vhay)) {
    return {
      kind: 'four-day',
      heading: 'Four-day school week',
      text: `This district runs a four-day school week on this calendar, so one weekday each week is regularly not a school day and daily hours are typically longer. Break dates above already reflect that schedule. ${specifics} Confirm which weekday is off and the daily bell times with the district, since they decide childcare and transport.`,
    };
  }
  if (!excludedVariant && /multi-track|multiple tracks|tracks [a-d]/.test(vhay)) {
    return {
      kind: 'multi-track',
      heading: 'Multi-track calendar',
      text: `This district staggers students across multiple tracks, and each track's breaks fall on different weeks. The dates above are for the track named here — a sibling on another track may be in school during this break. ${specifics}`,
    };
  }
  if (!excludedVariant && /year-round/.test(vhay)) {
    return {
      kind: 'year-round',
      heading: 'Year-round calendar',
      text: `This is a year-round calendar: breaks are spread through the year as shorter intersessions instead of one long summer break, so first/last days and break weeks differ from traditional-calendar districts nearby. ${specifics}`,
    };
  }
  if (!excludedVariant && /modified/.test(vhay)) {
    return {
      kind: 'modified',
      heading: 'Modified calendar',
      text: `This district uses a modified calendar, which redistributes some break days through the year compared with a traditional schedule. Compare the break lengths above with neighboring districts before assuming weeks line up. ${specifics}`,
    };
  }
  if (
    /(elementary|middle|high school|grade)/.test(hay) &&
    /(separate|differ|different|varies|by level|grade-band|band)/.test(hay)
  ) {
    return {
      kind: 'grade-band',
      heading: 'Calendars differ by grade level',
      text: `This district publishes separate calendars by grade level. Core breaks usually align, but first/last days, workdays, and early-release days can differ between elementary, middle, and high school. ${specifics} If your child is in a different level, confirm their exact dates on the district calendar page linked below.`,
    };
  }
  return null;
}

/* ---------------- S2/H: median + regions ---------------- */

/** Median published date (lower median for even counts — always a real district date). */
export function medianDate(values: (string | null | undefined)[]): string | null {
  const published = values.filter(isPublished).sort();
  if (!published.length) return null;
  return published[Math.floor((published.length - 1) / 2)];
}

/** Census regions by state code. */
export const REGIONS: Record<string, string> = {
  CT: 'Northeast', ME: 'Northeast', MA: 'Northeast', NH: 'Northeast', RI: 'Northeast', VT: 'Northeast',
  NJ: 'Northeast', NY: 'Northeast', PA: 'Northeast',
  IL: 'Midwest', IN: 'Midwest', MI: 'Midwest', OH: 'Midwest', WI: 'Midwest',
  IA: 'Midwest', KS: 'Midwest', MN: 'Midwest', MO: 'Midwest', NE: 'Midwest', ND: 'Midwest', SD: 'Midwest',
  DE: 'South', DC: 'South', FL: 'South', GA: 'South', MD: 'South', NC: 'South', SC: 'South',
  VA: 'South', WV: 'South', AL: 'South', KY: 'South', MS: 'South', TN: 'South',
  AR: 'South', LA: 'South', OK: 'South', TX: 'South',
  AZ: 'West', CO: 'West', ID: 'West', MT: 'West', NV: 'West', NM: 'West', UT: 'West', WY: 'West',
  AK: 'West', CA: 'West', HI: 'West', OR: 'West', WA: 'West',
};

export const REGION_ORDER = ['Northeast', 'Midwest', 'South', 'West'];

/** Range label for timeline rows: "Dec 21, 2026 – Jan 1, 2027" / single date. */
export function timelineDateLabel(entry: TimelineEntry): string {
  if (entry.date === entry.end) return formatDateShort(entry.date);
  return formatRange(entry.date, entry.end) ?? formatDateShort(entry.date);
}

export { weekday };
