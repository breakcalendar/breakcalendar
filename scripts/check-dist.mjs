#!/usr/bin/env node
// Post-build dist verification: routes, unique titles/H1s, canonicals,
// sitemap parity, JSON-LD parsing, localhost leakage, CSP inline-script
// audit, internal-link resolution, and orphan detection (district/state/hub
// pages linked from >= 2 indexable pages).
//
// Usage: SITE_URL=https://breakcalendar.com node scripts/check-dist.mjs [distDir]

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = process.argv[2] ?? path.join(root, 'dist');
const SITE_URL = (process.env.SITE_URL || 'https://breakcalendar.com').replace(/\/$/, '');

let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name} ${detail}`);
  }
};

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const files = walk(dist);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const routeOf = (file) => {
  let rel = path.relative(dist, file).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) rel = rel.slice(0, -'index.html'.length);
  return `/${rel}`;
};

const pages = new Map(); // route -> {html, title, h1s, canonical, noindex, links}
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const route = routeOf(file);
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '';
  const h1s = [...html.matchAll(/<h1[\s>]/g)].length;
  const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1] ?? '';
  const noindex = /<meta name="robots" content="noindex/.test(html);
  const links = [...html.matchAll(/href="(\/[^"#]*)"/g)].map((m) => m[1].split('?')[0]);
  pages.set(route, { html, title, h1s, canonical, noindex, links, file });
}

console.log(`Routes: ${pages.size} HTML pages`);
const byPrefix = (p) => [...pages.keys()].filter((r) => r.startsWith(p)).length;
console.log(
  `  districts=${byPrefix('/district/')} (incl. print) states=${byPrefix('/state/')} ` +
    `hubs=${['/spring-break/', '/winter-break/', '/first-day-of-school/', '/last-day-of-school/', '/school-holidays/'].filter((r) => pages.has(r)).length}/5 ` +
    `guides=${byPrefix('/guides/')}`,
);

// Required routes. Hub-only structure (Aziz, 2026-12-13): each seasonal
// hub is the single ranking page for its topic; year archive pages are
// added only when 2027-28 data exists (spring 2027 rollover).
const required = [
  '/', '/spring-break/', '/winter-break/',
  '/first-day-of-school/', '/last-day-of-school/',
  '/school-holidays/', '/districts/', '/tools/countdown/', '/tools/compare/',
  '/guides/', '/about/', '/methodology/', '/sources/', '/contact/', '/privacy/', '/terms/', '/disclaimer/',
];
for (const r of required) check(`route ${r}`, pages.has(r));
// No year pages at launch (near-duplicates of the hubs with one year of data)
const yearPages = [
  '/spring-break/2027/', '/winter-break/2026-27/', '/first-day-of-school/2026/',
  '/last-day-of-school/2027/', '/school-holidays/2026-27/',
];
for (const r of yearPages) check(`no year page ${r} (hub-only)`, !pages.has(r));
check('51 state pages', byPrefix('/state/') === 51, `got ${byPrefix('/state/')}`);
check('404 page exists', fs.existsSync(path.join(dist, '404.html')));
for (const asset of ['robots.txt', 'sitemap-index.xml', 'search-index.json', 'data/district-calendars-2026-27.csv', '_headers', 'favicon.svg']) {
  check(`asset ${asset}`, fs.existsSync(path.join(dist, asset)));
}

// Unique titles + single H1 (indexable pages; print pages excluded from title check vs district)
const indexable = [...pages.entries()].filter(([, p]) => !p.noindex);
const titles = new Map();
for (const [route, p] of indexable) {
  if (titles.has(p.title)) check(`unique title ${route}`, false, `duplicates ${titles.get(p.title)}: "${p.title}"`);
  titles.set(p.title, route);
}
check(`unique titles across ${indexable.length} indexable pages`, titles.size === indexable.length);
const badH1 = [...pages.entries()].filter(([, p]) => p.h1s !== 1).map(([r]) => r);
check('exactly one H1 per page', badH1.length === 0, badH1.join(', '));

// Canonicals
const badCanonical = [];
for (const [route, p] of pages) {
  const expected = route === '/404.html' ? `${SITE_URL}/404/` : `${SITE_URL}${route}`;
  if (p.canonical !== expected) badCanonical.push(`${route} -> ${p.canonical} (want ${expected})`);
}
check('canonicals match SITE_URL + route', badCanonical.length === 0, badCanonical.slice(0, 5).join('; '));

// No localhost leakage when SITE_URL is production
if (!SITE_URL.includes('localhost')) {
  const leaks = files.filter(
    (f) => /\.(html|xml|json|txt|csv|ics)$/.test(f) && fs.readFileSync(f, 'utf8').includes('localhost'),
  );
  check('no localhost in dist', leaks.length === 0, leaks.map((f) => path.relative(dist, f)).join(', '));
}

// Sitemap parity: sitemap URLs == indexable routes
const sitemapFiles = files.filter((f) => /sitemap.*\.xml$/.test(path.basename(f)) && !f.endsWith('sitemap-index.xml'));
const sitemapUrls = new Set();
for (const f of sitemapFiles) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) sitemapUrls.add(m[1]);
}
const expectedUrls = new Set(indexable.map(([route]) => `${SITE_URL}${route}`));
const missing = [...expectedUrls].filter((u) => !sitemapUrls.has(u));
const extra = [...sitemapUrls].filter((u) => !expectedUrls.has(u));
check(
  `sitemap parity (${sitemapUrls.size} urls vs ${expectedUrls.size} indexable routes)`,
  missing.length === 0 && extra.length === 0,
  `missing=${missing.slice(0, 5).join(',')} extra=${extra.slice(0, 5).join(',')}`,
);
// lastmod present and not a blanket build date: at least, values parse.
let lastmodCount = 0;
for (const f of sitemapFiles) {
  lastmodCount += [...fs.readFileSync(f, 'utf8').matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].length;
}
check('sitemap lastmod present', lastmodCount === sitemapUrls.size, `${lastmodCount}/${sitemapUrls.size}`);

// JSON-LD parses; no ratings / Event schema
let ldCount = 0;
let ldBad = [];
for (const [route, p] of pages) {
  for (const m of p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    ldCount++;
    try {
      const parsed = JSON.parse(m[1]);
      const text = JSON.stringify(parsed);
      if (text.includes('aggregateRating') || text.includes('"@type":"Event"')) ldBad.push(`${route}: forbidden schema`);
    } catch {
      ldBad.push(`${route}: unparseable JSON-LD`);
    }
  }
}
check(`JSON-LD parses (${ldCount} blocks), no ratings/Event`, ldBad.length === 0, ldBad.join('; '));

// Structured-data fixes (Search Console, 2026-12-14): every Dataset block
// carries the CC BY 4.0 license + name/description(>=50 chars)/url/creator/
// distribution; every BreadcrumbList ListItem carries position, name, and
// an absolute `item` URL (including the current-page crumb).
let datasetCount = 0;
let breadcrumbCount = 0;
const schemaBad = [];
for (const [route, p] of pages) {
  for (const m of p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let parsed;
    try { parsed = JSON.parse(m[1]); } catch { continue; }
    if (parsed['@type'] === 'Dataset') {
      datasetCount++;
      if (parsed.license !== 'https://creativecommons.org/licenses/by/4.0/')
        schemaBad.push(`${route}: Dataset license`);
      if (!parsed.name || !parsed.url || !parsed.creator || !parsed.distribution?.contentUrl)
        schemaBad.push(`${route}: Dataset required fields`);
      if (!parsed.description || parsed.description.length < 50)
        schemaBad.push(`${route}: Dataset description <50 chars`);
    }
    if (parsed['@type'] === 'BreadcrumbList') {
      breadcrumbCount++;
      for (const el of parsed.itemListElement ?? []) {
        if (!el.position || !el.name || !el.item || !el.item.startsWith(`${SITE_URL}/`))
          schemaBad.push(`${route}: BreadcrumbList item missing/invalid`);
      }
    }
  }
}
check(`Dataset JSON-LD license + required fields (${datasetCount} blocks)`,
  datasetCount > 0 && schemaBad.filter((s) => s.includes('Dataset')).length === 0,
  schemaBad.filter((s) => s.includes('Dataset')).slice(0, 8).join('; '));
check(`BreadcrumbList every item has item URL (${breadcrumbCount} blocks)`,
  breadcrumbCount > 0 && schemaBad.filter((s) => s.includes('BreadcrumbList')).length === 0,
  schemaBad.filter((s) => s.includes('BreadcrumbList')).slice(0, 8).join('; '));

// CSP: inline executable scripts must have sha256 hashes in _headers (or none exist)
const headers = fs.readFileSync(path.join(dist, '_headers'), 'utf8');
const inlineScripts = new Set();
for (const [, p] of pages) {
  for (const m of p.html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attrs = m[1];
    if (/type="(application\/ld\+json|application\/json)"/.test(attrs)) continue;
    if (m[2].trim()) inlineScripts.add(m[2]);
  }
}
const unhashed = [...inlineScripts].filter((code) => {
  const hash = crypto.createHash('sha256').update(code).digest('base64');
  return !headers.includes(`'sha256-${hash}'`);
});
check(
  `CSP covers inline scripts (${inlineScripts.size} inline executable script(s))`,
  unhashed.length === 0,
  'run scripts/csp-hash.mjs and update public/_headers',
);
for (const needle of ['Strict-Transport-Security', 'Content-Security-Policy', 'Cross-Origin-Opener-Policy', 'Referrer-Policy', 'X-Content-Type-Options', 'Permissions-Policy', 'immutable']) {
  check(`_headers contains ${needle}`, headers.includes(needle));
}

// robots.txt
const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
check('robots allows Google-Extended + declares sitemap',
  /User-agent: Google-Extended\s*\nAllow: \//.test(robots) && robots.includes(`Sitemap: ${SITE_URL}/sitemap-index.xml`));

// Internal links resolve (pages + static assets)
const assetRoutes = new Set(files.map((f) => `/${path.relative(dist, f).split(path.sep).join('/')}`));
const broken = new Set();
for (const [route, p] of pages) {
  for (const link of p.links) {
    if (link.startsWith('//')) continue;
    const target = link.endsWith('/') || link.includes('.') ? link : `${link}/`;
    if (!pages.has(target) && !assetRoutes.has(target) && !assetRoutes.has(link)) {
      broken.add(`${route} -> ${link}`);
    }
  }
}
check('internal links resolve', broken.size === 0, [...broken].slice(0, 8).join('; '));

// Orphan check: district/state/hub pages linked from >= 2 indexable pages
const inbound = new Map();
for (const [route, p] of indexable) {
  for (const link of new Set(p.links)) {
    if (link === route) continue;
    inbound.set(link, (inbound.get(link) ?? 0) + 1);
  }
}
const mustBeLinked = [...pages.keys()].filter(
  (r) =>
    (r.startsWith('/district/') && !r.endsWith('/print/')) ||
    r.startsWith('/state/') ||
    ['/spring-break/', '/winter-break/', '/first-day-of-school/', '/last-day-of-school/', '/school-holidays/'].includes(r),
);
const orphans = mustBeLinked.filter((r) => (inbound.get(r) ?? 0) < 2);
check(`no orphans among ${mustBeLinked.length} district/state/hub pages (>=2 inbound)`, orphans.length === 0, orphans.slice(0, 8).join(', '));

// ICS per district + search index sanity
const districtRoutes = [...pages.keys()].filter((r) => /^\/district\/[^/]+\/$/.test(r));
const missingIcs = districtRoutes.filter(
  (r) => !fs.existsSync(path.join(dist, r, 'calendar.ics')),
);
check(`ICS file per district (${districtRoutes.length})`, missingIcs.length === 0, missingIcs.join(', '));
const index = JSON.parse(fs.readFileSync(path.join(dist, 'search-index.json'), 'utf8'));
check('search index district count matches district pages', index.districts.length === districtRoutes.length,
  `${index.districts.length} vs ${districtRoutes.length}`);
check('search index has 51 states', index.states.length === 51);

// No "no tracking" claims; editorial identity present
const trackingClaims = [...pages.entries()].filter(([, p]) => /no tracking|we do not track|zero tracking/i.test(p.html)).map(([r]) => r);
check('no "no tracking" claims anywhere', trackingClaims.length === 0, trackingClaims.join(', '));

// No checked-date display anywhere public (Aziz, 2026-12-13): checked_on
// stays in the dataset JSON as internal provenance, but no page, meta,
// schema, search index, CSV, or ICS file may show a checked/last-checked
// date or claim one as a feature.
const checkedDisplay = [];
for (const [route, p] of pages) {
  if (/checked/i.test(p.html)) checkedDisplay.push(route);
}
for (const f of files.filter((f) => /\.(json|csv|ics|txt)$/.test(f))) {
  if (/checked/i.test(fs.readFileSync(f, 'utf8'))) checkedDisplay.push(path.relative(dist, f));
}
check('no checked-date display in dist HTML/JSON/CSV/ICS', checkedDisplay.length === 0,
  checkedDisplay.slice(0, 8).join(', '));

// Enrichment assertions (CONTENT-ENRICHMENT-PLAN.md, 2026-12-13)
const guideRoutes = [...pages.keys()].filter((r) => /^\/guides\/[^/]+\/$/.test(r));
check(`12 guide pages (4 original + 8 enrichment)`, guideRoutes.length === 12, `got ${guideRoutes.length}`);
for (const slug of ['printable-school-calendars', 'how-school-calendars-are-decided',
  'teacher-workdays-and-early-release', 'year-round-vs-traditional-calendars',
  'when-do-schools-start', 'spring-break-travel-planning-by-week',
  'four-day-school-weeks', 'school-holidays-explained']) {
  check(`guide /guides/${slug}/`, pages.has(`/guides/${slug}/`));
  check(`guide image ${slug}.webp`, fs.existsSync(path.join(dist, 'images/guides', `${slug}.webp`)));
}
const districtPages = [...pages.entries()].filter(([r]) => /^\/district\/[^/]+\/$/.test(r));
const withCompare = districtPages.filter(([, p]) => p.html.includes('covered districts)')).length;
check(`district comparison context on >400 pages (${withCompare})`, withCompare > 400);
const withTimeline = districtPages.filter(([, p]) => p.html.includes('Every no-school day')).length;
check(`district no-school timeline on >400 pages (${withTimeline})`, withTimeline > 400);
const withVariant = districtPages.filter(([, p]) =>
  /Year-round calendar|Four-day school week|Modified calendar|Multi-track calendar|Calendars differ by grade level/.test(p.html)).length;
console.log(`  variant explainer (D8) on ${withVariant} district pages`);
check('variant explainer renders where non-trivial (>20, <300 pages)', withVariant > 20 && withVariant < 300);
const home = pages.get('/');
check('homepage data strip + guides row', Boolean(home) && home.html.includes('Most common spring break') && home.html.includes('Guides for parents'));
const springHub = pages.get('/spring-break/');
check('spring hub regional patterns + planning guidance',
  Boolean(springHub) && springHub.html.includes('by region') && springHub.html.includes('Planning around'));
const texas = pages.get('/state/texas/');
check('state distribution charts + extremes',
  Boolean(texas) && texas.html.includes('Spring break weeks in Texas') && texas.html.includes('Median district'));
const largestDistrict = Math.max(...districtPages.map(([, p]) => Buffer.byteLength(p.html)));
check(`largest district page HTML <150KB (${Math.round(largestDistrict / 1024)}KB)`, largestDistrict < 150 * 1024);

// Visual 12-month calendar (Aziz, 2026-12-14): every district page has
// the Calendar at a Glance section with 12 month grids + legend; every
// print page has the same calendar, stays noindex, and no old
// "Print one-pager" wording remains anywhere.
const badVisual = districtPages.filter(([, p]) =>
  !p.html.includes('Calendar at a Glance') ||
  (p.html.match(/class="vc-month"/g) || []).length !== 12 ||
  !p.html.includes('vc-legend') ||
  !p.html.includes('Printable Calendar'));
check(`visual calendar (12 months + legend) on all ${districtPages.length} district pages`,
  badVisual.length === 0, badVisual.map(([r]) => r).slice(0, 8).join(', '));
const printPages = [...pages.entries()].filter(([r]) => /^\/district\/[^/]+\/print\/$/.test(r));
const badPrint = printPages.filter(([, p]) =>
  !p.noindex ||
  (p.html.match(/class="vc-month"/g) || []).length !== 12 ||
  !p.html.includes('vc-legend') ||
  !p.html.includes('Key Dates'));
check(`printable calendar (12 months + legend + key dates, noindex) on all ${printPages.length} print pages`,
  badPrint.length === 0, badPrint.map(([r]) => r).slice(0, 8).join(', '));
const onePagerWording = [...pages.entries()].filter(([, p]) => /one-pager/i.test(p.html)).map(([r]) => r);
check('no stale "one-pager" wording in dist', onePagerWording.length === 0,
  onePagerWording.slice(0, 8).join(', '));

// Contact email (Aziz, 2026-12-13): breakcalendar@gmail.com everywhere,
// no contact@breakcalendar.com placeholder anywhere in dist.
const oldEmail = [];
for (const [route, p] of pages) {
  if (p.html.includes('contact@breakcalendar.com')) oldEmail.push(route);
}
check('no contact@breakcalendar.com placeholder in dist', oldEmail.length === 0,
  oldEmail.slice(0, 8).join(', '));
const contact = pages.get('/contact/');
check('contact page mailto starters use breakcalendar@gmail.com',
  Boolean(contact) && (contact.html.match(/mailto:breakcalendar@gmail\.com\?subject=/g) || []).length >= 3);

// Google tag analytics (Aziz, 2026-12-14): the exact supplied snippet is
// immediately after <head>, once on every HTML page, with no gtag config
// call added. CSP must allow the tag script and Analytics collection.
const googleTagScript = '<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-535HD7V3"></script>';
const googleTagInline = `<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag('js', new Date());\n</script>`;
const badGoogleTagPages = [...pages.entries()]
  .filter(([, p]) =>
    !p.html.includes(`<head>${googleTagScript}${googleTagInline}`) ||
    p.html.split(googleTagScript).length !== 2 ||
    p.html.split(googleTagInline).length !== 2 ||
    /gtag\(['"]config['"]/.test(p.html))
  .map(([route]) => route);
check(`Google tag snippet exact + once immediately after <head> on all ${pages.size} pages`,
  badGoogleTagPages.length === 0, badGoogleTagPages.slice(0, 8).join(', '));
const csp = headers.split('\n').find((line) => line.includes('Content-Security-Policy:')) ?? '';
check('CSP allows Google tag + Analytics endpoints',
  csp.includes("script-src 'self' https://www.googletagmanager.com") &&
  csp.includes('img-src') && csp.includes('https://www.google-analytics.com') &&
  csp.includes('connect-src') && csp.includes('https://region1.google-analytics.com') &&
  csp.includes('https://analytics.google.com'));
const privacy = pages.get('/privacy/');
check('privacy policy discloses Google Analytics container, _ga cookies, 14-month retention, and opt-out',
  Boolean(privacy) && privacy.html.includes('GTM-535HD7V3') &&
  privacy.html.includes('_ga') && privacy.html.includes('14 months') &&
  /opt-out browser add-on/.test(privacy.html));

console.log(`\ncheck-dist: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
