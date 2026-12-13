import type { APIRoute } from 'astro';
import { districts, recordForYear } from '../../lib/data.ts';
import { CURRENT_YEAR } from '../../lib/site.ts';
import type { BreakRange } from '../../lib/types.ts';

// Downloadable dataset export (supports the Dataset schema on hub pages).
function cell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function rangeCells(range: BreakRange | null | undefined): string[] {
  if (!range) return ['', '', ''];
  return [range.start, range.end, range.students_return ?? ''];
}

export const GET: APIRoute = () => {
  const header = [
    'district_name', 'short_name', 'slug', 'state', 'city', 'school_year',
    'first_day_students', 'last_day_students',
    'fall_break_start', 'fall_break_end', 'fall_break_students_return',
    'thanksgiving_break_start', 'thanksgiving_break_end', 'thanksgiving_break_students_return',
    'winter_break_start', 'winter_break_end', 'winter_break_students_return',
    'spring_break_start', 'spring_break_end', 'spring_break_students_return',
    'source_landing_url',
  ];
  const rows = [header.join(',')];
  for (const d of districts) {
    const record = recordForYear(d, CURRENT_YEAR);
    if (!record) continue;
    rows.push(
      [
        d.district_name, d.short_name, d.slug, d.state, d.city, CURRENT_YEAR,
        record.first_day_students, record.last_day_students,
        ...rangeCells(record.fall_break),
        ...rangeCells(record.thanksgiving_break),
        ...rangeCells(record.winter_break),
        ...rangeCells(record.spring_break),
        record.source_landing_url,
      ]
        .map(cell)
        .join(','),
    );
  }
  return new Response(rows.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
};
