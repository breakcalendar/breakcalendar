#!/usr/bin/env node
// Focused Google tag QA against the production build with public/_headers
// applied. Records whether gtm.js is requested/loaded and separates CSP
// violations from sandbox/external-network failures.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(process.argv[2] ?? path.join(here, '../dist'));
const PORT = 4407;
const BASE = `http://localhost:${PORT}`;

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
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/html' });
    res.end(fs.readFileSync(path.join(DIST, '404.html')));
    return;
  }
  res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});
await new Promise((resolve) => server.listen(PORT, resolve));

const chromeDir = `${process.env.HOME}/.cache/puppeteer/chrome`;
const chrome = fs.readdirSync(chromeDir)
  .map((d) => `${chromeDir}/${d}/chrome-linux64/chrome`)
  .find((p) => fs.existsSync(p));
if (!chrome) throw new Error('No cached Chrome under ~/.cache/puppeteer/chrome');

const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.evaluateOnNewDocument(() => {
  window.__cspViolations = [];
  document.addEventListener('securitypolicyviolation', (event) => {
    window.__cspViolations.push({
      blockedURI: event.blockedURI,
      violatedDirective: event.violatedDirective,
      effectiveDirective: event.effectiveDirective,
    });
  });
});

let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
};

const googleRequests = [];
const googleResponses = [];
const googleFailures = [];
const consoleErrors = [];
const pageErrors = [];
page.on('request', (request) => {
  if (/googletagmanager\.com|google-analytics\.com|analytics\.google\.com/.test(request.url())) {
    googleRequests.push(request.url());
  }
});
page.on('response', (response) => {
  if (/googletagmanager\.com|google-analytics\.com|analytics\.google\.com/.test(response.url())) {
    googleResponses.push(`${response.status()} ${response.url()}`);
  }
});
page.on('requestfailed', (request) => {
  if (/googletagmanager\.com|google-analytics\.com|analytics\.google\.com/.test(request.url())) {
    googleFailures.push(`${request.failure()?.errorText ?? 'unknown'} ${request.url()}`);
  }
});
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => pageErrors.push(String(error)));

async function visit(urlPath, width) {
  await page.setViewport({ width, height: 900 });
  const response = await page.goto(`${BASE}${urlPath}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await new Promise((resolve) => setTimeout(resolve, 5000));
  check(`${urlPath} @${width} status 200`, response.status() === 200, `got ${response.status()}`);
  const state = await page.evaluate(() => {
    const scripts = [...document.head.querySelectorAll('script')];
    const tagScripts = scripts.filter((s) => s.src.includes('googletagmanager.com/gtm.js?id=GTM-535HD7V3'));
    return {
      firstHeadChild: document.head.firstElementChild?.outerHTML ?? '',
      tagCount: tagScripts.length,
      dataLayerLength: Array.isArray(window.dataLayer) ? window.dataLayer.length : -1,
      firstDataLayerCommand: window.dataLayer?.[0]?.[0] ?? null,
      cspViolations: window.__cspViolations ?? [],
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      bodyText: document.body.innerText,
    };
  });
  check(`${urlPath} Google tag is first in head and appears once`,
    state.firstHeadChild === '<script async="" src="https://www.googletagmanager.com/gtm.js?id=GTM-535HD7V3"></script>' && state.tagCount === 1,
    JSON.stringify(state.firstHeadChild));
  check(`${urlPath} dataLayer initialized with js command`,
    state.dataLayerLength > 0 && state.firstDataLayerCommand === 'js',
    JSON.stringify(state));
  check(`${urlPath} no CSP violations`, state.cspViolations.length === 0,
    JSON.stringify(state.cspViolations));
  check(`${urlPath} @${width} no horizontal overflow`, state.overflow <= 1, `overflow ${state.overflow}px`);
  return state;
}

await visit('/', 1280);
const privacy = await visit('/privacy/', 390);
check('privacy page discloses container, _ga cookies, retention settings, and opt-out',
  privacy.bodyText.includes('GTM-535HD7V3') &&
  privacy.bodyText.includes('_ga') &&
  privacy.bodyText.includes('retention settings configured') &&
  privacy.bodyText.includes('Google Analytics opt-out browser add-on'));

const cspConsoleErrors = consoleErrors.filter((e) => /Content Security Policy|Refused to (load|execute|connect)/i.test(e));
const ownConsoleErrors = consoleErrors.filter((e) =>
  !/Content Security Policy|Refused to (load|execute|connect)|Failed to load resource|net::ERR_/i.test(e));
check('no CSP console errors', cspConsoleErrors.length === 0, cspConsoleErrors.join(' | '));
check('no page errors from site code', pageErrors.length === 0, pageErrors.join(' | '));
check('no non-network console errors from site code', ownConsoleErrors.length === 0, ownConsoleErrors.join(' | '));
check('gtm.js request attempted', googleRequests.some((u) => u.includes('/gtm.js?id=GTM-535HD7V3')),
  googleRequests.join(', '));

console.log(`Google requests observed: ${googleRequests.length}`);
for (const item of googleRequests) console.log(`  REQUEST ${item}`);
for (const item of googleResponses) console.log(`  RESPONSE ${item}`);
for (const item of googleFailures) console.log(`  FAILED ${item}`);
if (consoleErrors.length) {
  console.log('Console errors observed (classified above):');
  for (const item of consoleErrors) console.log(`  ${item}`);
}

await browser.close();
server.close();
console.log(`\nQA analytics: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
