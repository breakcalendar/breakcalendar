import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildICS, escapeICSText, foldLine, googleCalendarUrl } from '../src/lib/ics.ts';
import type { District, YearRecord } from '../src/lib/types.ts';

const district: District = {
  district_name: 'Example Independent School District',
  short_name: 'Example ISD',
  state: 'TX',
  city: 'Example',
  slug: 'example-isd',
  official_website: 'https://example.org/',
  years: {},
};

const record: YearRecord = {
  calendar_variant: 'Standard student calendar',
  applies_to: 'All students',
  source_landing_url: 'https://example.org/calendar',
  source_file_url: 'https://example.org/calendar.pdf',
  source_type: 'PDF',
  checked_on: '2026-12-12',
  first_day_students: '2026-08-10',
  last_day_students: '2027-05-28',
  thanksgiving_break: { start: '2026-11-23', end: '2026-11-27' },
  winter_break: { start: '2026-12-21', end: '2027-01-01', students_return: '2027-01-05' },
  spring_break: { start: '2027-03-08', end: '2027-03-12' },
  fall_break: null,
};

test('escapeICSText escapes comma, semicolon, backslash, newline', () => {
  assert.equal(escapeICSText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
});

test('foldLine folds at 75 octets with leading-space continuations', () => {
  const long = 'SUMMARY:' + 'x'.repeat(200);
  const folded = foldLine(long);
  for (const line of folded.split('\r\n')) {
    assert.ok(new TextEncoder().encode(line).length <= 75, `line too long: ${line.length}`);
  }
  assert.equal(folded.replace(/\r\n /g, ''), long);
  assert.equal(foldLine('SHORT:line'), 'SHORT:line');
});

test('foldLine never splits a multi-byte character', () => {
  const line = 'X:' + 'é'.repeat(80); // 2 bytes each
  const folded = foldLine(line);
  for (const part of folded.split('\r\n')) {
    assert.ok(new TextEncoder().encode(part).length <= 75);
  }
  assert.equal(folded.replace(/\r\n /g, ''), line);
});

test('buildICS: exclusive DTEND, stable UID, real DTSTAMP, CRLF', () => {
  const now = new Date('2026-12-12T17:00:00Z');
  const ics = buildICS(district, record, { now, siteUrl: 'https://breakcalendar.com', yearLabel: '2026-27' });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(ics), 'all line endings CRLF');
  // Winter break Dec 21 – Jan 1 inclusive => DTEND Jan 2 (exclusive).
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261221'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20270102'));
  // Spring break Mar 8–12 => DTEND Mar 13.
  assert.ok(ics.includes('DTEND;VALUE=DATE:20270313'));
  assert.ok(ics.includes('UID:example-isd-2026-27-winter-break-20261221@breakcalendar.com'));
  assert.ok(ics.includes('DTSTAMP:20261212T170000Z'));
  for (const line of ics.split('\r\n')) {
    assert.ok(new TextEncoder().encode(line).length <= 75, `ICS line >75 octets: ${line}`);
  }
});

test('googleCalendarUrl uses exclusive end date', () => {
  const url = googleCalendarUrl(
    district,
    { key: 'spring-break', label: 'Spring break', start: '2027-03-08', end: '2027-03-12', studentsReturn: null, kind: 'break' },
    'https://breakcalendar.com/district/example-isd/',
  );
  assert.ok(url.includes('dates=20270308%2F20270313'));
  assert.ok(url.startsWith('https://calendar.google.com/calendar/render?'));
});
