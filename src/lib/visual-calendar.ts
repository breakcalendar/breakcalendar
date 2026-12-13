// Visual 12-month calendar generation (Aziz, 2026-12-14): color-coded
// month grids for the school year, generated purely from the dataset
// record — the same dates the district page tables already publish,
// rendered like the official district PDF calendars families are used to.
//
// Day-kind priority when marks overlap (highest wins the color; every
// label is kept for the tooltip / screen-reader text):
//   break > holiday closure > other no-school > teacher workday
//   > early release > make-up contingency.
// First/last day markers overlay whatever kind the day already has.
// Make-up contingency days are school days unless the district activates
// them, so they render hatched/outlined, never as a solid "day off".

import { addDays, formatDateShort, isPublished, parseISO, weekday } from './dates.ts';
import type { BreakRange, YearRecord } from './types.ts';

export type DayKind =
  | 'fall'
  | 'thanksgiving'
  | 'winter'
  | 'spring'
  | 'additional'
  | 'holiday'
  | 'no-school'
  | 'workday'
  | 'early-release'
  | 'contingency';

export interface DayMark {
  kind: DayKind;
  /** Every label applying to the day, highest priority first. */
  labels: string[];
}

export interface CalendarCell {
  /** ISO date, or null for padding cells outside the month. */
  iso: string | null;
  day: number | null;
  mark: DayMark | null;
  firstDay: boolean;
  lastDay: boolean;
  weekend: boolean;
  /** False before the first / after the last student day (summer). */
  inSession: boolean;
}

export interface CalendarMonth {
  /** "August 2026" */
  label: string;
  year: number;
  month: number; // 0-11
  /** Weeks of 7 cells, Sunday first. */
  weeks: CalendarCell[][];
}

export interface LegendItem {
  kind: DayKind | 'first-day' | 'last-day';
  label: string;
}

export interface VisualCalendar {
  months: CalendarMonth[];
  legend: LegendItem[];
}

const PRIORITY: Record<DayKind, number> = {
  fall: 50,
  thanksgiving: 50,
  winter: 50,
  spring: 50,
  additional: 50,
  holiday: 40,
  'no-school': 35,
  workday: 30,
  'early-release': 20,
  contingency: 10,
};

