import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titleCase } from '../src/lib/title-case.ts';

test('principal words capitalized, small words lowercase', () => {
  assert.equal(
    titleCase('US school break dates, verified district by district'),
    'US School Break Dates, Verified District by District',
  );
  assert.equal(titleCase('When is spring break 2027?'), 'When Is Spring Break 2027?');
  assert.equal(titleCase('When does school start in 2026?'), 'When Does School Start in 2026?');
  assert.equal(titleCase('Terms of use'), 'Terms of Use');
  assert.equal(titleCase('That page is on break'), 'That Page Is on Break');
  assert.equal(titleCase('Compare two district calendars'), 'Compare Two District Calendars');
});

test('subtitle after a colon or question mark starts capitalized', () => {
  assert.equal(
    titleCase('How to read a school calendar: breaks, workdays, and early release explained'),
    'How to Read a School Calendar: Breaks, Workdays, and Early Release Explained',
  );
  assert.equal(
    titleCase('School holidays 2026–27: which days do schools actually close?'),
    'School Holidays 2026–27: Which Days Do Schools Actually Close?',
  );
  assert.equal(
    titleCase('Moving states? School calendar differences that catch families off guard'),
    'Moving States? School Calendar Differences That Catch Families Off Guard',
  );
});

test('proper nouns and acronyms are preserved exactly', () => {
  assert.equal(titleCase('Houston ISD school calendar 2026-27'), 'Houston ISD School Calendar 2026-27');
  assert.equal(
    titleCase('NYC Public Schools school calendar 2026-27'),
    'NYC Public Schools School Calendar 2026-27',
  );
  assert.equal(titleCase('DC Public Schools school calendar 2026-27'), 'DC Public Schools School Calendar 2026-27');
  assert.equal(titleCase('DeKalb County Schools school calendar 2026-27'), 'DeKalb County Schools School Calendar 2026-27');
  assert.equal(titleCase('McKinney ISD school calendar 2026-27'), 'McKinney ISD School Calendar 2026-27');
  assert.equal(
    titleCase('Paradise Valley Unified School District (PVSchools) school calendar 2026-27'),
    'Paradise Valley Unified School District (PVSchools) School Calendar 2026-27',
  );
  assert.equal(titleCase('About BreakCalendar'), 'About BreakCalendar');
  assert.equal(titleCase('District of Columbia school calendar 2026-27'), 'District of Columbia School Calendar 2026-27');
  assert.equal(titleCase('School District of Philadelphia school calendar 2026-27'), 'School District of Philadelphia School Calendar 2026-27');
});

test('apostrophes, hyphens, and slashes', () => {
  assert.equal(
    titleCase("Prince George's County Public Schools school calendar 2026-27"),
    "Prince George's County Public Schools School Calendar 2026-27",
  );
  assert.equal(
    titleCase("prince george's county public schools school calendar 2026-27"),
    "Prince George's County Public Schools School Calendar 2026-27",
  );
  assert.equal(
    titleCase('Winston-Salem/Forsyth County Schools school calendar 2026-27'),
    'Winston-Salem/Forsyth County Schools School Calendar 2026-27',
  );
  assert.equal(
    titleCase('winston-salem/forsyth county schools school calendar 2026-27'),
    'Winston-Salem/Forsyth County Schools School Calendar 2026-27',
  );
  assert.equal(
    titleCase('Snow days and make-up days: how weather closures change the calendar'),
    'Snow Days and Make-Up Days: How Weather Closures Change the Calendar',
  );
  assert.equal(titleCase('Miami-Dade County Public Schools school calendar 2026-27'), 'Miami-Dade County Public Schools School Calendar 2026-27');
});

test('idempotent on already Title-Cased headings', () => {
  for (const heading of [
    'US School Break Dates, Verified District by District',
    'When Is Spring Break 2027?',
    'Houston ISD School Calendar 2026-27',
    'How to Read a School Calendar: Breaks, Workdays, and Early Release Explained',
    'Terms of Use',
  ]) {
    assert.equal(titleCase(heading), heading);
    assert.equal(titleCase(titleCase(heading)), heading);
  }
});
