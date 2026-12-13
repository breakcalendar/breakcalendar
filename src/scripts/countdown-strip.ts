// D7 countdown strip client recompute: refresh "in X days" labels for the
// visitor's local date and drop events that have passed since build time.
import { diffDays, formatDateShort, todayLocalISO } from '../lib/dates.ts';
import type { CalendarEvent } from '../lib/countdown.ts';

export function initCountdownStrips(): void {
  document.querySelectorAll<HTMLElement>('[data-countdown-strip]').forEach((root) => {
    if (root.dataset.stripReady) return;
    root.dataset.stripReady = '1';
    const dataEl = root.querySelector('script[type="application/json"]');
    if (!dataEl) return;
    let events: CalendarEvent[];
    try {
      events = JSON.parse(dataEl.textContent ?? '[]') as CalendarEvent[];
    } catch {
      return;
    }
    const today = todayLocalISO();
    let visible = 0;
    root.querySelectorAll<HTMLElement>('[data-strip-item]').forEach((item) => {
      const ev = events.find((e) => e.key === item.dataset.stripItem);
      if (!ev || ev.end < today) {
        item.remove();
        return;
      }
      visible++;
      if (today >= ev.start && today <= ev.end) {
        item.textContent = `${ev.label}: happening now`;
      } else {
        const days = diffDays(today, ev.start);
        item.textContent = `${ev.label}: ${days === 1 ? 'tomorrow' : `in ${days} days`} (${formatDateShort(ev.start)})`;
      }
    });
    if (visible === 0) root.remove();
  });
}
