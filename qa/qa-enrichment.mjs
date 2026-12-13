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
const PORT = 4401;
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
// Enrichment QA (CONTENT-ENRICHMENT-PLAN.md): homepage data strip/guides,
// hub charts+regions+planning, state charts, district D1-D9, guide FAQs.
const pagesToCheck = [
  ['/', ['Most common spring break', 'Guides for parents']],
  ['/spring-break/', ['by region', 'Planning around', 'most common']],
  ['/winter-break/', ['by region', 'Planning around']],
  ['/state/texas/', ['Spring break weeks in Texas', 'Median district', 'Largest covered Texas districts']],
  ['/state/vermont/', ['Vermont']],
  ['/district/houston-isd/', ['Break lengths and how Houston ISD compares', 'Every no-school day', 'vs other Texas districts', 'Counting down']],
  ['/guides/printable-school-calendars/', ['Common questions']],
  ['/guides/four-day-school-weeks/', ['Common questions']],
  ['/guides/', ['Printable']],
];
for (const width of [1280, 390, 320]) {
  for (const [urlPath, needles] of pagesToCheck) {
    await visit(urlPath, width, width === 1280 && urlPath === '/district/houston-isd/' ? 'enriched-district-1280.png' : undefined);
    const text = await page.evaluate(() => document.body.innerText);
    for (const needle of needles) {
      check(`${urlPath} @${width} contains "${needle}"`, text.toLowerCase().includes(needle.toLowerCase()));
    }
  }
}
// Countdown strip client recompute present + guide hero image loads
await visit('/district/houston-isd/', 390, 'enriched-district-390.png');
const stripItems = await page.$$eval('[data-strip-item]', (els) => els.map((e) => e.textContent));
check('countdown strip items rendered', stripItems.length >= 2, stripItems.join(' | '));
await visit('/guides/printable-school-calendars/', 1280);
const heroOk = await page.$eval('.guide-hero', (img) => img.complete && img.naturalWidth > 0).catch(() => false);
check('guide hero image loads', heroOk === true);
// Mobile hamburger preserved
await visit('/', 390);
const menuVisible = await page.$eval('.nav-toggle', (el) => getComputedStyle(el).display !== 'none').catch(() => false);
check('mobile hamburger preserved @390', menuVisible === true);

check('zero console/page errors', errors.length === 0, errors.slice(0, 5).join('; '));
await browser.close();
server.close();
console.log(`\nqa-enrichment: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
