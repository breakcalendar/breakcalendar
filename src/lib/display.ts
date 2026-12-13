// Shared display helpers so district, state, hub, print, and compare views
// always describe the same record the same way.

import { formatDate, formatDateShort, formatRange, isPublished } from './dates.ts';
import type { BreakRange, YearRecord } from './types.ts';

export const NOT_PUBLISHED = 'Not yet published';

export function dateLabel(value: string | null | undefined): string {
  return isPublished(value) ? formatDate(value) : NOT_PUBLISHED;
}

export function dateLabelShort(value: string | null | undefined): string {
  return isPublished(value) ? formatDateShort(value) : NOT_PUBLISHED;
}

/** "Mar 15–19, 2027" or "Not yet published". Null range (no such break) → null. */
export function rangeLabel(range: BreakRange | null | undefined): string | null {
  if (!range) return null;
  return formatRange(range.start, range.end) ?? NOT_PUBLISHED;
}

export function returnLabel(range: BreakRange | null | undefined): string | null {
  if (!range || !isPublished(range.students_return)) return null;
  return formatDate(range.students_return);
}

export interface KeyDateRow {
  label: string;
  value: string;
  note?: string;
}

/** Full key-date table rows for a year record, in calendar order. */
export function keyDateRows(record: YearRecord): KeyDateRow[] {
  const rows: KeyDateRow[] = [];
  const pushRange = (label: string, range: BreakRange | null | undefined, noneLabel?: string) => {
    if (!range) {
      if (noneLabel) rows.push({ label, value: noneLabel });
      return;
    }
    const value = rangeLabel(range) ?? NOT_PUBLISHED;
    const ret = returnLabel(range);
    rows.push({
      label,
      value: ret ? `${value} · students return ${ret}` : value,
      note: range.note || undefined,
    });
  };

  rows.push({ label: 'First day of school (students)', value: dateLabel(record.first_day_students) });
  pushRange('Fall break', record.fall_break, 'No fall break on this calendar');
  pushRange('Thanksgiving break', record.thanksgiving_break);
  pushRange('Winter break', record.winter_break);
  for (const extra of record.additional_breaks ?? []) {
    pushRange(extra.name, extra);
  }
  pushRange('Spring break', record.spring_break);
  rows.push({ label: 'Last day of school (students)', value: dateLabel(record.last_day_students) });

  const closures = [...(record.federal_holiday_closures ?? []), ...(record.other_no_school_days ?? [])].sort(
    (a, b) => (a.date < b.date ? -1 : 1),
  );
  if (closures.length) {
    rows.push({
      label: 'Holiday & other no-school days',
      value: closures.map((c) => `${c.name}: ${formatDateShort(c.date)}`).join(' · '),
    });
  }
  if (record.teacher_workdays_no_students?.length) {
    rows.push({
      label: 'Teacher workdays (no school for students)',
      value: [...record.teacher_workdays_no_students].sort().map(formatDateShort).join(' · '),
    });
  }
  if (record.early_release_days?.length || record.early_release_note) {
    const parts: string[] = [];
    if (record.early_release_days?.length) {
      parts.push([...record.early_release_days].sort().map(formatDateShort).join(' · '));
    }
    if (record.early_release_note) parts.push(record.early_release_note);
    rows.push({ label: 'Early release', value: parts.join(' — ') });
  }
  if (record.makeup_contingency_days?.length) {
    rows.push({
      label: 'Weather make-up contingency days (school IS in session unless a closure must be made up)',
      value: record.makeup_contingency_days
        .map((m) => `${formatDateShort(m.date)} — ${m.note}`)
        .join(' · '),
    });
  }
  if (record.instructional_days_total) {
    rows.push({ label: 'Instructional days (district total)', value: String(record.instructional_days_total) });
  }
  return rows;
}
