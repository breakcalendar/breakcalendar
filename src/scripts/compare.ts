// Compare two districts side by side from /search-index.json, with shared
// break-day overlap highlighting. Pickers are server-rendered <select>s;
// this script fills the comparison table and honors ?a=slug&b=slug.

import { addDays, diffDays, formatDateShort, formatRange, isPublished } from '../lib/dates.ts';

interface BreakRange {
  start: string;
  end: string;
  students_return?: string | null;
}
interface IndexDistrict {
  name: string;
  short: string;
  state: string;
  city: string;
  slug: string;
  year: string;
  firstDay: string;
  lastDay: string;
  fall: BreakRange | null;
  thanksgiving: BreakRange;
  winter: BreakRange;
  springBreak: BreakRange;
  additionalBreaks: { name: string; start: string; end: string }[];
}

const NOT_PUBLISHED = 'Not yet published';

function rangeText(range: BreakRange | null): string {
  if (!range) return 'No such break';
  return formatRange(range.start, range.end) ?? NOT_PUBLISHED;
}

function dateText(value: string): string {
  return isPublished(value) ? formatDateShort(value) : NOT_PUBLISHED;
}

/** Set of ISO dates covered by a district's breaks (for overlap). */
function breakDays(d: IndexDistrict): Map<string, string> {
  const days = new Map<string, string>();
  const add = (label: string, range: BreakRange | null) => {
    if (!range || !isPublished(range.start) || !isPublished(range.end)) return;
    for (let cur = range.start; cur <= range.end; cur = addDays(cur, 1)) {
      if (!days.has(cur)) days.set(cur, label);
    }
  };
  add('Fall break', d.fall);
  add('Thanksgiving break', d.thanksgiving);
  add('Winter break', d.winter);
  add('Spring break', d.springBreak);
  for (const extra of d.additionalBreaks) add(extra.name, extra);
  return days;
}

export async function initCompare(): Promise<void> {
  const selectA = document.querySelector<HTMLSelectElement>('[data-compare-a]');
  const selectB = document.querySelector<HTMLSelectElement>('[data-compare-b]');
  const output = document.querySelector<HTMLElement>('[data-compare-output]');
  if (!selectA || !selectB || !output) return;

  let districts: IndexDistrict[] = [];
  try {
    const res = await fetch('/search-index.json');
    if (!res.ok) throw new Error(String(res.status));
    districts = ((await res.json()) as { districts: IndexDistrict[] }).districts;
  } catch {
    output.innerHTML = '<p>Comparison data could not be loaded. Browse the <a href="/districts/">district directory</a> instead.</p>';
    return;
  }
  const bySlug = new Map(districts.map((d) => [d.slug, d]));

  const params = new URLSearchParams(window.location.search);
  const paramA = params.get('a');
  const paramB = params.get('b');
  if (paramA && bySlug.has(paramA)) selectA.value = paramA;
  if (paramB && bySlug.has(paramB)) selectB.value = paramB;
  if (selectA.value === selectB.value && districts.length > 1) {
    const other = districts.find((d) => d.slug !== selectA.value);
    if (other) selectB.value = other.slug;
  }

  const render = () => {
    const a = bySlug.get(selectA.value);
    const b = bySlug.get(selectB.value);
    if (!a || !b) return;
    const rows: [string, string, string][] = [
      ['First day of school', dateText(a.firstDay), dateText(b.firstDay)],
      ['Fall break', rangeText(a.fall), rangeText(b.fall)],
      ['Thanksgiving break', rangeText(a.thanksgiving), rangeText(b.thanksgiving)],
      ['Winter break', rangeText(a.winter), rangeText(b.winter)],
      ['Spring break', rangeText(a.springBreak), rangeText(b.springBreak)],
      ['Last day of school', dateText(a.lastDay), dateText(b.lastDay)],
    ];
    const daysA = breakDays(a);
    const daysB = breakDays(b);
    const shared = [...daysA.keys()].filter((day) => daysB.has(day)).sort();
    // Group consecutive shared days into ranges.
    const sharedRanges: string[] = [];
    for (const day of shared) {
      const last = sharedRanges[sharedRanges.length - 1];
      if (last && diffDays(last.split('|')[1], day) === 1) {
        sharedRanges[sharedRanges.length - 1] = `${last.split('|')[0]}|${day}`;
      } else {
        sharedRanges.push(`${day}|${day}`);
      }
    }
    const sharedText = shared.length
      ? sharedRanges
          .map((r) => {
            const [s, e] = r.split('|');
            return formatRange(s, e) ?? s;
          })
          .join(' · ')
      : 'No overlapping break days in the published calendars.';

    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    output.innerHTML = `
      <div class="table-wrap">
        <table>
          <caption>${esc(a.short)} vs ${esc(b.short)}, ${esc(a.year)}</caption>
          <thead>
            <tr>
              <th scope="col">Key date</th>
              <th scope="col"><a href="/district/${a.slug}/">${esc(a.short)}</a> (${esc(a.city)}, ${esc(a.state)})</th>
              <th scope="col"><a href="/district/${b.slug}/">${esc(b.short)}</a> (${esc(b.city)}, ${esc(b.state)})</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                ([label, va, vb]) => `
              <tr${va === vb && va !== NOT_PUBLISHED ? ' class="highlight"' : ''}>
                <th scope="row">${esc(label)}</th>
                <td>${esc(va)}</td>
                <td>${esc(vb)}</td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>
      <div class="card card-peach" style="margin-top:1.1rem">
        <h2 style="margin-top:0">Shared break days</h2>
        <p>${shared.length ? `Both districts are on break together on <strong>${shared.length} day${shared.length === 1 ? '' : 's'}</strong>: ${esc(sharedText)}.` : esc(sharedText)}</p>
        <p class="small muted">Overlap counts break-range weekdays only (fall, Thanksgiving, winter, spring, and named additional breaks). Highlighted rows have identical dates. Verify with each district before booking travel.</p>
      </div>`;
    const url = new URL(window.location.href);
    url.searchParams.set('a', a.slug);
    url.searchParams.set('b', b.slug);
    window.history.replaceState(null, '', url);
  };

  selectA.addEventListener('change', render);
  selectB.addEventListener('change', render);
  render();
}
