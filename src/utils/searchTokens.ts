// The search's word rules, kept apart from `search.ts` (which loads the language table) so the
// landing route's address encoding (`filterUrl.ts`) can tell a real search from a blank one.

/**
 * Lower-cases and strips accents/diacritics (NFD, then drop combining marks), so "amelie" finds
 * "Amélie" and "Amélie" finds "Amelie". Letters with no decomposition (ø, ß, ł) are kept as-is.
 */
export function foldForSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * The folded words of a search: split at whitespace, except that text between a pair of double
 * quotes is one word (a phrase; runs of whitespace inside it become one space). A quote without a
 * partner is ignored; blank words are dropped. `nolan "the dark" 2008` → `['nolan', 'the dark', '2008']`.
 */
export function searchTokens(term: string): string[] {
  // Typographic double quotes (iOS Smart Punctuation types “ ”) count as quotes; apostrophes don't.
  const folded = foldForSearch(term).replace(/[\u201C\u201D\u201E\u201F]/g, '"');
  const tokens: string[] = [];
  const quotes = (folded.match(/"/g) ?? []).length;
  // With an odd count the last quote has no partner: everything after it is split normally.
  const pairedEnd = quotes % 2 === 0 ? folded.length : folded.lastIndexOf('"');
  let word = '';
  let inPhrase = false;
  const flush = () => {
    // The stored fields have single spaces, so a phrase's runs of whitespace match as one space.
    const t = inPhrase ? word.trim().replace(/\s+/g, ' ') : word;
    if (t !== '') tokens.push(t);
    word = '';
  };
  for (let i = 0; i < folded.length; i++) {
    const ch = folded[i];
    if (ch === '"') {
      if (i === pairedEnd) continue; // the unpaired quote: dropped
      flush();
      inPhrase = !inPhrase;
    } else if (!inPhrase && /\s/.test(ch)) {
      flush();
    } else {
      word += ch;
    }
  }
  flush();
  return tokens;
}
