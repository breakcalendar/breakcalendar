import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverageStatLine } from '../src/lib/coverage.ts';

const ALL_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
];

test('partial coverage counts states and DC separately', () => {
  // 40 states + DC (the 300-district dataset shape).
  const codes = [...ALL_STATES.slice(0, 40), 'DC'];
  assert.equal(
    coverageStatLine(300, codes),
    '300 Districts · Across 40 States + DC · Verified from Official Calendars',
  );
  assert.equal(
    coverageStatLine(120, ['TX', 'CA', 'NY']),
    '120 Districts · Across 3 States · Verified from Official Calendars',
  );
});

test('full coverage says All 50 States + DC', () => {
  assert.equal(
    coverageStatLine(500, [...ALL_STATES, 'DC']),
    '500 Districts · All 50 States + DC · Verified from Official Calendars',
  );
  // All 50 states without DC is not yet "All 50 States + DC".
  assert.equal(
    coverageStatLine(480, ALL_STATES),
    '480 Districts · Across 50 States · Verified from Official Calendars',
  );
});

test('singular and empty edge cases', () => {
  assert.equal(
    coverageStatLine(1, ['DC']),
    '1 District · in DC · Verified from Official Calendars',
  );
  assert.equal(
    coverageStatLine(2, ['TX']),
    '2 Districts · Across 1 State · Verified from Official Calendars',
  );
  assert.equal(coverageStatLine(0, []), null);
  // Duplicate codes from per-district records are deduped.
  assert.equal(
    coverageStatLine(9, ['TX', 'TX', 'DC', 'DC']),
    '9 Districts · Across 1 State + DC · Verified from Official Calendars',
  );
});
