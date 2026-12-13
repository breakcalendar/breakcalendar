import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  breakLength,
  breakLengthLabel,
  compareBreak,
  groupTimelineByMonth,
  longWeekends,
  medianDate,
  neighborWindow,
  noSchoolTimeline,
  variantExplainer,
  weekDelta,
  weekDeltaLabel,
  yearSpan,
} from '../src/lib/enrich.ts';
import { summarizeBreakWeeks } from '../src/lib/aggregate.ts';
import type { District, YearRecord } from '../src/lib/types.ts';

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

test('breakLength counts calendar days and weekdays across weekends', () => {
  // Mon Dec 21 2026 – Fri Jan 1 2027: 12 calendar days, 10 weekdays.
  assert.deepEqual(breakLength({ start: '2026-12-21', end: '2027-01-01' }), { calendarDays: 12, weekdays: 10 });
  // Mon–Fri single week.
  assert.deepEqual(breakLength({ start: '2027-03-08', end: '2027-03-12' }), { calendarDays: 5, weekdays: 5 });
  // Wed–Fri Thanksgiving.
  assert.deepEqual(breakLength({ start: '2026-11-25', end: '2026-11-27' }), { calendarDays: 3, weekdays: 3 });
  // Range spanning one weekend: Fri–Mon.
  assert.deepEqual(breakLength({ start: '2027-03-12', end: '2027-03-15' }), { calendarDays: 4, weekdays: 2 });
  assert.equal(breakLength({ start: 'unpublished', end: 'unpublished' }), null);
  assert.equal(breakLength(null), null);
  assert.equal(breakLength({ start: '2027-03-12', end: '2027-03-08' }), null);
  assert.equal(breakLengthLabel({ calendarDays: 12, weekdays: 10 }), '12 calendar days, 10 weekdays off');
  assert.equal(breakLengthLabel({ calendarDays: 5, weekdays: 5 }), '5 weekdays off');
  assert.equal(breakLengthLabel({ calendarDays: 1, weekdays: 1 }), '1 weekday off');
});

test('yearSpan inclusive days; instructional total only where stated', () => {
  const span = yearSpan(record({ instructional_days_total: 178 }));
  assert.equal(span?.calendarDays, 292); // Aug 10 2026 – May 28 2027 inclusive
  assert.equal(span?.instructionalDays, 178);
  assert.equal(yearSpan(record({}))?.instructionalDays, null);
  assert.equal(yearSpan(record({ first_day_students: 'unpublished' })), null);
});

test('weekDelta and labels', () => {
  assert.equal(weekDelta('2027-03-08', '2027-03-15'), -1);
  assert.equal(weekDelta('2027-03-10', '2027-03-15'), -1); // Wed of Mar 8 week
  assert.equal(weekDelta('2027-03-22', '2027-03-22'), 0);
  assert.equal(weekDelta('2027-04-05', '2027-03-22'), 2);
  assert.equal(weekDeltaLabel(0), 'the same week as');
  assert.equal(weekDeltaLabel(-1), 'one week earlier than');
  assert.equal(weekDeltaLabel(2), '2 weeks later than');
});

test('compareBreak carries denominators and suppresses thin states', () => {
  const tx = summarizeBreakWeeks(['2027-03-15', '2027-03-15', '2027-03-15', '2027-03-08']);
  const nat = summarizeBreakWeeks(['2027-03-22', '2027-03-22', '2027-03-22', '2027-03-15']);
  const c = compareBreak('2027-03-08', tx, nat, 'Texas');
  assert.match(c.stateClause!, /one week earlier than the most common Texas week \(week of Mar 15, 2027, 3 of 4 covered districts\)/);
  assert.match(c.nationalClause!, /2 weeks earlier than the most common national week/);
  const thin = summarizeBreakWeeks(['2027-03-15', '2027-03-22']);
  assert.equal(compareBreak('2027-03-08', thin, nat, 'Vermont').stateClause, null);
  assert.equal(compareBreak('unpublished', tx, nat, 'Texas').stateClause, null);
});

test('noSchoolTimeline merges, dedupes inside breaks, labels contingency', () => {
  const r = record({
    federal_holiday_closures: [
      { name: 'Labor Day', date: '2026-09-07' },
      { name: 'Christmas Day', date: '2026-12-25' }, // inside winter break -> dropped
      { name: 'MLK Day', date: '2027-01-18' },
    ],
    teacher_workdays_no_students: ['2027-01-04'],
    early_release_days: ['2026-12-18'],
    makeup_contingency_days: [{ date: '2027-02-15', note: 'Snow make-up if needed' }],
    additional_breaks: [{ name: 'February break', start: '2027-02-16', end: '2027-02-19' }],
  });
  const t = noSchoolTimeline(r);
  const labels = t.map((e) => `${e.date}:${e.kind}:${e.label}`);
  assert.ok(labels.includes('2026-09-07:holiday:Labor Day'));
  assert.ok(!labels.some((l) => l.includes('Christmas Day')));
  assert.ok(labels.includes('2027-01-04:workday:Teacher workday'));
  assert.ok(labels.includes('2026-12-18:early-release:Early release'));
  assert.ok(labels.includes('2027-02-15:contingency:Weather make-up contingency day'));
  assert.ok(labels.includes('2027-02-16:break:February break'));
  // Chronological
  const dates = t.map((e) => e.date);
  assert.deepEqual(dates, [...dates].sort());
  const months = groupTimelineByMonth(t);
  assert.equal(months[0].month, 'September 2026');
});

