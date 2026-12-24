// Site-wide constants. SITE_URL comes from the environment at build time
// (astro.config.mjs); pages read the resolved origin from Astro.site.

export const SITE_NAME = 'BreakCalendar';
export const SITE_TAGLINE = 'US School Break Dates, Verified District by District';
export const EDITORIAL_TEAM = 'BreakCalendar Editorial Team';
export const CONTACT_EMAIL = 'breakcalendar@gmail.com';

/** Official social profiles (footer link + Organization sameAs).
 * Pinterest account created 2026-12-24; domain claim meta tag lives in
 * BaseLayout.astro head. */
export const PINTEREST_URL = 'https://www.pinterest.com/breakcalendar/';

/** License for our compiled district-calendar dataset (CC BY 4.0). The
 * underlying dates are facts from official district calendars; the
 * compilation/aggregation is ours. Stated in Dataset JSON-LD and on the
 * methodology page where the CSV download is offered. */
export const DATASET_LICENSE = 'https://creativecommons.org/licenses/by/4.0/';

/** School year shown at base district/state/hub URLs. */
export const CURRENT_YEAR = '2026-27';
/** Calendar-year labels for the current hub queries (hub-only structure;
 * year archive pages arrive with 2027-28 data at the spring 2027 rollover). */
export const SPRING_YEAR = '2027';
export const FIRST_DAY_YEAR = '2026';
export const LAST_DAY_YEAR = '2027';

/** Date the editorial (non-dataset) content was last substantively updated. */
export const CONTENT_UPDATED = '2026-12-12';

export function mailto(subject: string, body: string): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
