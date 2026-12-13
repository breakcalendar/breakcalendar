#!/usr/bin/env node
// Focused QA: contact email breakcalendar@gmail.com (Aziz, 2026-12-13).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(here, '../dist');
const PORT = 4401;
const BASE = `http://localhost:${PORT}`;
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ics': 'text/calendar', '.csv': 'text/csv' };
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, BASE).pathname);
  let file = path.join(DIST, urlPath);
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(PORT, r));

const chromeDir = `${process.env.HOME}/.cache/puppeteer/chrome`;
const chrome = fs.readdirSync(chromeDir).map((d) => `${chromeDir}/${d}/chrome-linux64/chrome`).find((p) => fs.existsSync(p));
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
let pass = 0, fail = 0;
const check = (name, cond, detail = '') => { cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`)); };
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

for (const width of [1280, 390]) {
  await page.setViewport({ width, height: 900 });
  await page.goto(`${BASE}/contact/`, { waitUntil: 'networkidle0' });
  const mailtos = await page.$$eval('a[href^="mailto:"]', (as) => as.map((a) => a.getAttribute('href')));
  check(`contact @${width}: 3 starters + plain mailto all breakcalendar@gmail.com`,
    mailtos.length >= 4 && mailtos.every((h) => h.startsWith('mailto:breakcalendar@gmail.com')), mailtos.join(' | '));
  check(`contact @${width}: starters keep prefilled subject/body`,
    mailtos.filter((h) => h.includes('subject=') && h.includes('body=')).length >= 3);
  const bodyText = await page.evaluate(() => document.body.innerText);
  check(`contact @${width}: no old placeholder shown`, !bodyText.includes('contact@breakcalendar.com'));
  check(`contact @${width}: new email visible`, bodyText.includes('breakcalendar@gmail.com'));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  check(`contact @${width}: no horizontal overflow`, !overflow);

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
  const homeText = await page.evaluate(() => document.body.innerText);
  check(`homepage @${width}: no old placeholder`, !homeText.includes('contact@breakcalendar.com'));
}
check('zero console/page errors', errors.length === 0, errors.join(' | '));
console.log(`\nqa-contact-email: ${pass} passed, ${fail} failed`);
await browser.close();
server.close();
process.exit(fail ? 1 : 0);
