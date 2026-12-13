// Answer-first meta descriptions for hubs, computed from the dataset so
// they never claim dates the data does not support.

import { districts, recordForYear } from './data.ts';
import { CURRENT_YEAR } from './site.ts';
import { formatDate, formatWeek } from './dates.ts';
import { summarizeBreakWeeks, summarizeDates } from './aggregate.ts';
import type { YearRecord } from './types.ts';

export type HubKind = 'spring' | 'winter' | 'first' | 'last' | 'holidays';

const startOf = (kind: HubKind, record: YearRecord): string =>
  kind === 'spring'
    ? record.spring_break.start
    : kind === 'winter'
      ? record.winter_break.start
      : kind === 'first'
        ? record.first_day_students
        : record.last_day_students;

export function hubDescription(kind: HubKind, subject: string): string {
  const records = districts
    .map((d) => recordForYear(d, CURRENT_YEAR))
    .filter((r): r is YearRecord => Boolean(r));
  if (kind === 'holidays') {
    return records.length
      ? `Which federal holidays schools actually close for in ${CURRENT_YEAR}, counted across ${records.length} verified district calendars. Find your district's exact no-school days.`
      : `Which federal holidays schools actually close for in ${CURRENT_YEAR}, verified district by district from official calendars. Find your district's exact no-school days.`;
  }
  const isBreak = kind === 'spring' || kind === 'winter';
  const summary = isBreak
    ? summarizeBreakWeeks(records.map((r) => startOf(kind, r)))
    : summarizeDates(records.map((r) => startOf(kind, r)));
  if (summary.modal) {
    const when = isBreak ? formatWeek(summary.modal.value) : formatDate(summary.modal.value);
    return `${subject[0].toUpperCase() + subject.slice(1)} varies by district. Most common ${isBreak ? 'week' : 'date'}: ${when} (${summary.modal.count} of ${summary.published} covered districts). Exact dates by district and state, verified from official calendars.`;
  }
  return `${subject[0].toUpperCase() + subject.slice(1)} varies by district. Exact dates by district and state for ${CURRENT_YEAR}, verified from official published calendars — no guessed dates.`;
}
