// Existing route behaviour: health, list/get, delete validation, TMDB search params, security.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { serverPool, request, readCsvRows, deferred, stubTmdb, tmdbError } from './helpers';
import { TmdbRequestError } from '../tmdb';
import { OVERVIEW_MAX } from '../routes/tmdb';

const start = serverPool();

describe('health', () => {
  it('reports loading before the initial load finishes, ok after', async () => {
    const gate = deferred();
    const s = await start({ onBeforeLoad: () => gate.promise, waitForReady: false });
    const before = await request<{ status: string }>(s.baseUrl, '/api/health');
    assert.equal(before.body.status, 'loading');
    gate.resolve();
    await s.ready;
    const afterLoad = await request<{ status: string; movies: number }>(s.baseUrl, '/api/health');
    assert.equal(afterLoad.body.status, 'ok');
    assert.equal(afterLoad.body.movies, 5);
  });
});

describe('list and get by id', () => {
  it('lists all movies', async () => {
    const s = await start();
    const res = await request<unknown[]>(s.baseUrl, '/api/movies');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 5);
  });

  it('gets a movie by id', async () => {
    const s = await start();
    const res = await request<Record<string, string>>(s.baseUrl, '/api/movies/2');
    assert.equal(res.status, 200);
    assert.equal(res.body['Movie ID'], '2');
  });

  it('404s for an unknown id', async () => {
    const s = await start();
    assert.equal((await request(s.baseUrl, '/api/movies/999')).status, 404);
  });

  it('400s for an over-long id', async () => {
    const s = await start();
    assert.equal((await request(s.baseUrl, `/api/movies/${'9'.repeat(33)}`)).status, 400);
  });
});

describe('delete', () => {
  it('removes the row from memory and file', async () => {
    const s = await start();
    const res = await request<Record<string, string>>(s.baseUrl, '/api/movies/3', { method: 'DELETE' });
    assert.equal(res.status, 200);
    assert.equal(res.body['Movie ID'], '3');
    const list = await request<Record<string, string>[]>(s.baseUrl, '/api/movies');
    assert.ok(!list.body.some((m) => m['Movie ID'] === '3'));
    const rows = await readCsvRows(s.csvPath);
    assert.deepEqual(rows.map((r) => r['Movie ID']), ['1', '2', '4', '5']);
  });

  it('404s for an unknown id and leaves the file untouched', async () => {
    const s = await start();
    const before = await readCsvRows(s.csvPath);
    assert.equal((await request(s.baseUrl, '/api/movies/999', { method: 'DELETE' })).status, 404);
    assert.deepEqual(await readCsvRows(s.csvPath), before);
  });

  it('400s for an over-long id', async () => {
    const s = await start();
    assert.equal((await request(s.baseUrl, `/api/movies/${'9'.repeat(33)}`, { method: 'DELETE' })).status, 400);
  });
});

