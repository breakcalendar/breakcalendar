#!/usr/bin/env node
// Focused homepage QA: hub grid 3-per-row, Coming Up Next cards.
// Serves dist/ with public/_headers applied, like qa.mjs.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(here, '../dist');
const SHOTS = path.resolve(here, '../qa-screenshots');
const PORT = 4401;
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

for (const [width, expectedCols] of [[1440, 3], [1280, 3], [768, 2], [390, 1], [320, 1]]) {
  await page.setViewport({ width, height: 1000 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
  const info = await page.evaluate(() => {
    const grids = [...document.querySelectorAll('.grid-cards')];
    const cols = grids.map((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
    const rows = grids.map((g) => [...g.children].map((c) => Math.round(c.getBoundingClientRect().top)));
    return {
      cols,
      rowCounts: rows.map((tops) => [...new Set(tops)].map((t) => tops.filter((x) => x === t).length)),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      oldSection: document.body.innerText.includes('Recently verified districts'),
      heading: [...document.querySelectorAll('h2')].map((h) => h.textContent.trim()),
      cards: [...document.querySelectorAll('[data-coming-up]')].map((c) => ({
        name: c.querySelector('h3 a')?.textContent.trim(),
        href: c.querySelector('h3 a')?.getAttribute('href'),
        chip: c.querySelector('[data-coming-up-chip]')?.textContent.trim(),
        dates: c.querySelector('[data-coming-up-detail]')?.textContent.trim(),
      })),
    };
  });
  check(`@${width} hub+featured grids ${expectedCols} cols`, info.cols.length === 3 && info.cols.every((c) => c === expectedCols), JSON.stringify(info.cols));
  if (expectedCols === 3) check(`@${width} rows are 3+3 (+3 guides)`, JSON.stringify(info.rowCounts) === JSON.stringify([[3,3],[3,3],[3]]), JSON.stringify(info.rowCounts));
  check(`@${width} no horizontal overflow`, !info.overflow);
  check(`@${width} old section gone, Coming Up Next present`, !info.oldSection && info.heading.includes('Coming Up Next'));
  if (width === 1280) {
    console.log('CARDS', JSON.stringify(info.cards, null, 1));
    check('6 featured cards', info.cards.length === 6);
    check('NYC chip client-computed', /^Winter break · in \d+ days$/.test(info.cards[0].chip), info.cards[0].chip);
    await page.screenshot({ path: path.join(SHOTS, 'home-desktop-1280.png'), fullPage: true });
  }
  if (width === 390) await page.screenshot({ path: path.join(SHOTS, 'home-mobile-390.png'), fullPage: true });
}
check('zero console/CSP errors', errors.length === 0, errors.join(' | '));
await browser.close();
server.close();
console.log(`\nHomepage QA: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
