import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countFacetOptions, filterMovies } from '../../src/utils/filterMovies';
import { missingFields } from '../../src/utils/filterFacets';
import { computeFilterSpans } from '../../src/utils/filterSpans';
import { RATING_BUCKETS, RUNTIME_BUCKETS, VOTE_BUCKETS } from '../../src/utils/chartBuckets';
import { bucketToRange, countIntoBuckets, VOTE_MAX, VOTE_STEP } from '../../src/utils/statsHelpers';
import { movieNumbers } from '../../src/utils/movieNumbers';
import { DEFAULT_FILTERS, type FilterState, type Movie } from '../../src/types/movie';
import { movie } from './fixtures';

const state = (fields: Partial<FilterState>): FilterState => ({ ...DEFAULT_FILTERS, ...fields });
const ids = (movies: Movie[]) => movies.map((m) => m['Movie ID']);
const withKeywords = (fields: Partial<Movie>, keywords: string): Movie => ({ ...movie(fields), 'Keywords/Tags': keywords }) as Movie;

const CATALOGUE: Movie[] = [
  withKeywords({ 'Movie ID': '1', Name: 'Heat', Language: 'en', Genres: 'Action, Crime', Director: 'Michael Mann', 'Actors/Actresses': 'Al Pacino, Robert De Niro', 'Production Country': 'United States of America', 'Production Company': 'Warner Bros.', 'Release Year': '1995', 'Release Date': '1995-12-15', 'Vote Average': '7.9', Runtime: '170', 'Box Office Revenue': '187000000', 'Poster URL': 'https://image.tmdb.org/t/p/w500/a.jpg' }, 'heist, los angeles'),
  withKeywords({ 'Movie ID': '2', Name: 'Rush Hour', Language: 'en', Genres: 'Action, Comedy', Director: 'Brett Ratner', 'Actors/Actresses': 'Jackie Chan, Chris Tucker', 'Production Country': 'United States of America, Hong Kong', 'Release Year': '1998', 'Release Date': '1998-09-18', 'Vote Average': '7.0', Runtime: '98', 'Poster URL': 'https://image.tmdb.org/t/p/w500/b.jpg' }, ''),
  movie({ 'Movie ID': '3', Name: 'Spirited Away', Language: 'ja', Genres: 'Animation, Fantasy', Director: 'Hayao Miyazaki', 'Production Country': 'Japan', 'Release Year': '2001', 'Vote Average': '0', Runtime: '0' }),
];

test('no filter lists every movie, in catalogue order', () => {
  assert.deepEqual(ids(filterMovies(CATALOGUE, DEFAULT_FILTERS, '')), ['1', '2', '3']);
});

test('each list filter alone', () => {
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ languages: ['ja'] }), '')), ['3']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ directors: ['Michael Mann'] }), '')), ['1']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ actors: ['Jackie Chan'] }), '')), ['2']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ countries: ['Hong Kong'] }), '')), ['2']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ companies: ['Warner Bros.'] }), '')), ['1']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ keywords: ['heist'] }), '')), ['1']);
});

test('a co-production counts for each of its countries', () => {
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ countries: ['United States of America'] }), '')), ['1', '2']);
});

test('an empty or missing column never matches an active filter on it', () => {
  // Movie 2 has blank keywords, movie 3 has no Keywords/Tags key at all.
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ keywords: ['heist', 'los angeles'] }), '')), ['1']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ companies: ['Warner Bros.', 'Studio Ghibli'] }), '')), ['1']);
});

test('any vs all for a multi-valued filter', () => {
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ genres: ['Crime', 'Comedy'] }), '')), ['1', '2']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ genres: ['Crime', 'Comedy'], matchAll: ['genres'] }), '')), []);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ genres: ['Action', 'Comedy'], matchAll: ['genres'] }), '')), ['2']);
  // "All" with one value is the same as "any".
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ genres: ['Action'], matchAll: ['genres'] }), '')), ['1', '2']);
});

