import type { Movie } from '../../src/types/movie';

// A catalogue row for unit tests: every Movie field blank except an id, name and language, plus the
// given fields. Not a test file itself (no `.test.ts`). One builder, so a new Movie field is added once.
export const movie = (fields: Partial<Movie> = {}): Movie => ({
  'Movie ID': '1', 'Name': 'M', 'Language': 'en', 'Runtime': '', 'Release Year': '', 'Genres': '',
  'Director': '', 'Actors/Actresses': '', 'Production Company': '', 'Production Country': '',
  'Box Office Revenue': '', 'Budget': '', 'Popularity Score': '', 'Vote Average': '', 'Vote Count': '',
  'Release Date': '', ...fields,
});

/** Splits one CSV line, honouring double-quoted fields (with "" escapes); no line breaks inside cells. */
export function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { cells.push(cell); cell = ''; }
    else cell += ch;
  }
  cells.push(cell);
  return cells;
}
