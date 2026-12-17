// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

// SITE_URL is set in the Cloudflare build variables at launch
// (https://breakcalendar.com). Local builds fall back to the dev origin.
const SITE_URL = process.env.SITE_URL || 'http://localhost:4321';

// Honest sitemap lastmod: dataset checked_on dates and editorial content
// dates only — never a blanket build date (BUILD-PLAN §5).
const CONTENT_UPDATED = '2026-12-12';
const lastmodByPath = new Map();

function readDistricts() {
  const dir = path.join(root, 'src/data/districts');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
}

const districtRecords = readDistricts();
let latestChecked = null;
const stateLatest = new Map();
for (const d of districtRecords) {
  const years = Object.values(d.years ?? {});
  const checked = years.map((y) => y.checked_on).filter(Boolean).sort().at(-1);
  if (!checked) continue;
  lastmodByPath.set(`/district/${d.slug}/`, checked);
  if (!latestChecked || checked > latestChecked) latestChecked = checked;
  const prev = stateLatest.get(d.state);
  if (!prev || checked > prev) stateLatest.set(d.state, checked);
}
try {
  const states = JSON.parse(fs.readFileSync(path.join(root, 'src/data/states.json'), 'utf8'));
  for (const s of states) {
    const checked = stateLatest.get(s.code);
    if (checked) lastmodByPath.set(`/state/${s.slug}/`, checked);
  }
} catch {
  // states.json missing: state pages simply get no lastmod.
}
if (latestChecked) {
  for (const p of [
    '/',
    '/districts/',
    // Hub-only structure (2026-12-13): no year pages until 2027-28 data
    // exists; at rollover the outgoing year becomes an archive page and
    // gets its own lastmod entry here.
    '/spring-break/',
    '/winter-break/',
    '/first-day-of-school/',
    '/last-day-of-school/',
    '/school-holidays/',
    '/tools/countdown/',
    '/tools/compare/',
    '/sources/',
  ]) {
    lastmodByPath.set(p, latestChecked);
  }
}

// Hub strengthening (2026-12-17): winter/spring hub content, state-page
// hub links, and homepage hub order changed on this date, so those pages'
// lastmod is the content-change date (or the dataset date if later) —
// still never a blanket build date.
const HUB_CONTENT_UPDATED = '2026-12-17';
for (const [p, checked] of [...lastmodByPath.entries()]) {
  if (p.startsWith('/state/') && checked < HUB_CONTENT_UPDATED) {
    lastmodByPath.set(p, HUB_CONTENT_UPDATED);
  }
}
for (const p of ['/', '/winter-break/', '/spring-break/']) {
  const prev = lastmodByPath.get(p);
  if (!prev || prev < HUB_CONTENT_UPDATED) lastmodByPath.set(p, HUB_CONTENT_UPDATED);
}


export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'always',
  build: {
    // Keep CSS/JS in external files so the CSP needs no inline hashes
    // for styles; scripts are bundled to /_astro/*.js by Astro.
    inlineStylesheets: 'never',
  },
  integrations: [
    sitemap({
      // Print one-pagers are noindex utility views, not sitemap entries.
      filter: (page) => !page.includes('/print/'),
      serialize(item) {
        const pathname = new URL(item.url).pathname;
        const lastmod = lastmodByPath.get(pathname) ?? CONTENT_UPDATED;
        return { ...item, lastmod: new Date(`${lastmod}T00:00:00Z`) };
      },
    }),
  ],
});