test('"all" mode on a single-valued filter is ignored', () => {
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ languages: ['en', 'ja'], matchAll: ['languages'] }), '')), ['1', '2', '3']);
});

test('missing data: each option, and several options match any of them', () => {
  assert.deepEqual(missingFields(CATALOGUE[0]), []);
  assert.deepEqual(missingFields(CATALOGUE[2]), ['poster', 'runtime', 'rating', 'date']);
  assert.deepEqual(missingFields(movie({ Director: ' ', 'Poster URL': 'x', 'Release Date': '2000-01-01', Runtime: '90', 'Vote Average': '6' })), ['director']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ missing: ['poster'] }), '')), ['3']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ missing: ['rating'] }), '')), ['3']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ missing: ['date'] }), '')), ['3']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ missing: ['director'] }), '')), []);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ missing: ['director', 'runtime'] }), '')), ['3']);
});

test('ranges: unknown values never match an active range', () => {
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ voteRange: [0, 10] }), '')), ['1', '2']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ runtimeRange: [0, 999] }), '')), ['1', '2']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ revenueRange: [0, 1e10] }), '')), ['1']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ yearRange: [1996, 2001] }), '')), ['2', '3']);
});

test('search uses the given term, not filters.search; filters combine', () => {
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ search: 'ignored' }), 'heat')), ['1']);
  assert.deepEqual(ids(filterMovies(CATALOGUE, state({ genres: ['Action'] }), 'chan')), ['2']);
});

test('countFacetOptions: other filters apply; "all" mode includes the own selection', () => {
  const counts = countFacetOptions(CATALOGUE, state({ genres: ['Animation'], languages: ['en'] }), '');
  assert.equal(counts.languages.get('ja'), 1); // genres apply, the language filter itself doesn't
  assert.equal(counts.genres.get('Action'), 2);
  assert.equal(counts.genres.get('Animation'), undefined);
  const all = countFacetOptions(CATALOGUE, state({ genres: ['Action'], matchAll: ['genres'] }), '');
  assert.equal(all.genres.get('Comedy'), 1);
});

// ── Bucket ↔ filter: a bucket's count equals the list its drill-down opens ──

const VOTES = ['', '0', 'abc', '0.5', '1.999', '2', '3.999', '4', '5.95', '6', '7.999', '8', '9.5', '10'];
const RUNTIMES = ['', '0', '30', '59', '59.9', '60', '89', '90', '119.5', '120', '150', '179', '180', '240'];
const BUCKET_ROWS: Movie[] = VOTES.flatMap((vote, i) =>
  RUNTIMES.map((runtime, j) => movie({ 'Movie ID': `${i}-${j}`, 'Vote Average': vote, Runtime: runtime })),
);

test('every rating and vote bucket count equals its drill-down list', () => {
  const votes = BUCKET_ROWS.map((m) => movieNumbers(m).vote).filter((v): v is number => v !== null);
  for (const buckets of [RATING_BUCKETS, VOTE_BUCKETS]) {
    const counts = countIntoBuckets(votes, buckets);
    buckets.forEach((bucket, i) => {
      const listed = filterMovies(BUCKET_ROWS, state({ voteRange: bucketToRange(bucket, VOTE_STEP, VOTE_MAX) }), '');
      assert.equal(listed.length, counts[i], bucket.label);
    });
  }
});

test('every runtime bucket count equals its drill-down list', () => {
  const runtimes = BUCKET_ROWS.map((m) => movieNumbers(m).runtime).filter((v): v is number => v !== null);
  const counts = countIntoBuckets(runtimes, RUNTIME_BUCKETS);
  const { runtimeMax } = computeFilterSpans(BUCKET_ROWS);
  RUNTIME_BUCKETS.forEach((bucket, i) => {
    const listed = filterMovies(BUCKET_ROWS, state({ runtimeRange: bucketToRange(bucket, 1, runtimeMax) }), '');
    assert.equal(listed.length, counts[i], bucket.label);
  });
});
