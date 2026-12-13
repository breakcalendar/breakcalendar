// Countdown logic (BUILD-PLAN §6). Pure and timezone-safe: callers pass the
// visitor's local calendar date as ISO; all math is date-only UTC.

import { addDays, diffDays, isPublished } from './dates.ts';
import type { YearRecord } from './types.ts';

export interface CalendarEvent {
  key: string;
  label: string;
  start: string; // ISO
  end: string; // ISO, inclusive
  studentsReturn: string | null;
  kind: 'break' | 'no-school' | 'first-day' | 'last-day' | 'workday';
}

function rangeEvent(
  key: string,
  label: string,
  range: { start: string; end: string; students_return?: string | null } | null | undefined,
  kind: CalendarEvent['kind'],
): CalendarEvent | null {
  if (!range || !isPublished(range.start) || !isPublished(range.end)) return null;
  return {
    key,
    label,
    start: range.start,
    end: range.end,
    studentsReturn: isPublished(range.students_return) ? range.students_return : null,
    kind,
  };
}

/** All published events for a year record, sorted by start date. */
export function districtEvents(record: YearRecord): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  if (isPublished(record.first_day_students)) {
    events.push({
      key: 'first-day',
      label: 'First day of school',
      start: record.first_day_students,
      end: record.first_day_students,
      studentsReturn: null,
      kind: 'first-day',
    });
  }
  const breaks: (CalendarEvent | null)[] = [
    rangeEvent('fall-break', 'Fall break', record.fall_break, 'break'),
    rangeEvent('thanksgiving-break', 'Thanksgiving break', record.thanksgiving_break, 'break'),
    rangeEvent('winter-break', 'Winter break', record.winter_break, 'break'),
    rangeEvent('spring-break', 'Spring break', record.spring_break, 'break'),
  ];
  for (const b of breaks) if (b) events.push(b);
  for (const extra of record.additional_breaks ?? []) {
    const ev = rangeEvent(`additional-${extra.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, extra.name, extra, 'break');
    if (ev) events.push(ev);
  }
  for (const h of record.federal_holiday_closures ?? []) {
    if (isPublished(h.date)) {
      events.push({ key: `holiday-${h.date}-${h.name}`, label: `${h.name} (no school)`, start: h.date, end: h.date, studentsReturn: null, kind: 'no-school' });
    }
  }
  for (const d of record.other_no_school_days ?? []) {
    if (isPublished(d.date)) {
      events.push({ key: `no-school-${d.date}-${d.name}`, label: `${d.name} (no school)`, start: d.date, end: d.date, studentsReturn: null, kind: 'no-school' });
    }
  }
  for (const date of record.teacher_workdays_no_students ?? []) {
    if (isPublished(date)) {
      events.push({ key: `workday-${date}`, label: 'Teacher workday (no school for students)', start: date, end: date, studentsReturn: null, kind: 'workday' });
    }
  }
  if (isPublished(record.last_day_students)) {
    events.push({
      key: 'last-day',
      label: 'Last day of school',
      start: record.last_day_students,
      end: record.last_day_students,
      studentsReturn: null,
      kind: 'last-day',
    });
  }
  // Dedupe identical key+start (e.g. a holiday inside a break range is kept
  // only as part of the break for countdown purposes when fully contained).
  const deduped = events.filter((ev, i) => events.findIndex((o) => o.key === ev.key && o.start === ev.start) === i);
  const contained = deduped.filter(
    (ev) =>
      ev.kind === 'break' ||
      ev.kind === 'first-day' ||
      ev.kind === 'last-day' ||
      !deduped.some((b) => b.kind === 'break' && ev.start >= b.start && ev.end <= b.end),
  );
  return contained.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : a.label < b.label ? -1 : 1));
}

export type CountdownState =
  | { status: 'before'; event: CalendarEvent; daysUntil: number }
  | { status: 'during'; event: CalendarEvent; daysUntilReturn: number | null }
  | { status: 'after'; lastEvent: CalendarEvent | null }
  | { status: 'none' };

/**
 * Next break / no-school event relative to `todayIso`.
 * First/last day are milestones, not breaks, so they are not countdown
 * targets unless nothing else exists before them... they are excluded:
 * the countdown answers "when is the next break or day off".
 */
export function nextBreak(events: CalendarEvent[], todayIso: string): CountdownState {
  const targets = events.filter((e) => e.kind === 'break' || e.kind === 'no-school' || e.kind === 'workday');
  if (targets.length === 0) return { status: 'none' };
  for (const ev of targets) {
    if (todayIso < ev.start) {
      return { status: 'before', event: ev, daysUntil: diffDays(todayIso, ev.start) };
    }
    if (todayIso >= ev.start && todayIso <= ev.end) {
      const returnDate = ev.studentsReturn ?? addDays(ev.end, 1);
      return { status: 'during', event: ev, daysUntilReturn: diffDays(todayIso, returnDate) };
    }
  }
  return { status: 'after', lastEvent: targets[targets.length - 1] };
}

/** Human countdown sentence fragment, e.g. "in 12 days", "tomorrow", "today". */
export function daysLabel(days: number): string {
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}
