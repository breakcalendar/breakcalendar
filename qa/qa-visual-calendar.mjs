#!/usr/bin/env node
// Focused QA: visual 12-month calendar on district + print pages.
// Serves dist/ with public/_headers applied, like qa.mjs.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(here, '../dist');
const SHOTS = path.resolve(here, '../qa-screenshots');
const PORT = 4407;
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

// District page at desktop / tablet / phone widths.
for (const [width, expectedCols] of [[1280, 4], [1024, 3], [768, 2], [390, 1], [320, 1]]) {
  await page.setViewport({ width, height: 1100 });
  await page.goto(`${BASE}/district/houston-isd/`, { waitUntil: 'networkidle0' });
  const info = await page.evaluate(() => {
    const months = document.querySelector('.vc-months');
    const winter = document.querySelector('td.vc-winter');
    const first = document.querySelector('td.vc-first');
    return {
      heading: [...document.querySelectorAll('h2')].some((h) => h.textContent.includes('Calendar at a Glance')),
      monthCount: document.querySelectorAll('.vc-month').length,
      legendItems: document.querySelectorAll('.vc-legend li').length,
      cols: getComputedStyle(months).gridTemplateColumns.split(' ').length,
      winterTitle: winter?.getAttribute('title') ?? '',
      winterBg: winter ? getComputedStyle(winter).backgroundColor : '',
      firstTitle: first?.getAttribute('title') ?? '',
      printButton: [...document.querySelectorAll('a')].some((a) => a.textContent.trim() === 'Printable Calendar'),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
  check(`district ${width}px heading + 12 months`, info.heading && info.monthCount === 12, JSON.stringify(info));
  check(`district ${width}px legend present`, info.legendItems >= 5, `got ${info.legendItems}`);
  check(`district ${width}px ${expectedCols} month columns`, info.cols === expectedCols, `got ${info.cols}`);
  check(`district ${width}px no horizontal overflow`, !info.overflow);
  if (width === 1280) {
    check('winter day tooltip + color', /Winter break/.test(info.winterTitle) && info.winterBg === 'rgb(169, 210, 234)', JSON.stringify(info));
    check('first day marker tooltip', /First day of school/.test(info.firstTitle), info.firstTitle);
    check('Printable Calendar button', info.printButton);
    const section = await page.$('.vc');
    await section.scrollIntoView();
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(SHOTS, 'visual-calendar-district-1280.png') });
  }
  if (width === 390) {
    const section = await page.$('.vc');
    await section.scrollIntoView();
    await new Promise((r) => setTimeout(r, 300));
    await page.screenshot({ path: path.join(SHOTS, 'visual-calendar-district-390.png') });
  }
}

// A district with contingency + early release marks (Stafford County VA).
await page.setViewport({ width: 1280, height: 1100 });
await page.goto(`${BASE}/district/stafford-county-public-schools/`, { waitUntil: 'networkidle0' });
const stafford = await page.evaluate(() => ({
  contingency: document.querySelectorAll('td.vc-contingency').length,
  contingencyTitle: document.querySelector('td.vc-contingency')?.getAttribute('title') ?? '',
  legendText: document.querySelector('.vc-legend')?.textContent ?? '',
}));
check('contingency days hatched + labeled', stafford.contingency > 0 && /contingency/i.test(stafford.contingencyTitle), JSON.stringify(stafford));
check('legend explains contingency', /school in session unless activated/.test(stafford.legendText));

// Print page: screen view + print emulation to PDF.
await page.setViewport({ width: 1280, height: 1100 });
await page.goto(`${BASE}/district/houston-isd/print/`, { waitUntil: 'networkidle0' });
const printInfo = await page.evaluate(() => ({
  monthCount: document.querySelectorAll('.vc-month').length,
  brand: document.querySelector('.print-brand')?.textContent ?? '',
  keyDates: document.body.innerText.includes('Key Dates'),
  noindex: Boolean(document.querySelector('meta[name="robots"][content*="noindex"]')),
  overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
}));
check('print page 12 months + branding + key dates + noindex',
  printInfo.monthCount === 12 && /BreakCalendar/.test(printInfo.brand) && printInfo.keyDates && printInfo.noindex,
  JSON.stringify(printInfo));
check('print page no horizontal overflow', !printInfo.overflow);
await page.screenshot({ path: path.join(SHOTS, 'visual-calendar-print-1280.png'), fullPage: false });
await page.emulateMediaType('print');
const printCols = await page.evaluate(() =>
  getComputedStyle(document.querySelector('.vc-months')).gridTemplateColumns.split(' ').length);
check('print stylesheet 4 month columns', printCols === 4, `got ${printCols}`);
await page.pdf({
  path: path.join(SHOTS, 'visual-calendar-print-houston.pdf'),
  landscape: true,
  printBackground: true,
  format: 'Letter',
});
check('print PDF generated', fs.existsSync(path.join(SHOTS, 'visual-calendar-print-houston.pdf')));
await page.emulateMediaType('screen');

const realErrors = errors.filter((e) => !/ERR_TUNNEL|googletagmanager|google-analytics/.test(e));
check('zero console/CSP errors (excluding sandbox-blocked Google)', realErrors.length === 0, realErrors.join('; '));

await browser.close();
server.close();
console.log(`\nqa-visual-calendar: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
