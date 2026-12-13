import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  diffDays,
  formatDate,
  formatRange,
  isPublished,
  mondayOfWeek,
  parseISO,
} from '../src/lib/dates.ts';

test('parseISO rejects overflow and malformed dates', () => {
  assert.throws(() => parseISO('2027-02-30'));
  assert.throws(() => parseISO('03/15/2027'));
  assert.throws(() => parseISO('unpublished'));
});

test('addDays/diffDays across month and year boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29'); // leap year
  assert.equal(diffDays('2026-12-12', '2026-12-21'), 9);
  assert.equal(diffDays('2026-12-21', '2026-12-12'), -9);
});

test('mondayOfWeek', () => {
  assert.equal(mondayOfWeek('2027-03-15'), '2027-03-15'); // Monday
  assert.equal(mondayOfWeek('2027-03-21'), '2027-03-15'); // Sunday
  assert.equal(mondayOfWeek('2027-01-01'), '2026-12-28'); // Friday, year boundary
});

test('formatDate and formatRange', () => {
  assert.equal(formatDate('2027-03-15'), 'Monday, March 15, 2027');
  assert.equal(formatRange('2027-03-15', '2027-03-19'), 'Mar 15–19, 2027');
  assert.equal(formatRange('2026-12-21', '2027-01-01'), 'Dec 21, 2026 – Jan 1, 2027');
  assert.equal(formatRange('2026-11-26', '2026-11-26'), 'Nov 26, 2026');
  assert.equal(formatRange('unpublished', 'unpublished'), null);
});

test('isPublished', () => {
  assert.equal(isPublished('2027-03-15'), true);
  assert.equal(isPublished('unpublished'), false);
  assert.equal(isPublished(null), false);
  assert.equal(isPublished(undefined), false);
});
