import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVisualCalendar,
  cellLabel,
  dayMarks,
  schoolYearStartYear,
} from '../src/lib/visual-calendar.ts';
import type { YearRecord } from '../src/lib/types.ts';

function record(partial: Partial<YearRecord>): YearRecord {
  return {
    calendar_variant: 'Standard student calendar',
    applies_to: 'All students',
    source_landing_url: 'https://example.org/calendar',
    source_file_url: 'https://example.org/calendar.pdf',
    source_type: 'PDF',
    checked_on: '2026-12-13',
    first_day_students: '2026-08-10',
    last_day_students: '2027-05-28',
    thanksgiving_break: { start: '2026-11-25', end: '2026-11-27' },
    winter_break: { start: '2026-12-21', end: '2027-01-01', students_return: '2027-01-05' },
    spring_break: { start: '2027-03-08', end: '2027-03-12' },
    fall_break: null,
    ...partial,
  };
}

function cell(cal: ReturnType<typeof buildVisualCalendar>, iso: string) {
  for (const month of cal.months) {
    for (const week of month.weeks) {
      for (const c of week) if (c.iso === iso) return c;
    }
  }
  return undefined;
}

test('schoolYearStartYear parses the label', () => {
  assert.equal(schoolYearStartYear('2026-27'), 2026);
  assert.throws(() => schoolYearStartYear('nope'));
});

test('12 months August to July, Sunday-first alignment', () => {
  const cal = buildVisualCalendar(record({}), '2026-27');
  assert.equal(cal.months.length, 12);
  assert.equal(cal.months[0].label, 'August 2026');
  assert.equal(cal.months[11].label, 'July 2027');
  // Aug 1, 2026 is a Saturday -> 6 leading padding cells, day 1 in Sat column.
  const aug = cal.months[0];
  assert.deepEqual(aug.weeks[0].slice(0, 6).map((c) => c.iso), [null, null, null, null, null, null]);
  assert.equal(aug.weeks[0][6].iso, '2026-08-01');
  assert.equal(aug.weeks[0][6].weekend, true);
  // Every week is exactly 7 cells; every month covers its full day count.
  for (const month of cal.months) {
    for (const week of month.weeks) assert.equal(week.length, 7);
    const days = month.weeks.flat().filter((c) => c.iso).length;
    const expected = new Date(Date.UTC(month.year, month.month + 1, 0)).getUTCDate();
    assert.equal(days, expected, month.label);
  }
});

test('February 2027 is not a leap month (28 days)', () => {
  const cal = buildVisualCalendar(record({}), '2026-27');
  const feb = cal.months.find((m) => m.label === 'February 2027')!;
  assert.equal(feb.weeks.flat().filter((c) => c.iso).length, 28);
  assert.equal(cell(cal, '2027-02-28')?.day, 28);
  assert.equal(cell(cal, '2027-02-29'), undefined);
});

test('winter break spanning the year boundary marks both months incl. inner weekend', () => {
  const cal = buildVisualCalendar(record({}), '2026-27');
  assert.equal(cell(cal, '2026-12-21')?.mark?.kind, 'winter');
  assert.equal(cell(cal, '2026-12-26')?.mark?.kind, 'winter'); // Saturday inside range
  assert.equal(cell(cal, '2026-12-27')?.mark?.kind, 'winter'); // Sunday inside range
  assert.equal(cell(cal, '2027-01-01')?.mark?.kind, 'winter');
  assert.equal(cell(cal, '2026-12-20')?.mark, null); // adjacent weekend not padded in
  assert.equal(cell(cal, '2027-01-02')?.mark, null);
});

test('priority dedupe: break > holiday > workday > early release > contingency', () => {
  const marks = dayMarks(record({
    federal_holiday_closures: [
      { name: 'Christmas Day', date: '2026-12-25' }, // inside winter break
      { name: 'Labor Day', date: '2026-09-07' },
      { name: 'Presidents Day', date: '2027-02-15' },
    ],
    teacher_workdays_no_students: ['2026-09-07', '2026-10-09'],
    early_release_days: ['2026-10-09', '2026-11-24'],
    makeup_contingency_days: [
      { date: '2027-02-15', note: 'May convert' },
      { date: '2027-03-29', note: 'Snow day reserve' },
    ],
  }));
  // Holiday inside a break: break color wins, both labels kept.
  assert.equal(marks.get('2026-12-25')?.kind, 'winter');
  assert.deepEqual(marks.get('2026-12-25')?.labels, ['Winter break', 'Christmas Day (holiday closure)']);
  // Holiday beats workday on the same date.
  assert.equal(marks.get('2026-09-07')?.kind, 'holiday');
  // Workday beats early release.
  assert.equal(marks.get('2026-10-09')?.kind, 'workday');
  assert.equal(marks.get('2026-11-24')?.kind, 'early-release');
  // Holiday beats contingency, contingency label retained.
  assert.equal(marks.get('2027-02-15')?.kind, 'holiday');
  assert.match(marks.get('2027-02-15')!.labels.join(';'), /Make-up contingency/);
  // Pure contingency day keeps its own kind.
  assert.equal(marks.get('2027-03-29')?.kind, 'contingency');
});

test('additional breaks use their own name; fall break kind distinct', () => {
  const marks = dayMarks(record({
    fall_break: { start: '2026-10-12', end: '2026-10-16' },
    additional_breaks: [{ name: 'Mid-Winter Break', start: '2027-02-15', end: '2027-02-19' }],
  }));
  assert.equal(marks.get('2026-10-14')?.kind, 'fall');
  assert.equal(marks.get('2027-02-17')?.kind, 'additional');
  assert.deepEqual(marks.get('2027-02-17')?.labels, ['Mid-Winter Break']);
});

test('unpublished fields render unmarked; first/last overlay + summer muting', () => {
  const cal = buildVisualCalendar(record({
    spring_break: { start: 'unpublished', end: 'unpublished' },
  }), '2026-27');
  assert.equal(cell(cal, '2027-03-10')?.mark, null);
  assert.ok(!cal.legend.some((l) => l.kind === 'spring'));
  const first = cell(cal, '2026-08-10')!;
  assert.equal(first.firstDay, true);
  assert.match(cellLabel(first)!, /First day of school/);
  const last = cell(cal, '2027-05-28')!;
  assert.equal(last.lastDay, true);
  // Summer days before/after the student year are out of session.
  assert.equal(cell(cal, '2026-08-03')?.inSession, false);
  assert.equal(cell(cal, '2027-06-15')?.inSession, false);
  assert.equal(cell(cal, '2026-09-15')?.inSession, true);
  assert.equal(cellLabel(cell(cal, '2026-09-15')!), null);
});

test('legend lists only kinds present, first/last first', () => {
  const cal = buildVisualCalendar(record({
    teacher_workdays_no_students: ['2026-10-09'],
    makeup_contingency_days: [{ date: '2027-03-29', note: 'reserve' }],
  }), '2026-27');
  assert.deepEqual(cal.legend.map((l) => l.kind), [
    'first-day', 'last-day', 'thanksgiving', 'winter', 'spring', 'workday', 'contingency',
  ]);
  assert.match(cal.legend.at(-1)!.label, /school in session unless activated/);
});
