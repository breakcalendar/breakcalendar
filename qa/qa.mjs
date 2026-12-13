#!/usr/bin/env node
// Browser QA against the production build with public/_headers applied.
// Usage: node qa/qa.mjs [distDir] [screenshotDir]
// Defaults: ../dist and ../qa-screenshots relative to this file.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(process.argv[2] ?? path.join(here, '../dist'));
const SHOTS = path.resolve(process.argv[3] ?? path.join(here, '../qa-screenshots'));
fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 4399;
const BASE = `http://localhost:${PORT}`;

// Parse the /* block of dist/_headers and apply it to every response.
function parseHeaders() {
  const text = fs.readFileSync(path.join(DIST, '_headers'), 'utf8');
  const headers = {};
  let inRoot = false;
  for (const line of text.split('\n')) {
    if (/^\/\*\s*$/.test(line)) inRoot = true;
    else if (/^\//.test(line)) inRoot = false;
    else if (inRoot && /^\s+[^#]/.test(line)) {
      const idx = line.indexOf(':');
      if (idx > 0) headers[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return headers;
}
const SECURITY_HEADERS = parseHeaders();

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.xml': 'application/xml',
  '.txt': 'text/plain', '.json': 'application/json', '.ics': 'text/calendar',
  '.csv': 'text/csv',
};
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, BASE).pathname);
  let file = path.join(DIST, urlPath);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    const notFound = path.join(DIST, '404.html');
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/html' });
    res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : 'not found');
    return;
  }
  res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(PORT, r));

const chromeDir = `${process.env.HOME}/.cache/puppeteer/chrome`;
const chrome = fs
  .readdirSync(chromeDir)
  .map((d) => `${chromeDir}/${d}/chrome-linux64/chrome`)
  .find((p) => fs.existsSync(p));
if (!chrome) throw new Error('No cached Chrome under ~/.cache/puppeteer/chrome');
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();

let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});

const index = JSON.parse(fs.readFileSync(path.join(DIST, 'search-index.json'), 'utf8'));
const district = index.districts.find((d) => d.state === 'TX') ?? index.districts[0];
const stateSlug = index.states.find((s) => s.code === district?.state)?.slug ?? 'texas';
console.log(`QA district: ${district?.short} (${district?.slug}), state page: ${stateSlug}`);

