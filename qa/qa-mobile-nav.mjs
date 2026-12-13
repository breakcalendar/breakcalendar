#!/usr/bin/env node
// Focused mobile-nav QA: hamburger at ≤56rem, inline nav on desktop.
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
const state = () => page.evaluate(() => {
  const menu = document.querySelector('details.nav-menu');
  const toggle = document.querySelector('.nav-toggle');
  const inline = document.querySelector('.main-nav');
  const vis = (el) => !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
  return {
    menuVisible: vis(menu),
    inlineVisible: vis(inline),
    open: menu?.open ?? false,
    expanded: toggle?.getAttribute('aria-expanded'),
    controls: toggle?.getAttribute('aria-controls'),
    toggleH: toggle?.getBoundingClientRect().height ?? 0,
    panelVisible: vis(document.querySelector('.mobile-nav')),
    linkCount: document.querySelectorAll('.mobile-nav a').length,
    minLinkH: Math.min(...[...document.querySelectorAll('.mobile-nav a')].map((a) => a.getBoundingClientRect().height)),
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    focusIsToggle: document.activeElement === toggle,
    panelW: document.querySelector('.mobile-nav')?.getBoundingClientRect().width ?? 0,
  };
});

// Desktop: inline nav, no hamburger
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
let s = await state();
check('1280 inline nav visible', s.inlineVisible);
check('1280 hamburger hidden', !s.menuVisible);
check('1280 no overflow', !s.overflow);

// Mobile widths: hamburger visible, inline hidden, panel closed initially
for (const width of [768, 640, 480, 390, 320]) {
  await page.setViewport({ width, height: 900 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
  s = await state();
  check(`${width} hamburger visible`, s.menuVisible);
  check(`${width} inline nav hidden`, !s.inlineVisible);
  check(`${width} menu closed initially`, !s.open && s.expanded === 'false' && !s.panelVisible);
  check(`${width} toggle ≥44px`, s.toggleH >= 44, `h=${s.toggleH}`);
  check(`${width} no overflow`, !s.overflow);
  if (width === 390) await page.screenshot({ path: path.join(SHOTS, 'mobile-nav-closed-390.png') });
}

// Interaction at 390: open, aria, links, Escape, outside click, link click
await page.setViewport({ width: 390, height: 900 });
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
await page.click('.nav-toggle');
s = await state();
check('390 tap opens menu', s.open && s.panelVisible);
check('390 aria-expanded=true when open', s.expanded === 'true');
check('390 aria-controls=mobile-nav', s.controls === 'mobile-nav');
check('390 panel has 7 links', s.linkCount === 7, `n=${s.linkCount}`);
check('390 links ≥44px tall', s.minLinkH >= 44, `h=${s.minLinkH}`);
check('390 no overflow when open', !s.overflow);
check('390 panel spans viewport width', Math.round(s.panelW) === 390, `w=${s.panelW}`);
await page.screenshot({ path: path.join(SHOTS, 'mobile-nav-open-390.png') });

await page.keyboard.press('Escape');
s = await state();
check('Escape closes menu', !s.open && s.expanded === 'false');
check('Escape returns focus to toggle', s.focusIsToggle);

await page.click('.nav-toggle');
await page.mouse.click(30, 700); // outside header/menu
s = await state();
check('outside click closes menu', !s.open);

await page.click('.nav-toggle');
await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.click('.mobile-nav a[href="/districts/"]')]);
check('link click navigates', page.url() === `${BASE}/districts/`, page.url());
s = await state();
check('menu closed after navigation', !s.open);

// No-JS: disclosure still opens (native details)
const page2 = await browser.newPage();
await page2.setJavaScriptEnabled(false);
await page2.setViewport({ width: 390, height: 900 });
await page2.goto(`${BASE}/`, { waitUntil: 'load' });
await page2.click('.nav-toggle');
const noJs = await page2.evaluate(() => ({
  open: document.querySelector('details.nav-menu')?.open ?? false,
  links: document.querySelectorAll('.mobile-nav a').length,
}));
check('no-JS menu opens natively', noJs.open && noJs.links === 7);
await page2.close();

check('zero console/CSP errors', errors.length === 0, errors.join(' | '));
console.log(`\nqa-mobile-nav: ${pass} passed, ${fail} failed`);
await browser.close();
server.close();
process.exit(fail ? 1 : 0);
