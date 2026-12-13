# BreakCalendar

US school break dates verified district by district from official published
calendars. Astro + TypeScript, static output, Cloudflare Workers-ready.
Brand: BreakCalendar · Domain: breakcalendar.com · Identity: BreakCalendar
Editorial Team (no personal name). Spec: `BUILD-PLAN.md` and
`DATASET-SPEC.md` in the goal files.

## Develop

```bash
npm install
npm run dev          # http://localhost:4321
npm test             # unit tests (node --test, src/lib logic)
npm run validate     # dataset validation only
```

## Build

```bash
SITE_URL=https://breakcalendar.com npm run build
SITE_URL=https://breakcalendar.com npm run check-dist   # dist verification
node qa/qa.mjs                                          # browser QA on dist/
```

- `npm run build` runs `scripts/validate-dataset.mjs` first and **fails on
  dataset violations** (schema + DATASET-SPEC §5 semantic rules). Warnings
  (weekday sanity, seasonal windows, instructional-day plausibility,
  checked-on freshness >120 days) flag records for human review without
  blocking.
- `SITE_URL` env var sets canonicals/OG/sitemap/robots origin. Unset, it
  falls back to `http://localhost:4321`. In Cloudflare, set the build
  variable `SITE_URL=https://breakcalendar.com`.
- District pages generate from whatever JSON files exist in
  `src/data/districts/` at build time (0 to 100+; never hardcode districts).
  One file per district, schema in `district-dataset-schema.json`
  (identity fields + `years: { "2026-27": yearRecord }`).

## Deploy (Aziz's launch steps)

1. Buy `breakcalendar.com`, create the per-site Gmail, GitHub account/repo
   (per-repo local git config with the site Gmail, never `--global`), and
   Cloudflare account under that Gmail.
2. **Create the `contact@breakcalendar.com` mailbox** (or forwarding) — the
   contact page mailto links already point there.
3. Push; connect the repo to Cloudflare Workers (`wrangler.jsonc` is ready:
   name `breakcalendar`, assets `./dist`, `404-page` handling,
   `workers_dev: true` for staging).
4. Set build variable `SITE_URL=https://breakcalendar.com`; attach apex +
   www custom domains; www → apex 301; Always Use HTTPS; then set
   `"workers_dev": false` in `wrangler.jsonc` and redeploy.
5. **Analytics wiring (launch TODO):** add GTM container + GA4 (IDs come at
   launch) in `src/layouts/BaseLayout.astro`, extend the CSP in
   `public/_headers` for `googletagmanager.com` / `google-analytics.com`,
   and insert the GA4 disclosure into `src/pages/privacy.astro` at the
   marked `ANALYTICS DISCLOSURE` comment — all in the same deploy. The site
   currently ships no analytics code and makes no "no tracking" claims.
6. Search Console + Bing: submit `sitemap-index.xml`, request indexing for
   hubs and top state pages.

## CSP hash regeneration

All JS/CSS bundles to `/_astro/*`, but Astro inlines a few small scripts
(print button, countdown picker, bootstraps); their sha256 hashes are in
`public/_headers`. After any change to inline/component scripts:

```bash
SITE_URL=https://breakcalendar.com npm run build
node scripts/csp-hash.mjs   # prints hashes to paste into public/_headers
# update _headers, rebuild, then:
SITE_URL=https://breakcalendar.com npm run check-dist
```

`check-dist` fails if an inline script lacks a matching hash.

## Structure

```
src/data/districts/*.json   dataset (one file per district)
src/data/states.json        50 states + DC (agency links, neighbors)
src/data/guides.ts          4 editorial guides
src/lib/                    dates, aggregate, countdown, ics, data, display
src/components/             HubPage, SearchBox, CountdownCard
src/pages/                  seasonal hubs (hub-only; year archive pages
                            added at 2027-28 rollover), state/[slug],
                            district/[slug]
                            (+ print, calendar.ics), tools, guides, trust
scripts/validate-dataset.mjs  build gate (schema + semantic rules)
scripts/check-dist.mjs        routes/titles/canonicals/sitemap/CSP/orphans
scripts/csp-hash.mjs          CSP hash regeneration
qa/qa.mjs                     puppeteer-core QA vs production dist
tests/                        node --test unit tests for src/lib
public/_headers               HSTS/CSP/COOP/etc + caching
wrangler.jsonc                Cloudflare Workers static assets
```

Generated at build: `/search-index.json` (search + compare),
`/data/district-calendars-2026-27.csv`, per-district
`/district/[slug]/calendar.ics`, `robots.txt` (Google-Extended allowed),
sitemap with honest lastmod (dataset `checked_on` / content dates).

## Design

Warm paper `#FFF8EC`, ink `#1E2E35`, teal `#0B6B63` / deep teal `#084F49`,
coral `#B33A12`, gold `#F2C14E`, tint `#E3F0EC`. WCAG AA contrast verified
numerically (ink/paper 13.28, muted/paper 6.22, white/teal 6.37,
teal/paper 6.03, white/coral 5.95, coral/paper 5.63, ink/gold 8.36,
ink/tint 11.98, white/deep-teal 9.44).
