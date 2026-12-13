import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enrollmentLabel, largestDistrictsByState } from '../src/lib/featured.ts';
import type { District } from '../src/lib/types.ts';

function district(short_name: string, state: string, enrollment_approx: number | null): District {
  return {
    district_name: short_name,
    short_name,
    state,
    city: 'City',
    slug: short_name.toLowerCase().replace(/\s+/g, '-'),
    enrollment_approx,
    official_website: 'https://example.org',
    years: {},
  };
}

test('largestDistrictsByState picks by enrollment, one per state', () => {
  const districts = [
    district('Big TX', 'TX', 200_000),
    district('Bigger TX', 'TX', 300_000),
    district('Big CA', 'CA', 400_000),
    district('Small NY', 'NY', 50_000),
    district('Unknown FL', 'FL', null),
  ];
  const picked = largestDistrictsByState(districts, 3);
  assert.deepEqual(
    picked.map((d) => d.short_name),
    ['Big CA', 'Bigger TX', 'Small NY'],
  );
});

test('largestDistrictsByState respects limit and empty input', () => {
  assert.deepEqual(largestDistrictsByState([], 6), []);
  assert.equal(largestDistrictsByState([district('Only', 'VT', 4_000)], 6).length, 1);
});

test('enrollmentLabel formats or returns null', () => {
  assert.equal(enrollmentLabel(district('NYC', 'NY', 845_500)), '≈845,500 students');
  assert.equal(enrollmentLabel(district('Unknown', 'FL', null)), null);
});
