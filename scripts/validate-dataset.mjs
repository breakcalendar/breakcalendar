#!/usr/bin/env node
// Dataset validation: structural rules from district-dataset-schema.json +
// semantic rules from DATASET-SPEC.md §5. Errors fail the build; warnings
// flag records for human review (weekday sanity, seasonal windows,
// instructional-day plausibility, freshness) without blocking publication.
//
// Usage: node scripts/validate-dataset.mjs [districtsDir]

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir = process.argv[2] ?? path.join(root, 'src/data/districts');

const USPS = new Set(
  'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '),
);
const IDENTITY_FIELDS = new Set([
  'district_name', 'short_name', 'state', 'city', 'slug',
  'enrollment_rank', 'enrollment_approx', 'enrollment_year',
  'official_website', 'years',
]);
const YEAR_FIELDS = new Set([
  'calendar_variant', 'applies_to', 'source_landing_url', 'source_file_url',
  'source_type', 'source_file_sha256', 'board_approved_date',
  'document_updated_date', 'checked_on', 'extraction_method',
  'revision_notes', 'first_day_students', 'last_day_students',
  'thanksgiving_break', 'winter_break', 'spring_break', 'fall_break',
  'additional_breaks', 'federal_holiday_closures', 'other_no_school_days',
  'teacher_workdays_no_students', 'early_release_days', 'early_release_note',
  'makeup_contingency_days', 'instructional_days_total', 'notes',
]);
const REQUIRED_YEAR = [
  'calendar_variant', 'applies_to', 'source_landing_url', 'source_file_url',
  'source_type', 'checked_on', 'first_day_students', 'last_day_students',
  'thanksgiving_break', 'winter_break', 'spring_break',
];

const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isISO = (v) => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && toISO(parse(v)) === v;
const isDateOrUnpublished = (v) => v === 'unpublished' || isISO(v);
const parse = (v) => Date.parse(`${v}T00:00:00Z`);
const toISO = (ms) => new Date(ms).toISOString().slice(0, 10);
const weekday = (v) => new Date(parse(v)).getUTCDay();
const isWeekday = (v) => weekday(v) >= 1 && weekday(v) <= 5;
const isUrl = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

function checkRange(file, label, range, { required = true } = {}) {
  if (range === null || range === undefined) {
    if (required) err(file, `${label} is required`);
    return;
  }
  if (typeof range !== 'object' || Array.isArray(range)) {
    err(file, `${label} must be an object {start, end, students_return, note}`);
    return;
  }
  for (const key of Object.keys(range)) {
    if (!['start', 'end', 'students_return', 'note', 'name'].includes(key)) {
      warn(file, `${label} has unknown field "${key}" (schema additionalProperties=false)`);
    }
  }
  if (!isDateOrUnpublished(range.start)) err(file, `${label}.start must be YYYY-MM-DD or "unpublished"`);
  if (!isDateOrUnpublished(range.end)) err(file, `${label}.end must be YYYY-MM-DD or "unpublished"`);
  if (isISO(range.start) && isISO(range.end) && range.start > range.end) {
    err(file, `${label}.start ${range.start} is after end ${range.end}`);
  }
  const ret = range.students_return;
  if (ret !== undefined && ret !== null) {
    if (ret === 'unpublished') {
      // Legacy pilot format; schema requires ISO date or null. Warn, don't block.
      warn(file, `${label}.students_return is "unpublished" — schema requires an ISO date or null; normalize to null`);
    } else if (!isISO(ret)) {
      err(file, `${label}.students_return must be YYYY-MM-DD or null`);
    } else if (isISO(range.end) && ret <= range.end) {
      err(file, `${label}.students_return ${ret} must be after end ${range.end}`);
    }
  }
  if (range.note !== undefined && typeof range.note !== 'string') err(file, `${label}.note must be a string`);
  for (const [k, v] of [['start', range.start], ['end', range.end]]) {
    if (isISO(v) && !isWeekday(v)) warn(file, `${label}.${k} ${v} falls on a weekend — verify (DATASET-SPEC §5.3)`);
  }
}

