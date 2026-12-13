#!/usr/bin/env node
// Print sha256 hashes for any inline executable scripts in dist, for the
// CSP script-src directive in public/_headers. The site is built to have
// none (all JS is bundled to /_astro/*); run this if that ever changes,
// paste the hashes into _headers, rebuild, and re-run check-dist.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = process.argv[2] ?? path.join(root, 'dist');

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const hashes = new Set();
for (const file of walk(dist)) {
  const html = fs.readFileSync(file, 'utf8');
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type="(application\/ld\+json|application\/json)"/.test(m[1])) continue;
    if (!m[2].trim()) continue;
    hashes.add(`'sha256-${crypto.createHash('sha256').update(m[2]).digest('base64')}'`);
  }
}

if (hashes.size === 0) {
  console.log('No inline executable scripts in dist — CSP script-src needs no hashes.');
} else {
  console.log('Add to script-src in public/_headers:');
  for (const h of hashes) console.log(`  ${h}`);
}
