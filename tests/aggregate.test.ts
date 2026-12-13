import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distributionByWeek, modalValue, percentLabel, summarizeBreakWeeks, summarizeDates } from '../src/lib/aggregate.ts';

test('modalValue picks most common, flags ties, earliest wins', () => {
  assert.deepEqual(modalValue(['2027-03-15', '2027-03-15', '2027-03-22']), {
    value: '2027-03-15',
    count: 2,
    tied: false,
    tiedValues: ['2027-03-15'],
  });
  const tie = modalValue(['2027-03-22', '2027-03-15']);
  assert.equal(tie?.value, '2027-03-15');
  assert.equal(tie?.tied, true);
  assert.deepEqual(tie?.tiedValues, ['2027-03-15', '2027-03-22']);
  assert.equal(modalValue([]), null);
});

test('summarizeDates excludes unpublished from denominator', () => {
  const s = summarizeDates(['2026-08-10', 'unpublished', '2026-08-12', '2026-08-10', null, undefined]);
  assert.equal(s.published, 3);
  assert.equal(s.unpublished, 3);
  assert.equal(s.earliest, '2026-08-10');
  assert.equal(s.latest, '2026-08-12');
  assert.equal(s.modal?.value, '2026-08-10');
  assert.equal(s.modal?.count, 2);
});

test('summarizeDates with nothing published', () => {
  const s = summarizeDates(['unpublished', 'unpublished']);
  assert.equal(s.published, 0);
  assert.equal(s.unpublished, 2);
  assert.equal(s.earliest, null);
  assert.equal(s.modal, null);
});

test('summarizeBreakWeeks groups starts by Monday of week', () => {
  // Mon Mar 15, Tue Mar 16, Wed Mar 17 2027 are the same week; Mon Mar 22 next.
  const s = summarizeBreakWeeks(['2027-03-15', '2027-03-16', '2027-03-17', '2027-03-22', 'unpublished']);
  assert.equal(s.published, 4);
  assert.equal(s.unpublished, 1);
  assert.equal(s.modal?.value, '2027-03-15');
  assert.equal(s.modal?.count, 3);
  assert.equal(s.earliest, '2027-03-15');
  assert.equal(s.latest, '2027-03-22');
});

test('Sunday start belongs to the preceding Monday week', () => {
  // Sunday Mar 21 2027 -> week of Monday Mar 15.
  const s = summarizeBreakWeeks(['2027-03-21']);
  assert.equal(s.modal?.value, '2027-03-15');
});

test('distributionByWeek counts and shares', () => {
  const d = distributionByWeek(['2027-03-15', '2027-03-16', '2027-03-22', 'unpublished']);
  assert.equal(d.published, 3);
  assert.equal(d.unpublished, 1);
  assert.deepEqual(
    d.buckets.map((b) => [b.week, b.count]),
    [
      ['2027-03-15', 2],
      ['2027-03-22', 1],
    ],
  );
  assert.ok(Math.abs(d.buckets[0].share - 2 / 3) < 1e-9);
});

test('percentLabel honest rounding', () => {
  assert.equal(percentLabel(0), '0%');
  assert.equal(percentLabel(0.004), '<1%');
  assert.equal(percentLabel(0.5), '50%');
  assert.equal(percentLabel(1), '100%');
});
