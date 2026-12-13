import type { APIRoute, GetStaticPaths } from 'astro';
import { districts, displayRecord } from '../../../lib/data.ts';
import { buildICS } from '../../../lib/ics.ts';

export const getStaticPaths: GetStaticPaths = () =>
  districts.map((d) => ({ params: { slug: d.slug }, props: { district: d } }));

export const GET: APIRoute = ({ props, site }) => {
  const district = props.district;
  const { year, record } = displayRecord(district);
  const ics = buildICS(district, record, {
    now: new Date(),
    siteUrl: (site ?? new URL('http://localhost:4321')).origin,
    yearLabel: year,
  });
  return new Response(ics, {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
};
