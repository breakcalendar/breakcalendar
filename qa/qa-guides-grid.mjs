#!/usr/bin/env node
// Focused QA: guides grids 3-per-row + no checked-date display.
// Serves dist/ with public/_headers applied, like qa.mjs.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(here, '../dist');
const SHOTS = path.resolve(here, '../qa-screenshots');
const PORT = 4402;
const BASE = `http://localhost:${PORT}`;

const headers = {};
let inRoot = false;
for (const line of fs.readFileSync(path.join(DIST, '_headers'), 'utf8').split('\n')) {
  if (/^\/\*\s*$/.test(line)) inRoot = true;
  else if (/^\//.test(line)) inRoot = false;
  else if (inRoot && /^\s+[^#]/.test(line)) {
    const i = line.indexOf(':');
    if (i > 0) headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, BASE).pathname);
  let file = path.join(DIST, urlPath);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404, headers); res.end('not found'); return; }
  res.writeHead(200, { ...headers, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(PORT, r));

const chromeDir = `${process.env.HOME}/.cache/puppeteer/chrome`;
const chrome = fs.readdirSync(chromeDir).map((d) => `${chromeDir}/${d}/chrome-linux64/chrome`).find((p) => fs.existsSync(p));
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

let pass = 0, fail = 0;
const check = (name, cond, detail = '') => { cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`)); };

const gridInfo = () => page.evaluate(() => {
  const grids = [...document.querySelectorAll('.grid-cards')];
  return {
    cols: grids.map((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length),
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    checkedText: /checked/i.test(document.body.innerText),
  };
});

for (const [width, expected] of [[1280, 3], [768, 2], [390, 1], [320, 1]]) {
  await page.setViewport({ width, height: 1000 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
  const home = await gridInfo();
  check(`home @${width} all card grids ${expected} cols (incl. guides row)`,
    home.cols.length === 3 && home.cols.every((c) => c === expected), JSON.stringify(home.cols));
  check(`home @${width} no overflow, no checked text`, !home.overflow && !home.checkedText);

  await page.goto(`${BASE}/guides/`, { waitUntil: 'networkidle0' });
  const guides = await gridInfo();
  check(`guides index @${width} grid ${expected} cols`,
    guides.cols.length === 1 && guides.cols[0] === expected, JSON.stringify(guides.cols));
  check(`guides index @${width} no overflow, no checked text`, !guides.overflow && !guides.checkedText);

  if (width === 1280) {
    await page.screenshot({ path: path.join(SHOTS, 'guides-index-1280.png'), fullPage: false });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
    const section = await page.evaluateHandle(() =>
      [...document.querySelectorAll('section')].find((s) => s.querySelector('h2')?.textContent.trim() === 'Guides for parents'));
    await section.asElement().screenshot({ path: path.join(SHOTS, 'home-guides-row-1280.png') });
  }
}

// Guide page "More guides" row + district source block
await page.setViewport({ width: 1280, height: 1000 });
await page.goto(`${BASE}/guides/printable-school-calendars/`, { waitUntil: 'networkidle0' });
const more = await gridInfo();
check('guide page More guides grid 3 cols @1280', more.cols.length === 1 && more.cols[0] === 3, JSON.stringify(more.cols));

await page.goto(`${BASE}/district/houston-isd/`, { waitUntil: 'networkidle0' });
const district = await page.evaluate(() => {
  const block = document.querySelector('.source-block');
  return {
    blockText: block?.innerText ?? '',
    hasOfficialLink: Boolean(block?.querySelector('a[href^="http"]')),
    checkedText: /checked/i.test(document.body.innerText),
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  };
});
check('district source block present, no checked date', district.blockText.includes('Source') && !/checked/i.test(district.blockText), district.blockText.slice(0, 200));
check('district official source link kept', district.hasOfficialLink);
check('district page no checked text anywhere', !district.checkedText && !district.overflow);
console.log('SOURCE BLOCK:', district.blockText.replace(/\n+/g, ' | ').slice(0, 300));

for (const width of [390, 320]) {
  await page.setViewport({ width, height: 900 });
  await page.goto(`${BASE}/district/houston-isd/`, { waitUntil: 'networkidle0' });
  const m = await gridInfo();
  check(`district @${width} no overflow, no checked text`, !m.overflow && !m.checkedText);
}

check('zero console/CSP errors', errors.length === 0, errors.join(' | '));
await browser.close();
server.close();
console.log(`\nGuides-grid QA: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