test('longWeekends finds Fri/Mon closures, excludes breaks and early release', () => {
  const r = record({
    federal_holiday_closures: [
      { name: 'Labor Day', date: '2026-09-07' }, // Monday -> Sep 5-7
      { name: 'MLK Day', date: '2027-01-18' }, // Monday -> Jan 16-18
      { name: 'Presidents Day', date: '2027-02-15' }, // Monday -> Feb 13-15
    ],
    teacher_workdays_no_students: ['2026-10-09'], // Friday -> Oct 9-11
    early_release_days: ['2026-10-16'], // Friday early release: NOT a day off
  });
  const lw = longWeekends(r);
  assert.deepEqual(
    lw.map((w) => [w.start, w.end, w.days, w.label]),
    [
      ['2026-09-05', '2026-09-07', 3, 'Labor Day'],
      ['2026-10-09', '2026-10-11', 3, null],
      ['2027-01-16', '2027-01-18', 3, 'MLK Day'],
      ['2027-02-13', '2027-02-15', 3, 'Presidents Day'],
    ],
  );
  // Thanksgiving Wed-Fri next to weekend is a break, not a long weekend.
  assert.ok(!lw.some((w) => w.start.startsWith('2026-11')));
});

test('longWeekends Thu-Fri closure makes 4 days', () => {
  const r = record({
    thanksgiving_break: { start: 'unpublished', end: 'unpublished' },
    other_no_school_days: [
      { name: 'Conference day', date: '2026-10-08' }, // Thursday
      { name: 'Conference day', date: '2026-10-09' }, // Friday
    ],
  });
  const lw = longWeekends(r);
  assert.deepEqual(lw.map((w) => [w.start, w.end, w.days]), [['2026-10-08', '2026-10-11', 4]]);
});

test('neighborWindow sorts by spring start and windows around self', () => {
  const mk = (name: string, spring: string): { district: District; record: YearRecord } => ({
    district: {
      district_name: name, short_name: name, state: 'TX', city: 'X', slug: name.toLowerCase(),
      official_website: 'https://example.org', years: {},
    },
    record: record({ spring_break: { start: spring, end: spring } }),
  });
  const peers = Array.from({ length: 20 }, (_, i) =>
    mk(`D${String(i).padStart(2, '0')}`, `2027-03-${String(1 + i).padStart(2, '0')}`));
  const self = peers[15].district;
  const w = neighborWindow(self, peers, 10);
  assert.equal(w.length, 10);
  assert.ok(w.some((r) => r.isSelf));
  const starts = w.map((r) => r.record.spring_break.start);
  assert.deepEqual(starts, [...starts].sort());
  // Small state: all peers, unpublished last.
  const small = neighborWindow(peers[0].district, [peers[1], mk('Zed', 'unpublished'), peers[0]], 10);
  assert.equal(small.length, 3);
  assert.equal(small[2].district.short_name, 'Zed');
});

test('variantExplainer only for non-trivial variants', () => {
  assert.equal(variantExplainer(record({})), null);
  assert.equal(variantExplainer(record({ calendar_variant: 'Traditional calendar' })), null);
  assert.equal(variantExplainer(record({ calendar_variant: 'Year-round calendar (single track)' }))?.kind, 'year-round');
  assert.equal(variantExplainer(record({ calendar_variant: 'Four-day week calendar' }))?.kind, 'four-day');
  const both = variantExplainer(record({
    calendar_variant: 'Standard five-day schools calendar (separate four-day and Westwood calendars exist)',
    applies_to: 'Five-day schools; four-day schools excluded.',
  }));
  assert.equal(both?.heading, 'Five-day and four-day calendars');
  assert.equal(variantExplainer(record({ calendar_variant: 'Modified year-round student calendar' }))?.kind, 'year-round');
  assert.equal(
    variantExplainer(record({
      calendar_variant: 'Traditional calendar (district publishes separate elementary, middle and high school calendars)',
      applies_to: 'Traditional-calendar students; elementary/middle/high dates differ for workdays.',
    }))?.kind,
    'grade-band',
  );
});

test('medianDate returns a real published date', () => {
  assert.equal(medianDate(['2027-03-22', '2027-03-08', '2027-03-15', 'unpublished']), '2027-03-15');
  assert.equal(medianDate(['2027-03-22', '2027-03-08']), '2027-03-08'); // lower median
  assert.equal(medianDate(['unpublished']), null);
});