const LEGEND_LABELS: Record<DayKind, string> = {
  fall: 'Fall break',
  thanksgiving: 'Thanksgiving break',
  winter: 'Winter break',
  spring: 'Spring break',
  additional: 'Additional break',
  holiday: 'Holiday closure',
  'no-school': 'No school',
  workday: 'Teacher workday (no students)',
  'early-release': 'Early release',
  contingency: 'Make-up contingency (school in session unless activated)',
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Start calendar year for a school-year label: "2026-27" -> 2026. */
export function schoolYearStartYear(yearLabel: string): number {
  const m = /^(\d{4})/.exec(yearLabel);
  if (!m) throw new Error(`Invalid school year label: ${yearLabel}`);
  return Number(m[1]);
}

/** Collect every day mark from a record, deduped by priority. */
export function dayMarks(record: YearRecord): Map<string, DayMark> {
  const marks = new Map<string, { kind: DayKind; labels: { text: string; priority: number }[] }>();
  const add = (iso: string, kind: DayKind, label: string) => {
    if (!isPublished(iso)) return;
    const existing = marks.get(iso);
    if (!existing) {
      marks.set(iso, { kind, labels: [{ text: label, priority: PRIORITY[kind] }] });
      return;
    }
    if (PRIORITY[kind] > PRIORITY[existing.kind]) existing.kind = kind;
    if (!existing.labels.some((l) => l.text === label)) {
      existing.labels.push({ text: label, priority: PRIORITY[kind] });
    }
  };
  const addRange = (kind: DayKind, label: string, range: BreakRange | null | undefined) => {
    if (!range || !isPublished(range.start) || !isPublished(range.end)) return;
    if (range.end < range.start) return;
    // Break ranges are first–last weekday out; color every calendar day
    // inside the range (including the weekend between), like district
    // PDFs. Adjacent weekends outside the range stay unmarked.
    for (let iso = range.start; iso <= range.end; iso = addDays(iso, 1)) {
      add(iso, kind, label);
    }
  };

  addRange('fall', 'Fall break', record.fall_break);
  addRange('thanksgiving', 'Thanksgiving break', record.thanksgiving_break);
  addRange('winter', 'Winter break', record.winter_break);
  for (const extra of record.additional_breaks ?? []) addRange('additional', extra.name, extra);
  addRange('spring', 'Spring break', record.spring_break);

  for (const h of record.federal_holiday_closures ?? []) add(h.date, 'holiday', `${h.name} (holiday closure)`);
  for (const d of record.other_no_school_days ?? []) add(d.date, 'no-school', d.name);
  for (const date of record.teacher_workdays_no_students ?? []) add(date, 'workday', 'Teacher workday (no students)');
  for (const date of record.early_release_days ?? []) add(date, 'early-release', 'Early release');
  for (const m of record.makeup_contingency_days ?? []) {
    add(m.date, 'contingency', 'Make-up contingency day (school in session unless the district activates it)');
  }

  const out = new Map<string, DayMark>();
  for (const [iso, mark] of marks) {
    const labels = [...mark.labels]
      .sort((a, b) => b.priority - a.priority)
      .map((l) => l.text);
    out.set(iso, { kind: mark.kind, labels });
  }
  return out;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/**
 * Build the 12 month grids for a school year (August–July) plus the
 * legend of kinds actually present in the record.
 */
export function buildVisualCalendar(record: YearRecord, yearLabel: string): VisualCalendar {
  const startYear = schoolYearStartYear(yearLabel);
  const marks = dayMarks(record);
  const first = isPublished(record.first_day_students) ? record.first_day_students : null;
  const last = isPublished(record.last_day_students) ? record.last_day_students : null;

  const months: CalendarMonth[] = [];
  for (let i = 0; i < 12; i++) {
    const month = (7 + i) % 12; // August first
    const year = startYear + Math.floor((7 + i) / 12);
    const total = daysInMonth(year, month);
    const firstIso = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const lead = weekday(firstIso); // Sunday-first padding
    const cells: CalendarCell[] = [];
    for (let p = 0; p < lead; p++) {
      cells.push({ iso: null, day: null, mark: null, firstDay: false, lastDay: false, weekend: false, inSession: false });
    }
    for (let day = 1; day <= total; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const wd = weekday(iso);
      cells.push({
        iso,
        day,
        mark: marks.get(iso) ?? null,
        firstDay: iso === first,
        lastDay: iso === last,
        weekend: wd === 0 || wd === 6,
        inSession: (!first || iso >= first) && (!last || iso <= last),
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, day: null, mark: null, firstDay: false, lastDay: false, weekend: false, inSession: false });
    }
    const weeks: CalendarCell[][] = [];
    for (let w = 0; w < cells.length; w += 7) weeks.push(cells.slice(w, w + 7));
    months.push({ label: `${MONTH_NAMES[month]} ${year}`, year, month, weeks });
  }

  const present = new Set<DayKind>();
  for (const month of months) {
    for (const week of month.weeks) {
      for (const cell of week) if (cell.mark) present.add(cell.mark.kind);
    }
  }
  const legend: LegendItem[] = [];
  if (first) legend.push({ kind: 'first-day', label: `First day (${formatDateShort(first)})` });
  if (last) legend.push({ kind: 'last-day', label: `Last day (${formatDateShort(last)})` });
  const order: DayKind[] = [
    'fall', 'thanksgiving', 'winter', 'additional', 'spring',
    'holiday', 'no-school', 'workday', 'early-release', 'contingency',
  ];
  for (const kind of order) {
    if (present.has(kind)) legend.push({ kind, label: LEGEND_LABELS[kind] });
  }

  return { months, legend };
}

/** Tooltip / screen-reader text for a cell, or null for plain days. */
export function cellLabel(cell: CalendarCell): string | null {
  if (!cell.iso) return null;
  const parts: string[] = [];
  if (cell.firstDay) parts.push('First day of school');
  if (cell.lastDay) parts.push('Last day of school');
  if (cell.mark) parts.push(...cell.mark.labels);
  if (parts.length === 0) return null;
  return `${formatDateShort(cell.iso)} — ${parts.join('; ')}`;
}

/** Sanity helper for tests: ISO validity of a generated cell. */
export function isValidCellIso(iso: string): boolean {
  try {
    parseISO(iso);
    return true;
  } catch {
    return false;
  }
}
