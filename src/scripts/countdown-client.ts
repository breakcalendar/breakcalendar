// Live countdown enhancement. The server renders the next break date
// statically; this script adds the exact day count for the visitor's
// local calendar date. Date-only UTC math — no timezone drift.

import { formatDate, formatRange, todayLocalISO } from '../lib/dates.ts';
import { daysLabel, nextBreak, type CalendarEvent } from '../lib/countdown.ts';

export function initCountdowns(): void {
  document.querySelectorAll<HTMLElement>('[data-countdown]').forEach((root) => {
    if (root.dataset.countdownReady) return;
    root.dataset.countdownReady = '1';
    const dataEl = root.querySelector('script[type="application/json"]');
    const daysEl = root.querySelector<HTMLElement>('[data-countdown-days]');
    const labelEl = root.querySelector<HTMLElement>('[data-countdown-label]');
    const detailEl = root.querySelector<HTMLElement>('[data-countdown-detail]');
    if (!dataEl || !daysEl || !labelEl || !detailEl) return;
    let events: CalendarEvent[];
    try {
      events = JSON.parse(dataEl.textContent ?? '[]') as CalendarEvent[];
    } catch {
      return;
    }
    const today = todayLocalISO();
    const state = nextBreak(events, today);
    if (state.status === 'before') {
      daysEl.textContent = String(state.daysUntil);
      labelEl.textContent = state.daysUntil === 1 ? 'day until' : 'days until';
      const range = formatRange(state.event.start, state.event.end);
      detailEl.textContent = `${state.event.label} starts ${daysLabel(state.daysUntil)} — ${formatDate(state.event.start)}${range && state.event.start !== state.event.end ? ` (${range})` : ''}.`;
    } else if (state.status === 'during') {
      daysEl.textContent = 'Now';
      labelEl.textContent = 'on break';
      detailEl.textContent = state.event.studentsReturn
        ? `${state.event.label} is happening now. Students return ${formatDate(state.event.studentsReturn)}.`
        : `${state.event.label} is happening now (through ${formatDate(state.event.end)}).`;
    } else if (state.status === 'after') {
      daysEl.textContent = '—';
      labelEl.textContent = 'school year winding down';
      detailEl.textContent =
        'No more published breaks remain in this school year’s calendar. Next year’s dates appear here once the district publishes them.';
    } else {
      daysEl.textContent = '—';
      labelEl.textContent = 'not yet published';
      detailEl.textContent = 'This district has not published break dates we can count down to yet.';
    }
  });
}
