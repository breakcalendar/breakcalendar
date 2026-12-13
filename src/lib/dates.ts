// Date-only helpers. All math is done on UTC calendar dates so results never
// drift with the visitor's timezone (BUILD-PLAN §6 countdown spec).

const DAY_MS = 86_400_000;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const UNPUBLISHED = 'unpublished';

export function isPublished(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Parse "YYYY-MM-DD" to UTC epoch ms at midnight. Throws on invalid input. */
export function parseISO(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`Invalid ISO date: ${iso}`);
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  // Reject overflow dates like 2027-02-30.
  if (toISO(ms) !== iso) throw new Error(`Invalid calendar date: ${iso}`);
  return ms;
}

export function toISO(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
  const da = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

export function addDays(iso: string, days: number): string {
  return toISO(parseISO(iso) + days * DAY_MS);
}

/** Whole days from a to b (b - a). Positive when b is after a. */
export function diffDays(a: string, b: string): number {
  return Math.round((parseISO(b) - parseISO(a)) / DAY_MS);
}

export function weekday(iso: string): number {
  return new Date(parseISO(iso)).getUTCDay(); // 0 = Sunday
}

export function isWeekday(iso: string): boolean {
  const w = weekday(iso);
  return w >= 1 && w <= 5;
}

/** Monday of the week containing iso (weeks start Monday for break grouping). */
export function mondayOfWeek(iso: string): string {
  const w = weekday(iso); // 0 Sun .. 6 Sat
  const offset = w === 0 ? -6 : 1 - w;
  return addDays(iso, offset);
}

/** Visitor's local calendar date as ISO, for countdown math. */
export function todayLocalISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const da = String(now.getDate()).padStart(2, '0');
  return `${y}-${mo}-${da}`;
}

/** "Monday, March 15, 2027" */
export function formatDate(iso: string): string {
  const d = new Date(parseISO(iso));
  return `${WEEKDAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** "Mar 15, 2027" */
export function formatDateShort(iso: string): string {
  const d = new Date(parseISO(iso));
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** "Mon, Mar 15" (no year) */
export function formatDateNoYear(iso: string): string {
  const d = new Date(parseISO(iso));
  return `${WEEKDAYS_SHORT[d.getUTCDay()]}, ${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/**
 * Human range: "Mar 15–19, 2027", "Dec 21, 2026 – Jan 1, 2027",
 * single day "Nov 26, 2026". Returns null when either end is unpublished.
 */
export function formatRange(start: string, end: string): string | null {
  if (!isPublished(start) || !isPublished(end)) return null;
  if (start === end) return formatDateShort(start);
  const s = new Date(parseISO(start));
  const e = new Date(parseISO(end));
  if (s.getUTCFullYear() === e.getUTCFullYear() && s.getUTCMonth() === e.getUTCMonth()) {
    return `${MONTHS_SHORT[s.getUTCMonth()]} ${s.getUTCDate()}–${e.getUTCDate()}, ${s.getUTCFullYear()}`;
  }
  if (s.getUTCFullYear() === e.getUTCFullYear()) {
    return `${MONTHS_SHORT[s.getUTCMonth()]} ${s.getUTCDate()} – ${MONTHS_SHORT[e.getUTCMonth()]} ${e.getUTCDate()}, ${s.getUTCFullYear()}`;
  }
  return `${formatDateShort(start)} – ${formatDateShort(end)}`;
}

/** "week of Mar 15, 2027" for a Monday ISO date. */
export function formatWeek(mondayIso: string): string {
  return `week of ${formatDateShort(mondayIso)}`;
}