describe('TMDB search', () => {
  const searchResult = { results: [{ id: 10, title: 'Alien', release_date: '1979-05-25', original_language: 'en', poster_path: null }] };

  it('400s without query or actor', async () => {
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb() });
    assert.equal((await request(s.baseUrl, '/api/tmdb/search')).status, 400);
  });

  it('503s without an API key', async () => {
    const s = await start({ tmdb: stubTmdb() });
    assert.equal((await request(s.baseUrl, '/api/tmdb/search?query=alien')).status, 503);
  });

  it('passes year to TMDB only when it is 4 digits', async () => {
    const tmdb = stubTmdb({ '/search/movie': searchResult });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    await request(s.baseUrl, '/api/tmdb/search?query=alien&year=1979');
    await request(s.baseUrl, '/api/tmdb/search?query=alien&year=199');
    assert.equal(tmdb.calls[0].params.primary_release_year, '1979');
    assert.equal(tmdb.calls[1].params.primary_release_year, undefined);
  });

  it('maps results and flags movies already in the catalogue', async () => {
    const tmdb = stubTmdb({ '/search/movie': { results: [{ id: 1, title: 'Example Action Film', release_date: '2022-07-15' }, ...searchResult.results] } });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    const res = await request<{ results: { id: number; year: string; alreadyImported: boolean }[] }>(s.baseUrl, '/api/tmdb/search?query=x');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.results.map((r) => [r.id, r.year, r.alreadyImported]), [[1, '2022', true], [10, '1979', false]]);
  });

  it('actor path filters credits by year', async () => {
    const tmdb = stubTmdb({
      '/search/person': { results: [{ id: 7 }] },
      '/person/7/movie_credits': { cast: [
        { id: 1, title: 'Old', release_date: '1990-01-01' },
        { id: 2, title: 'New', release_date: '2010-01-01' },
      ] },
    });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    const res = await request<{ results: { title: string }[] }>(s.baseUrl, '/api/tmdb/search?actor=someone&year=2010');
    assert.deepEqual(res.body.results.map((r) => r.title), ['New']);
  });

  describe('person searches', () => {
    type PersonSearch = {
      results: { id: number; title: string }[];
      people?: { id: number; name: string; knownFor: string[]; department: string; profileUrl: string }[];
      personId?: number;
    };
    const people = { results: [
      { id: 7, name: 'Chris Evans', known_for_department: 'Acting', profile_path: '/ce.jpg',
        known_for: [{ title: 'A' }, { name: 'Show B' }, { title: 'C' }, { title: 'D' }] },
      { id: 8, name: 'Chris Pratt', known_for_department: 'Acting', profile_path: null, known_for: [] },
      ...[9, 10, 11, 12].map((id) => ({ id, name: `Chris ${id}` })),
    ] };
    const personTmdb = () => stubTmdb({
      '/search/person': people,
      '/person/7/movie_credits': {
        cast: [{ id: 1, title: 'Evans Acted', popularity: 5 }],
        crew: [{ id: 2, title: 'Evans Directed', job: 'Director' }, { id: 3, title: 'Evans Produced', job: 'Producer' }],
      },
      '/person/8/movie_credits': { cast: [{ id: 4, title: 'Pratt Acted' }] },
    });

    it('lists up to 5 people and the first person\'s films', async () => {
      const s = await start({ tmdbApiKey: 'k', tmdb: personTmdb() });
      const res = await request<PersonSearch>(s.baseUrl, '/api/tmdb/search?person=chris');
      assert.equal(res.status, 200);
      assert.equal(res.body.people?.length, 5);
      assert.deepEqual(res.body.people?.[0], {
        id: 7, name: 'Chris Evans', knownFor: ['A', 'Show B', 'C'], department: 'Acting',
        profileUrl: 'https://image.tmdb.org/t/p/w185/ce.jpg',
      });
      assert.equal(res.body.people?.[1].profileUrl, '');
      assert.equal(res.body.personId, 7);
      assert.deepEqual(res.body.results.map((r) => r.title), ['Evans Acted']);
    });

    it('personId picks another person; the people list is unchanged', async () => {
      const s = await start({ tmdbApiKey: 'k', tmdb: personTmdb() });
      const first = await request<PersonSearch>(s.baseUrl, '/api/tmdb/search?person=chris');
      const res = await request<PersonSearch>(s.baseUrl, '/api/tmdb/search?person=chris&personId=8');
      assert.equal(res.body.personId, 8);
      assert.deepEqual(res.body.people, first.body.people);
      assert.deepEqual(res.body.results.map((r) => r.title), ['Pratt Acted']);
    });

    it('an invalid personId is ignored', async () => {
      const s = await start({ tmdbApiKey: 'k', tmdb: personTmdb() });
      const res = await request<PersonSearch>(s.baseUrl, '/api/tmdb/search?person=chris&personId=abc');
      assert.equal(res.body.personId, 7);
    });

    it('role=director lists only films they directed', async () => {
      const s = await start({ tmdbApiKey: 'k', tmdb: personTmdb() });
      const res = await request<PersonSearch>(s.baseUrl, '/api/tmdb/search?person=chris&role=director');
      assert.deepEqual(res.body.results.map((r) => r.title), ['Evans Directed']);
    });

    it('an unknown role is a 400', async () => {
      const s = await start({ tmdbApiKey: 'k', tmdb: personTmdb() });
      const res = await request<{ error: string }>(s.baseUrl, '/api/tmdb/search?person=chris&role=writer');
      assert.equal(res.status, 400);
      assert.deepEqual(res.body, { error: 'role must be cast or director' });
    });

    it('the actor param still works as the person query', async () => {
      const tmdb = personTmdb();
      const s = await start({ tmdbApiKey: 'k', tmdb });
      const res = await request<PersonSearch>(s.baseUrl, '/api/tmdb/search?actor=chris');
      assert.equal(tmdb.calls[0].params.query, 'chris');
      assert.equal(res.body.personId, 7);
    });

    it('no match: empty people and results', async () => {
      const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb({ '/search/person': { results: [] } }) });
      const res = await request<PersonSearch>(s.baseUrl, '/api/tmdb/search?person=nobody');
      assert.deepEqual(res.body, { results: [], people: [] });
    });

    it('a title search has no people', async () => {
      const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb({ '/search/movie': searchResult }) });
      const res = await request<PersonSearch>(s.baseUrl, '/api/tmdb/search?query=alien');
      assert.equal(res.body.people, undefined);
      assert.equal(res.body.personId, undefined);
    });
  });

  // The real client only ever throws TmdbRequestError, so the stubs throw that too.
  it('502s when TMDB answers with a server error', async () => {
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb({ '/search/movie': tmdbError(500, '/search/movie') }) });
    assert.equal((await request(s.baseUrl, '/api/tmdb/search?query=x')).status, 502);
  });

  it('502s when TMDB is unreachable (network error, no status)', async () => {
    const s = await start({ tmdbApiKey: 'k', tmdb: stubTmdb({ '/search/movie': new TmdbRequestError('/search/movie', undefined, 'ECONNRESET') }) });
    assert.equal((await request(s.baseUrl, '/api/tmdb/search?query=x')).status, 502);
  });
});

