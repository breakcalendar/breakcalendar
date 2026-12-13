// Homepage "Coming Up Next" cards. Server renders the next break as of
// build time; this recomputes for the visitor's local date from the
// embedded event list, so the day count stays correct between builds
// and rolls to the following break once one has passed.

import { formatRange, todayLocalISO } from '../lib/dates.ts';
import { daysLabel, nextBreak, type CalendarEvent } from '../lib/countdown.ts';

export function initComingUp(): void {
  document.querySelectorAll<HTMLElement>('[data-coming-up]').forEach((card) => {
    if (card.dataset.comingUpReady) return;
    card.dataset.comingUpReady = '1';
    const dataEl = card.querySelector('script[type="application/json"]');
    const chipEl = card.querySelector<HTMLElement>('[data-coming-up-chip]');
    const detailEl = card.querySelector<HTMLElement>('[data-coming-up-detail]');
    if (!dataEl || !chipEl || !detailEl) return;
    let events: CalendarEvent[];
    try {
      events = JSON.parse(dataEl.textContent ?? '[]') as CalendarEvent[];
    } catch {
      return;
    }
    const state = nextBreak(events, todayLocalISO());
    if (state.status === 'before') {
      chipEl.textContent = `${state.event.label} · ${daysLabel(state.daysUntil)}`;
      detailEl.textContent = formatRange(state.event.start, state.event.end) ?? '';
    } else if (state.status === 'during') {
      chipEl.textContent = `${state.event.label} · on break now`;
      detailEl.textContent = formatRange(state.event.start, state.event.end) ?? '';
    } else {
      chipEl.textContent = 'Next break not yet published';
      detailEl.textContent = 'See the district page for the full calendar.';
    }
  });
}