function checkNamedDates(file, label, list) {
  if (list === undefined) return;
  if (!Array.isArray(list)) return err(file, `${label} must be an array`);
  for (const item of list) {
    if (!item || typeof item.name !== 'string' || !item.name) err(file, `${label} entry missing name`);
    if (!isISO(item?.date)) err(file, `${label} entry "${item?.name}" date must be YYYY-MM-DD`);
  }
}

function checkDateList(file, label, list) {
  if (list === undefined) return;
  if (!Array.isArray(list)) return err(file, `${label} must be an array of dates`);
  for (const v of list) if (!isISO(v)) err(file, `${label} contains non-ISO date "${v}"`);
}

function fourthThursdayOfNovember(year) {
  // Nov 1 weekday; first Thursday offset, +21 days.
  const nov1 = Date.UTC(year, 10, 1);
  const dow = new Date(nov1).getUTCDay();
  const firstThu = 1 + ((4 - dow + 7) % 7);
  return toISO(Date.UTC(year, 10, firstThu + 21));
}

function validateYear(file, yearLabel, r) {
  const at = `${file} [${yearLabel}]`;
  if (!r || typeof r !== 'object') return err(at, 'year record must be an object');
  for (const key of Object.keys(r)) {
    if (!YEAR_FIELDS.has(key)) warn(at, `unknown field "${key}" (schema additionalProperties=false)`);
  }
  for (const field of REQUIRED_YEAR) {
    if (r[field] === undefined || r[field] === '') err(at, `missing required field ${field}`);
  }
  // Provenance completeness (§5.7)
  if (!isUrl(r.source_landing_url)) err(at, 'source_landing_url must be a valid URL (provenance required)');
  if (!isUrl(r.source_file_url)) err(at, 'source_file_url must be a valid URL (provenance required)');
  if (!['PDF', 'HTML', 'PDF+HTML'].includes(r.source_type)) err(at, `source_type must be PDF, HTML, or PDF+HTML`);
  if (!isISO(r.checked_on)) err(at, 'checked_on must be YYYY-MM-DD (provenance required)');
  if (r.source_file_sha256 != null && !/^[a-f0-9]{64}$/.test(r.source_file_sha256)) {
    err(at, 'source_file_sha256 must be 64 lowercase hex chars or null');
  }
  for (const f of ['board_approved_date', 'document_updated_date']) {
    if (r[f] != null && !isISO(r[f])) err(at, `${f} must be YYYY-MM-DD or null`);
  }
  // Freshness gate (§5.8): warn when checked_on is >120 days old.
  if (isISO(r.checked_on)) {
    const ageDays = Math.floor((Date.now() - parse(r.checked_on)) / 86_400_000);
    if (ageDays > 120) warn(at, `checked_on ${r.checked_on} is ${ageDays} days old — queue for revision check (§5.8)`);
    if (ageDays < 0) err(at, `checked_on ${r.checked_on} is in the future`);
  }

  if (!isDateOrUnpublished(r.first_day_students)) err(at, 'first_day_students must be YYYY-MM-DD or "unpublished"');
  if (!isDateOrUnpublished(r.last_day_students)) err(at, 'last_day_students must be YYYY-MM-DD or "unpublished"');
  for (const [label, v] of [['first_day_students', r.first_day_students], ['last_day_students', r.last_day_students]]) {
    if (isISO(v) && !isWeekday(v)) warn(at, `${label} ${v} falls on a weekend — verify (§5.3)`);
  }
  if (isISO(r.first_day_students) && isISO(r.last_day_students) && r.first_day_students >= r.last_day_students) {
    err(at, `first_day_students ${r.first_day_students} must be before last_day_students ${r.last_day_students}`);
  }

  checkRange(at, 'thanksgiving_break', r.thanksgiving_break);
  checkRange(at, 'winter_break', r.winter_break);
  checkRange(at, 'spring_break', r.spring_break);
  checkRange(at, 'fall_break', r.fall_break, { required: false });
  if (r.additional_breaks !== undefined) {
    if (!Array.isArray(r.additional_breaks)) err(at, 'additional_breaks must be an array');
    else {
      for (const extra of r.additional_breaks) {
        if (!extra?.name) err(at, 'additional_breaks entry missing name');
        checkRange(at, `additional_breaks[${extra?.name ?? '?'}]`, extra);
      }
    }
  }
  checkNamedDates(at, 'federal_holiday_closures', r.federal_holiday_closures);
  checkNamedDates(at, 'other_no_school_days', r.other_no_school_days);
  checkDateList(at, 'teacher_workdays_no_students', r.teacher_workdays_no_students);
  checkDateList(at, 'early_release_days', r.early_release_days);
  if (r.makeup_contingency_days !== undefined) {
    if (!Array.isArray(r.makeup_contingency_days)) err(at, 'makeup_contingency_days must be an array');
    else {
      for (const m of r.makeup_contingency_days) {
        if (!isISO(m?.date)) err(at, 'makeup_contingency_days entry date must be YYYY-MM-DD');
        if (!m?.note) err(at, `makeup_contingency_days ${m?.date} missing note stating the condition`);
      }
    }
  }
  if (r.instructional_days_total != null) {
    if (!Number.isInteger(r.instructional_days_total) || r.instructional_days_total < 100 || r.instructional_days_total > 220) {
      err(at, 'instructional_days_total must be an integer 100–220 or null');
    }
  }

  // §5.1 ordering: first day < every break < last day (when published).
  const breaks = [
    ['fall_break', r.fall_break],
    ['thanksgiving_break', r.thanksgiving_break],
    ['winter_break', r.winter_break],
    ['spring_break', r.spring_break],
    ...(r.additional_breaks ?? []).map((b) => [`additional_breaks[${b.name}]`, b]),
  ];
  for (const [label, range] of breaks) {
    if (!range) continue;
    if (isISO(range.start) && isISO(r.first_day_students) && range.start <= r.first_day_students) {
      err(at, `${label} starts ${range.start}, not after first_day_students ${r.first_day_students} (§5.1)`);
    }
    if (isISO(range.end) && isISO(r.last_day_students) && range.end >= r.last_day_students) {
      err(at, `${label} ends ${range.end}, not before last_day_students ${r.last_day_students} (§5.1)`);
    }
  }

  // §5.4 seasonal windows (flag for human review, not auto-reject).
  const spring = r.spring_break;
  if (spring && isISO(spring.start)) {
    const y = Number(spring.start.slice(0, 4));
    if (spring.start < `${y}-02-01` || spring.start > `${y}-05-15`) {
      warn(at, `spring_break starts ${spring.start}, outside Feb 1–May 15 window — verify (§5.4)`);
    }
  }
  const winter = r.winter_break;
  if (winter && isISO(winter.start) && isISO(winter.end)) {
    const overlaps = (a, b, c, d) => a <= d && c <= b;
    const y = Number(winter.start.slice(0, 4));
    if (!overlaps(winter.start, winter.end, `${y}-12-20`, `${y + 1}-01-05`) &&
        !overlaps(winter.start, winter.end, `${y - 1}-12-20`, `${y}-01-05`)) {
      warn(at, `winter_break ${winter.start}–${winter.end} does not overlap Dec 20–Jan 5 — verify (§5.4)`);
    }
  }
  const tg = r.thanksgiving_break;
  if (tg && isISO(tg.start) && isISO(tg.end)) {
    const thu = fourthThursdayOfNovember(Number(tg.start.slice(0, 4)));
    const lo = toISO(parse(thu) - 4 * 86_400_000);
    const hi = toISO(parse(thu) + 4 * 86_400_000);
    if (!(tg.start <= hi && lo <= tg.end)) {
      warn(at, `thanksgiving_break ${tg.start}–${tg.end} does not overlap 4th Thursday (${thu}) ±4 days — verify (§5.4)`);
    }
  }

  // §5.5 no duplicate closure dates; make-up days never listed as closures.
  const closureDates = new Map();
  const addClosure = (date, label) => {
    if (!isISO(date)) return;
    if (closureDates.has(date)) {
      err(at, `duplicate closure date ${date} in ${closureDates.get(date)} and ${label} (§5.5)`);
    } else closureDates.set(date, label);
  };
  for (const h of r.federal_holiday_closures ?? []) addClosure(h.date, 'federal_holiday_closures');
  for (const d of r.other_no_school_days ?? []) addClosure(d.date, 'other_no_school_days');
  for (const d of r.teacher_workdays_no_students ?? []) addClosure(d, 'teacher_workdays_no_students');
  for (const m of r.makeup_contingency_days ?? []) {
    if (closureDates.has(m.date)) {
      err(at, `make-up day ${m.date} is also listed as a closure in ${closureDates.get(m.date)} (§5.5)`);
    }
  }

  // §5.6 instructional-day plausibility (flag only).
  if (r.instructional_days_total && isISO(r.first_day_students) && isISO(r.last_day_students)) {
    let weekdays = 0;
    for (let t = parse(r.first_day_students); t <= parse(r.last_day_students); t += 86_400_000) {
      const dow = new Date(t).getUTCDay();
      if (dow >= 1 && dow <= 5) weekdays++;
    }
    const noSchool = new Set();
    const addRangeDays = (range) => {
      if (!range || !isISO(range.start) || !isISO(range.end)) return;
      for (let t = parse(range.start); t <= parse(range.end); t += 86_400_000) {
        const dow = new Date(t).getUTCDay();
        if (dow >= 1 && dow <= 5) noSchool.add(toISO(t));
      }
    };
    for (const [, range] of breaks) addRangeDays(range);
    for (const date of closureDates.keys()) if (isWeekday(date)) noSchool.add(date);
    const computed = weekdays - noSchool.size;
    if (Math.abs(computed - r.instructional_days_total) > 5) {
      warn(at, `instructional days: computed ${computed} vs district total ${r.instructional_days_total} (diff >5) — re-verify (§5.6)`);
    }
  }
}