describe('security', () => {
  it('sends helmet headers', async () => {
    const s = await start();
    const res = await request(s.baseUrl, '/api/health');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(res.headers.get('content-security-policy'));
  });

  it('rate-limits /api once the limit is exceeded', async () => {
    const s = await start({ rateLimitPerMinute: 3 });
    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) statuses.push((await request(s.baseUrl, '/api/health')).status);
    assert.deepEqual(statuses, [200, 200, 200, 429]);
  });
});

describe('TMDB search results and lookup by link (tmdb-search-results)', () => {
  type Result = { id: number; title: string; overview?: string; voteAverage?: number; originalTitle?: string; alreadyImported: boolean };

  it('adds overview, vote average (only with votes) and a differing original title', async () => {
    const long = `${'word '.repeat(80)}end`;
    const tmdb = stubTmdb({ '/search/movie': { results: [
      { id: 11, title: 'Amélie', overview: 'A shy\nwaitress.', vote_average: 7.9, vote_count: 12000, original_title: "Le Fabuleux Destin d'Amélie Poulain" },
      { id: 12, title: 'Heat', overview: long, vote_average: 0, vote_count: 0, original_title: 'Heat' },
      { id: 13, title: 'Bare' },
    ] } });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    const res = await request<{ results: Result[] }>(s.baseUrl, '/api/tmdb/search?query=x');
    const [amelie, heat, bare] = res.body.results;
    assert.equal(amelie.overview, 'A shy waitress.');
    assert.equal(amelie.voteAverage, 7.9);
    assert.equal(amelie.originalTitle, "Le Fabuleux Destin d'Amélie Poulain");
    assert.ok(heat.overview && heat.overview.length <= OVERVIEW_MAX && heat.overview.endsWith('…'), heat.overview);
    assert.match(heat.overview ?? '', / word…$/, 'cut at a word boundary');
    assert.equal('voteAverage' in heat, false);
    assert.equal('originalTitle' in heat, false);
    assert.deepEqual(Object.keys(bare).sort(), ['alreadyImported', 'id', 'language', 'posterUrl', 'title', 'year']);
  });

  it('looks a film up by TMDB id, ignoring person and year', async () => {
    const tmdb = stubTmdb();
    const s = await start({ tmdbApiKey: 'k', tmdb });
    const res = await request<{ lookup: string; results: Result[] }>(s.baseUrl, '/api/tmdb/search?tmdbId=603&person=someone&year=1999&role=bogus');
    assert.equal(res.status, 200);
    assert.equal(res.body.lookup, 'tmdb');
    assert.deepEqual(res.body.results.map((r) => [r.id, r.title]), [[603, 'Movie 603']]);
    assert.deepEqual(tmdb.calls.map((c) => c.path), ['/movie/603']);
  });

  it('looks a film up by IMDb id through /find', async () => {
    const tmdb = stubTmdb({ '/find/tt0133093': { movie_results: [{ id: 603, title: 'The Matrix', release_date: '1999-03-31' }], tv_results: [] } });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    const res = await request<{ lookup: string; results: Result[] }>(s.baseUrl, '/api/tmdb/search?imdbId=tt0133093');
    assert.equal(res.body.lookup, 'imdb');
    assert.deepEqual(res.body.results.map((r) => r.title), ['The Matrix']);
    assert.equal(tmdb.calls[0].params.external_source, 'imdb_id');
  });

  it('an unknown film is an empty result, not an error', async () => {
    const tmdb = stubTmdb({ '/movie/999': tmdbError(404), '/find/tt9999999': { movie_results: [] } });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    assert.deepEqual((await request<{ results: Result[] }>(s.baseUrl, '/api/tmdb/search?tmdbId=999')).body.results, []);
    assert.deepEqual((await request<{ results: Result[] }>(s.baseUrl, '/api/tmdb/search?imdbId=tt9999999')).body.results, []);
  });

  it('a malformed /find reply is no match, not a crash', async () => {
    const tmdb = stubTmdb({ '/find/tt0133093': { movie_results: [null, 'x', { title: 'No id' }, { id: 603, title: 'The Matrix', release_date: 1999 }] } });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    const res = await request<{ results: Result[] }>(s.baseUrl, '/api/tmdb/search?imdbId=tt0133093');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.results.map((r) => r.id), [603]);
  });

  it('rejects malformed ids with 400 before calling TMDB', async () => {
    const tmdb = stubTmdb();
    const s = await start({ tmdbApiKey: 'k', tmdb });
    for (const q of ['tmdbId=0', 'tmdbId=abc', 'tmdbId=1.5', 'imdbId=0133093', 'imdbId=tt12', 'imdbId=tt0133093x']) {
      assert.equal((await request(s.baseUrl, `/api/tmdb/search?${q}`)).status, 400, q);
    }
    assert.equal(tmdb.calls.length, 0);
  });

  it('a TMDB failure on lookup is a 502', async () => {
    const tmdb = stubTmdb({ '/movie/5': tmdbError(500) });
    const s = await start({ tmdbApiKey: 'k', tmdb });
    assert.equal((await request(s.baseUrl, '/api/tmdb/search?tmdbId=5')).status, 502);
  });
});
