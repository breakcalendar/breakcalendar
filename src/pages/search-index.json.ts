import type { APIRoute } from 'astro';
import { districts, displayRecord, districtsInState, stateByCode, states } from '../lib/data.ts';
import { districtEvents } from '../lib/countdown.ts';
import { rangeLabel } from '../lib/display.ts';

// Static search + compare index, generated from the dataset at build time.
export const GET: APIRoute = () => {
  const index = {
    districts: districts.map((d) => {
      const { year, record } = displayRecord(d);
      return {
        name: d.district_name,
        short: d.short_name,
        state: d.state,
        stateName: stateByCode(d.state)?.name ?? d.state,
        city: d.city,
        slug: d.slug,
        year,
        spring: rangeLabel(record.spring_break),
        firstDay: record.first_day_students,
        lastDay: record.last_day_students,
        thanksgiving: record.thanksgiving_break,
        winter: record.winter_break,
        springBreak: record.spring_break,
        fall: record.fall_break ?? null,
        additionalBreaks: record.additional_breaks ?? [],
        events: districtEvents(record),
      };
    }),
    states: states.map((s) => ({
      name: s.name,
      code: s.code,
      slug: s.slug,
      count: districtsInState(s.code).length,
    })),
  };
  return new Response(JSON.stringify(index), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