function main() {
  if (!fs.existsSync(dir)) {
    console.log(`validate-dataset: ${dir} does not exist — 0 districts (valid empty state).`);
    return;
  }
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  const slugs = new Map();
  for (const file of files) {
    let data;
    try {
      data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    } catch (e) {
      err(file, `invalid JSON: ${e.message}`);
      continue;
    }
    for (const key of Object.keys(data)) {
      if (!IDENTITY_FIELDS.has(key)) warn(file, `unknown identity field "${key}" (schema additionalProperties=false)`);
    }
    for (const field of ['district_name', 'short_name', 'state', 'city', 'slug', 'official_website', 'years']) {
      if (data[field] === undefined || data[field] === '') err(file, `missing required field ${field}`);
    }
    if (data.slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug)) err(file, `slug "${data.slug}" is not kebab-case`);
    if (data.slug && file !== `${data.slug}.json`) warn(file, `filename does not match slug "${data.slug}" (expected ${data.slug}.json)`);
    if (data.slug) {
      if (slugs.has(data.slug)) err(file, `duplicate slug "${data.slug}" also in ${slugs.get(data.slug)}`);
      slugs.set(data.slug, file);
    }
    if (data.state && !USPS.has(data.state)) err(file, `state "${data.state}" is not a valid USPS code`);
    if (data.official_website && !isUrl(data.official_website)) err(file, 'official_website must be a valid URL');
    if (data.enrollment_rank != null && (!Number.isInteger(data.enrollment_rank) || data.enrollment_rank < 1)) {
      err(file, 'enrollment_rank must be a positive integer or null');
    }
    if (data.enrollment_approx != null && (!Number.isInteger(data.enrollment_approx) || data.enrollment_approx < 0)) {
      err(file, 'enrollment_approx must be a non-negative integer or null');
    }
    if (!data.years || typeof data.years !== 'object' || Object.keys(data.years).length === 0) {
      err(file, 'years must contain at least one school-year record');
    } else {
      for (const [yearLabel, record] of Object.entries(data.years)) {
        if (!/^\d{4}-\d{2}$/.test(yearLabel)) err(file, `year key "${yearLabel}" must match YYYY-YY`);
        validateYear(file, yearLabel, record);
      }
    }
  }

  for (const w of warnings) console.warn(`WARN  ${w}`);
  for (const e of errors) console.error(`ERROR ${e}`);
  console.log(
    `validate-dataset: ${files.length} district file(s), ${errors.length} error(s), ${warnings.length} warning(s).`,
  );
  if (errors.length) process.exit(1);
}

main();
