// Homepage coverage stat line, computed from the dataset at build time
// (Aziz, 2026-12-13) — never hand-written counts. DC is counted separately
// from the 50 states so the line stays honest at partial coverage:
//   300 Districts · Across 40 States + DC · Verified from Official Calendars
//   515 Districts · All 50 States + DC · Verified from Official Calendars

/**
 * Stat line for the given district count and covered state codes
 * (two-letter codes as stored on district records, DC included when covered).
 * Returns null when nothing is covered yet, so callers can show their
 * "coverage in progress" copy instead of a zero stat.
 */
export function coverageStatLine(districtCount: number, coveredStateCodes: Iterable<string>): string | null {
  if (districtCount <= 0) return null;
  const codes = new Set(coveredStateCodes);
  const hasDc = codes.has('DC');
  const stateCount = [...codes].filter((code) => code !== 'DC').length;

  let place: string;
  if (stateCount >= 50 && hasDc) {
    place = 'All 50 States + DC';
  } else if (stateCount === 0 && hasDc) {
    place = 'in DC';
  } else if (hasDc) {
    place = `Across ${stateCount} State${stateCount === 1 ? '' : 's'} + DC`;
  } else {
    place = `Across ${stateCount} State${stateCount === 1 ? '' : 's'}`;
  }

  return `${districtCount} District${districtCount === 1 ? '' : 's'} · ${place} · Verified from Official Calendars`;
}
