// Title Case for H1s (Aziz, 2026-12-13). Principal words are capitalized;
// small words stay lowercase unless they open the title (or a subtitle after
// a colon / question mark). Words that already carry capitals are preserved
// exactly, so proper nouns and acronyms are never mangled: ISD, DC, NYC, US,
// DeKalb, McKinney, PVSchools, BreakCalendar, Prince George's,
// Winston-Salem/Forsyth. The helper only ever raises a lowercase principal
// word (or lowers a capitalized small word); it never re-cases a name.

const SMALL_WORDS = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'for', 'by', 'to', 'and']);

/** Capitalize the first letter of a segment, leaving the rest untouched. */
function raiseFirst(segment: string): string {
  const raised = segment.replace(/[a-zà-öø-ÿ]/, (c) => c.toUpperCase());
  // Names like o'brien: the letter after a single-letter prefix + apostrophe
  // is part of the name. Possessives (george's) keep their lowercase s.
  return raised.replace(/^([^A-Za-zÀ-ÖØ-öø-ÿ]*[A-Za-zÀ-ÖØ-öø-ÿ])'([a-zà-öø-ÿ])/, (_m, head, next) => `${head}'${next.toUpperCase()}`);
}

function titleCaseSegment(segment: string, forceCapital: boolean): string {
  const letters = segment.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  if (!letters) return segment;
  const isSmall = SMALL_WORDS.has(letters.toLowerCase());
  if (isSmall && !forceCapital) {
    // Lower a capitalized small word ("Of" -> "of"), but never an acronym
    // that happens to spell one ("IN", "DC"-style codes stay uppercase).
    const isAcronym = letters.length > 1 && letters === letters.toUpperCase();
    return isAcronym ? segment : segment.toLowerCase();
  }
  // Already capitalized somewhere (proper noun / acronym / mixed case):
  // preserve exactly rather than guessing at the name's own casing.
  if (/[A-ZÀ-ÖØ-Þ]/.test(segment)) return segment;
  return raiseFirst(segment);
}

function titleCaseWord(word: string, forceCapital: boolean): string {
  // Hyphenated and slashed compounds case each part: make-up -> Make-Up,
  // back-to-school -> Back-to-School, winston-salem/forsyth ->
  // Winston-Salem/Forsyth.
  return word
    .split(/([-–—/])/)
    .map((part, i) => {
      if (/^[-–—/]$/.test(part)) return part;
      // Only the first part of a compound inherits a forced capital; later
      // small parts stay lowercase ("back-to-school", not "Back-To-School").
      return titleCaseSegment(part, forceCapital && i === 0);
    })
    .join('');
}

/**
 * Convert a heading to Title Case. Idempotent: applying it to an already
 * Title-Cased heading (or to a proper-noun district/state name) is a no-op.
 */
export function titleCase(text: string): string {
  const words = text.split(/(\s+)/);
  // Index of the last word token, so a trailing small word is capitalized
  // ("... What to Look For"), per standard title case.
  let lastWordIndex = -1;
  words.forEach((w, i) => {
    if (w.trim()) lastWordIndex = i;
  });
  let forceCapital = true; // first word, even if small ("The ...")
  return words
    .map((word, i) => {
      if (!word.trim()) return word;
      const cased = titleCaseWord(word, forceCapital || i === lastWordIndex);
      // A subtitle after a colon, question mark, or full stop starts fresh:
      // "School Calendar: Breaks, Workdays, and Early Release Explained".
      forceCapital = /[:?!.]["'”’)]?$/.test(word);
      return cased;
    })
    .join('');
}
