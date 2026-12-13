// Client-side district/state search over the static /search-index.json.
// Fuzzy match on name, short name, acronym, city, and state.
// Keyboard: ArrowUp/ArrowDown to move, Enter to open, Escape to close.

interface IndexDistrict {
  name: string;
  short: string;
  state: string;
  stateName: string;
  city: string;
  slug: string;
  spring: string | null;
}
interface IndexState {
  name: string;
  code: string;
  slug: string;
  count: number;
}
interface SearchIndex {
  districts: IndexDistrict[];
  states: IndexState[];
}
interface Result {
  href: string;
  title: string;
  meta: string;
  score: number;
}

let indexPromise: Promise<SearchIndex> | null = null;
function loadIndex(): Promise<SearchIndex> {
  if (!indexPromise) {
    indexPromise = fetch('/search-index.json').then((r) => {
      if (!r.ok) throw new Error(`search index ${r.status}`);
      return r.json() as Promise<SearchIndex>;
    });
  }
  return indexPromise;
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function acronym(s: string): string {
  return normalize(s)
    .split(' ')
    .filter((w) => !['of', 'the', 'and', 'county', 'public', 'schools', 'school', 'district'].includes(w))
    .map((w) => w[0])
    .join('');
}

function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (const ch of haystack) {
    if (ch === needle[i]) i++;
    if (i === needle.length) return true;
  }
  return needle.length === 0;
}

function scoreDistrict(d: IndexDistrict, q: string): number {
  const name = normalize(d.name);
  const short = normalize(d.short);
  const city = normalize(d.city);
  const stateName = normalize(d.stateName);
  const code = d.state.toLowerCase();
  if (q === code || q === stateName) return 60;
  if (short === q || name === q) return 100;
  if (acronym(d.name) === q.replace(/ /g, '') || acronym(d.short) === q.replace(/ /g, '')) return 95;
  if (short.startsWith(q) || name.startsWith(q)) return 90;
  if (city.startsWith(q)) return 80;
  const tokens = q.split(' ');
  const hay = `${name} ${short} ${city} ${stateName} ${code}`;
  if (tokens.every((t) => hay.includes(t))) return 70;
  if (name.includes(q) || short.includes(q)) return 65;
  if (q.length >= 3 && isSubsequence(q.replace(/ /g, ''), short.replace(/ /g, ''))) return 40;
  return 0;
}

function search(index: SearchIndex, raw: string): Result[] {
  const q = normalize(raw);
  if (!q) return [];
  const results: Result[] = [];
  for (const d of index.districts) {
    const score = scoreDistrict(d, q);
    if (score > 0) {
      results.push({
        href: `/district/${d.slug}/`,
        title: d.short,
        meta: `${d.name} · ${d.city}, ${d.state}${d.spring ? ` · Spring break ${d.spring}` : ''}`,
        score,
      });
    }
  }
  for (const s of index.states) {
    const name = normalize(s.name);
    if (name === q || s.code.toLowerCase() === q || name.startsWith(q)) {
      results.push({
        href: `/state/${s.slug}/`,
        title: `${s.name} school calendar`,
        meta: s.count > 0 ? `${s.count} covered district${s.count === 1 ? '' : 's'}` : 'State page — coverage in progress',
        score: name === q ? 85 : 55,
      });
    }
  }
  return results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, 8);
}

export function initSearch(): void {
  document.querySelectorAll<HTMLElement>('[data-search]').forEach((root) => {
    if (root.dataset.searchReady) return;
    root.dataset.searchReady = '1';
    const input = root.querySelector<HTMLInputElement>('[data-search-input]');
    const list = root.querySelector<HTMLUListElement>('[data-search-results]');
    const status = root.querySelector<HTMLElement>('[data-search-status]');
    if (!input || !list || !status) return;

    let results: Result[] = [];
    let active = -1;

    const close = () => {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
    };

    const render = () => {
      list.innerHTML = '';
      results.forEach((r, i) => {
        const li = document.createElement('li');
        li.id = `${list.id}-opt-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', i === active ? 'true' : 'false');
        if (i === active) li.classList.add('active');
        const a = document.createElement('a');
        a.href = r.href;
        a.tabIndex = -1;
        const name = document.createElement('span');
        name.className = 'r-name';
        name.textContent = r.title;
        const meta = document.createElement('span');
        meta.className = 'r-meta';
        meta.textContent = r.meta;
        a.append(name, meta);
        li.append(a);
        list.append(li);
      });
      list.hidden = results.length === 0;
      input.setAttribute('aria-expanded', results.length ? 'true' : 'false');
      if (active >= 0) input.setAttribute('aria-activedescendant', `${list.id}-opt-${active}`);
      else input.removeAttribute('aria-activedescendant');
    };

    input.addEventListener('input', async () => {
      const value = input.value.trim();
      if (!value) {
        results = [];
        status.textContent = '';
        close();
        render();
        return;
      }
      try {
        const index = await loadIndex();
        results = search(index, value);
        active = results.length ? 0 : -1;
        status.textContent = results.length
          ? `${results.length} result${results.length === 1 ? '' : 's'} — use arrow keys and Enter.`
          : 'No matching district or state yet. Try the district directory below.';
        render();
      } catch {
        status.textContent = 'Search is unavailable right now — browse the district directory.';
      }
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (!results.length) return;
        event.preventDefault();
        active =
          event.key === 'ArrowDown'
            ? (active + 1) % results.length
            : (active - 1 + results.length) % results.length;
        render();
      } else if (event.key === 'Enter') {
        if (active >= 0 && results[active]) {
          event.preventDefault();
          window.location.href = results[active].href;
        }
      } else if (event.key === 'Escape') {
        close();
      }
    });

    document.addEventListener('click', (event) => {
      if (!root.contains(event.target as Node)) close();
    });
  });
}
