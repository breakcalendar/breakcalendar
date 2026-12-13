// Homepage featured districts: largest by enrollment, one per state.
// Honest selection only — enrollment from the dataset, never popularity
// or search metrics; analytics data is not used for this selection.

import type { District } from './types.ts';

/**
 * Largest districts by approximate enrollment, at most one per state,
 * so the homepage row is geographically diverse. Districts without an
 * enrollment figure sort last and are only used to fill the limit.
 */
export function largestDistrictsByState(districts: District[], limit: number): District[] {
  const sorted = [...districts].sort(
    (a, b) => (b.enrollment_approx ?? 0) - (a.enrollment_approx ?? 0) || a.short_name.localeCompare(b.short_name),
  );
  const seenStates = new Set<string>();
  const picked: District[] = [];
  for (const district of sorted) {
    if (picked.length >= limit) break;
    if (seenStates.has(district.state)) continue;
    seenStates.add(district.state);
    picked.push(district);
  }
  return picked;
}

/** "≈846,000 students" or null when enrollment is unknown. */
export function enrollmentLabel(district: District): string | null {
  if (!district.enrollment_approx) return null;
  return `≈${district.enrollment_approx.toLocaleString('en-US')} students`;
}
