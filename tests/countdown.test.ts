import { test } from 'node:test';
import assert from 'node:assert/strict';
import { districtEvents, nextBreak, daysLabel } from '../src/lib/countdown.ts';
import type { YearRecord } from '../src/lib/types.ts';

const record: YearRecord = {
  calendar_variant: 'Standard student calendar',
  applies_to: 'All students',
  source_landing_url: 'https://example.org/calendar',
  source_file_url: 'https://example.org/calendar.pdf',
  source_type: 'PDF',
  checked_on: '2026-12-12',
  first_day_students: '2026-08-10',
  last_day_students: '2027-05-28',
  thanksgiving_break: { start: '2026-11-23', end: '2026-11-27', students_return: '2026-11-30' },
  winter_break: { start: '2026-12-21', end: '2027-01-01', students_return: '2027-01-05' },
  spring_break: { start: '2027-03-08', end: '2027-03-12', students_return: null },
  fall_break: null,
  federal_holiday_closures: [
    { name: 'Labor Day', date: '2026-09-07' },
    { name: 'Christmas Day', date: '2026-12-25' }, // inside winter break
  ],
  teacher_workdays_no_students: ['2027-01-04'],
  makeup_contingency_days: [{ date: '2027-04-02', note: 'Only if a weather closure occurs' }],
};

test('districtEvents excludes make-up days and holidays inside breaks', () => {
  const events = districtEvents(record);
  assert.ok(!events.some((e) => e.start === '2027-04-02'), 'make-up day must not be an event');
  assert.ok(!events.some((e) => e.label.startsWith('Christmas')), 'holiday inside winter break deduped');
  assert.ok(events.some((e) => e.key === 'winter-break'));
  assert.ok(events.some((e) => e.key === 'workday-2027-01-04'));
  const sorted = [...events].sort((a, b) => (a.start < b.start ? -1 : 1));
  assert.deepEqual(events.map((e) => e.start), sorted.map((e) => e.start));
});

test('countdown before a break counts whole days', () => {
  const state = nextBreak(districtEvents(record), '2026-12-12');
  assert.equal(state.status, 'before');
  if (state.status === 'before') {
    assert.equal(state.event.key, 'winter-break');
    assert.equal(state.daysUntil, 9);
  }
});

test('countdown during a break across the year boundary', () => {
  const state = nextBreak(districtEvents(record), '2026-12-31');
  assert.equal(state.status, 'during');
  if (state.status === 'during') {
    assert.equal(state.event.key, 'winter-break');
    assert.equal(state.daysUntilReturn, 5); // Jan 5 return
  }
  const jan1 = nextBreak(districtEvents(record), '2027-01-01');
  assert.equal(jan1.status, 'during');
});

test('workday after break is the next target before spring break', () => {
  const state = nextBreak(districtEvents(record), '2027-01-02');
  assert.equal(state.status, 'before');
  if (state.status === 'before') {
    assert.equal(state.event.key, 'workday-2027-01-04');
    assert.equal(state.daysUntil, 2);
  }
});

test('countdown after the last break', () => {
  const state = nextBreak(districtEvents(record), '2027-05-01');
  assert.equal(state.status, 'after');
});

test('unpublished breaks yield none/skip correctly', () => {
  const unpublished: YearRecord = {
    ...record,
    thanksgiving_break: { start: 'unpublished', end: 'unpublished' },
    winter_break: { start: 'unpublished', end: 'unpublished' },
    spring_break: { start: 'unpublished', end: 'unpublished' },
    federal_holiday_closures: [],
    teacher_workdays_no_students: [],
  };
  assert.equal(nextBreak(districtEvents(unpublished), '2026-12-12').status, 'none');
});

test('daysLabel', () => {
  assert.equal(daysLabel(0), 'today');
  assert.equal(daysLabel(1), 'tomorrow');
  assert.equal(daysLabel(12), 'in 12 days');
});
