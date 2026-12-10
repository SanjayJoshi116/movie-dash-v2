import type { Movie } from '../../src/types/movie';

// A catalogue row for unit tests: every Movie field blank except an id, name and language, plus the
// given fields. Not a test file itself (no `.test.ts`). One builder, so a new Movie field is added once.
export const movie = (fields: Partial<Movie> = {}): Movie => ({
  'Movie ID': '1', 'Name': 'M', 'Language': 'en', 'Runtime': '', 'Release Year': '', 'Genres': '',
  'Director': '', 'Actors/Actresses': '', 'Production Company': '', 'Production Country': '',
  'Box Office Revenue': '', 'Budget': '', 'Popularity Score': '', 'Vote Average': '', 'Vote Count': '',
  'Release Date': '', ...fields,
});
