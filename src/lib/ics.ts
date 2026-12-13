// ICS (RFC 5545) generation + Google Calendar template links.
// All-day events: DTEND is exclusive, i.e. the day after the inclusive end.

import { addDays, isPublished } from './dates.ts';
import { districtEvents, type CalendarEvent } from './countdown.ts';
import type { District, YearRecord } from './types.ts';

/** Escape a TEXT value per RFC 5545 §3.3.11. */
export function escapeICSText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/**
 * Fold a content line to at most 75 octets per RFC 5545 §3.1.
 * Continuation lines start with a single space. Never splits a UTF-8
 * multi-byte character.
 */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let currentBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    if (currentBytes + chBytes > limit) {
      parts.push(current);
      current = ' ' + ch;
      currentBytes = 1 + chBytes;
      limit = 75;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current) parts.push(current);
  return parts.join('\r\n');
}

function compactDate(iso: string): string {
  return iso.replace(/-/g, '');
}

/** DTSTAMP value from a Date, e.g. 20261212T120000Z. */
export function dtstamp(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${p(date.getUTCMonth() + 1)}${p(date.getUTCDate())}` +
    `T${p(date.getUTCHours())}${p(date.getUTCMinutes())}${p(date.getUTCSeconds())}Z`
  );
}

export interface ICSOptions {
  /** Build time used for DTSTAMP (real time, never faked). */
  now: Date;
  /** Canonical site origin, e.g. https://breakcalendar.com */
  siteUrl: string;
  yearLabel: string; // "2026-27"
}

export function eventUID(district: District, yearLabel: string, event: CalendarEvent): string {
  const safeKey = event.key.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  return `${district.slug}-${yearLabel}-${safeKey}-${compactDate(event.start)}@breakcalendar.com`;
}

export function buildICS(district: District, record: YearRecord, opts: ICSOptions): string {
  const events = districtEvents(record);
  const pageUrl = `${opts.siteUrl.replace(/\/$/, '')}/district/${district.slug}/`;
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BreakCalendar//District Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeICSText(`${district.short_name} School Calendar ${opts.yearLabel}`)}`,
  ];
  for (const ev of events) {
    const summary =
      ev.kind === 'first-day' || ev.kind === 'last-day'
        ? `${district.short_name}: ${ev.label}`
        : `${district.short_name}: ${ev.label}`;
    const description =
      `Source: official ${district.district_name} calendar. ` +
      `Dates can change by board action or weather — verify with your district. ${pageUrl}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${eventUID(district, opts.yearLabel, ev)}`,
      `DTSTAMP:${dtstamp(opts.now)}`,
      `DTSTART;VALUE=DATE:${compactDate(ev.start)}`,
      `DTEND;VALUE=DATE:${compactDate(addDays(ev.end, 1))}`,
      `SUMMARY:${escapeICSText(summary)}`,
      `DESCRIPTION:${escapeICSText(description)}`,
      `URL:${pageUrl}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

/** Google Calendar "add event" template URL for one all-day event. */
export function googleCalendarUrl(district: District, event: CalendarEvent, pageUrl: string): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${district.short_name}: ${event.label}`,
    dates: `${compactDate(event.start)}/${compactDate(addDays(event.end, 1))}`,
    details: `From BreakCalendar. Verify with your district: ${pageUrl}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export { isPublished };