async function visit(urlPath, width, shotName) {
  await page.setViewport({ width, height: 900 });
  const res = await page.goto(`${BASE}${urlPath}`, { waitUntil: 'networkidle0' });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${urlPath} @${width} status 200`, res.status() === 200, `got ${res.status()}`);
  check(`${urlPath} @${width} no horizontal overflow`, overflow <= 1, `overflow ${overflow}px`);
  if (shotName) await page.screenshot({ path: path.join(SHOTS, shotName), fullPage: false });
  return res;
}

// Homepage + search interaction
await visit('/', 1280, 'home-1280.png');
const h1 = await page.$eval('h1', (el) => el.textContent.trim());
check('homepage H1', /school break dates/i.test(h1), h1);
if (district) {
  const query = district.short.split(' ')[0].toLowerCase();
  await page.type('[data-search-input]', query);
  await page.waitForSelector('[data-search-results]:not([hidden]) li a', { timeout: 5000 }).catch(() => null);
  const resultCount = await page.$$eval('[data-search-results] li', (els) => els.length).catch(() => 0);
  check(`search "${query}" returns results`, resultCount > 0, `count=${resultCount}`);
  await page.screenshot({ path: path.join(SHOTS, 'home-search-1280.png') });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  const expanded = await page.$eval('[data-search-input]', (el) => el.getAttribute('aria-expanded'));
  check('search aria-expanded true', expanded === 'true');
  await page.keyboard.press('Escape');
  const hiddenAfterEsc = await page.$eval('[data-search-results]', (el) => el.hidden);
  check('search Escape closes results', hiddenAfterEsc === true);
  // Reopen and Enter to navigate
  await page.focus('[data-search-input]');
  await page.evaluate(() => {
    const input = document.querySelector('[data-search-input]');
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.type('[data-search-input]', query);
  await page.waitForSelector('[data-search-results]:not([hidden]) li a', { timeout: 5000 }).catch(() => null);
  await new Promise((r) => setTimeout(r, 300));
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 8000 }).catch(() => null),
    page.keyboard.press('Enter'),
  ]);
  check('search Enter navigates to a district/state page', /\/(district|state)\//.test(page.url()), page.url());
}
await visit('/', 390, 'home-390.png');
await visit('/', 320, 'home-320.png');

// Hub, state, district, print
await visit('/spring-break/', 1280, 'hub-spring-1280.png');
const hubText = await page.$eval('main', (el) => el.textContent);
check('spring hub shows denominator copy', /of \d+ (covered )?districts/.test(hubText));
await visit(`/state/${stateSlug}/`, 390, 'state-390.png');
// Ohio was uncovered at top-100, populated in the top-300 expansion.
await visit('/state/ohio/', 1280, 'state-ohio-1280.png');
const ohText = await page.$eval('main', (el) => el.textContent);
check('newly covered state page lists districts', /Columbus/.test(ohText));
// Vermont was uncovered at top-300; populated in the top-500 expansion.
await visit('/state/vermont/', 1280, 'state-vermont-1280.png');
const vtText = await page.$eval('main', (el) => el.textContent);
check('previously empty state page now lists districts', /Champlain Valley/.test(vtText) && /Burlington/.test(vtText));
// Wyoming likewise (state-coverage additions).
await visit('/state/wyoming/', 390);
const wyText = await page.$eval('main', (el) => el.textContent);
check('wyoming state page lists districts', /Laramie County|Natrona/.test(wyText));
// Homepage coverage stat line is data-computed.
await visit('/', 1280);
const homeText = await page.$eval('main', (el) => el.textContent);
check('coverage stat line shows all 50 states + DC', /\d+ Districts · All 50 States \+ DC · Verified from Official Calendars/.test(homeText));
// New top-300 district page (Boston, rank 107) with countdown + ICS.
await visit('/district/boston-public-schools/', 390, 'district-boston-390.png');
const bosDays = await page.$eval('[data-countdown-days]', (el) => el.textContent.trim()).catch(() => '');
check('new district countdown shows a value', bosDays.length > 0, bosDays);
const bosIcs = await page.$$eval('a', (els) => els.some((a) => a.href.endsWith('/calendar.ics')));
check('new district page links ICS download', bosIcs);

if (district) {
  await visit(`/district/${district.slug}/`, 1280, 'district-1280.png');
  const days = await page.$eval('[data-countdown-days]', (el) => el.textContent.trim());
  check('countdown shows a value', days.length > 0 && days !== '', days);
  const detail = await page.$eval('[data-countdown-detail]', (el) => el.textContent.trim());
  check('countdown detail mentions a break/date', detail.length > 10, detail);
  const hasIcs = await page.$$eval('a', (els) => els.some((a) => a.href.endsWith('/calendar.ics')));
  check('district page links ICS download', hasIcs);
  await visit(`/district/${district.slug}/`, 320);
  await visit(`/district/${district.slug}/print/`, 1280, 'district-print-1280.png');
  const printBtn = await page.$('[data-print]');
  check('print page has print button', Boolean(printBtn));
}

// Tools
await visit('/tools/countdown/', 1280, 'tools-countdown-1280.png');
await visit('/tools/compare/', 1280, 'tools-compare-1280.png');
if (index.districts.length >= 2) {
  await page.waitForSelector('[data-compare-output] table', { timeout: 5000 }).catch(() => null);
  const compareText = await page.$eval('[data-compare-output]', (el) => el.textContent).catch(() => '');
  check('compare renders side-by-side table', /Spring break/.test(compareText));
  check('compare shows shared break days', /Shared break days/.test(compareText));
  // Change second picker and confirm re-render
  const secondSlug = index.districts[1].slug;
  await page.select('[data-compare-b]', secondSlug);
  await new Promise((r) => setTimeout(r, 300));
  check('compare URL updates with selection', page.url().includes(`b=${secondSlug}`), page.url());
}
await visit('/tools/compare/', 320);
await visit('/guides/', 390, 'guides-390.png');
const guideImg = await page.$eval('.guide-card img', (el) => ({ src: el.getAttribute('src'), ok: el.complete && el.naturalWidth > 0 })).catch(() => null);
check('guide featured image loads (WebP)', Boolean(guideImg?.ok && guideImg.src.endsWith('.webp')), JSON.stringify(guideImg));
await visit('/privacy/', 1280);
await page.setViewport({ width: 1280, height: 900 });
const notFoundRes = await page.goto(`${BASE}/no-such-page/`, { waitUntil: 'networkidle0' });
check('/no-such-page/ returns 404', notFoundRes.status() === 404, `got ${notFoundRes.status()}`);
const notFoundH1 = await page.$eval('h1', (el) => el.textContent.trim()).catch(() => '');
check('404 page renders styled message', /on break/i.test(notFoundH1), notFoundH1);

// Security headers present on responses
const headerRes = await fetch(`${BASE}/`);
check('CSP header applied', (headerRes.headers.get('content-security-policy') ?? '').includes("script-src 'self'"));
check('HSTS header applied', Boolean(headerRes.headers.get('strict-transport-security')));

// The deliberate /no-such-page/ visit logs one expected 404 resource error.
const realErrors = errors.filter((e) => !/status of 404/.test(e));
check('zero console/page/CSP errors', realErrors.length === 0, realErrors.slice(0, 5).join(' | '));

await browser.close();
server.close();
console.log(`\nQA: ${pass} passed, ${fail} failed. Screenshots in ${SHOTS}`);
process.exit(fail ? 1 : 0);
