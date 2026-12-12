// Coverage for catalog-data-format "Imports fill the extended catalogue columns", "Date Added records
// when a movie was imported" and "A new catalogue file has the full column set": the pure row builder.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildImportRow, certification, crewNames, DATE_ADDED_COLUMN, EXTRA_COLUMNS, formatDateAdded, streaming,
  trailerUrl, type TmdbMovieDetails,
} from '../tmdbRow';
import fs from 'node:fs';
import path from 'node:path';
import { cleanName, joinNames, NEW_FILE_COLUMNS } from '../catalogueStore';
import { CATALOGUE_COLUMNS } from '../../src/types/movie';
import { FIXTURES, readTemplate, tmdbDetails, EXTENDED_VALUES } from './helpers';

const WRITING = new Set(['Screenplay', 'Writer', 'Story']);
const row = (overrides: Record<string, unknown> = {}) =>
  buildImportRow(603, tmdbDetails(603, overrides) as TmdbMovieDetails) as unknown as Record<string, string>;

describe('Imports fill the extended catalogue columns', () => {
  it('full details: every extended column is built from the one response', () => {
    const built = row();
    for (const [column, value] of Object.entries(EXTENDED_VALUES)) assert.equal(built[column], value, column);
    assert.equal(built['Original Title'], 'Original 603');
    assert.ok(!(DATE_ADDED_COLUMN in built), 'the TMDB-built row has no Date Added');
  });

  it('writers: first three distinct names in crew order, one person under two jobs counted once', () => {
    const crew = [
      { name: 'Ann', job: 'Screenplay' },
      { name: 'Bob', job: 'Director' },
      { name: 'Ann', job: 'Story' },
      { name: 'Cy', job: 'Writer' },
      { name: 'Di', job: 'Story' },
      { name: 'Ed', job: 'Screenplay' },
      { name: '  ', job: 'Writer' },
      { job: 'Writer' },
    ];
    assert.equal(crewNames(crew, WRITING), 'Ann, Cy, Di');
    assert.equal(crewNames(crew, WRITING, 1), 'Ann');
  });

  it('names are de-duplicated as stored, so a near-duplicate takes no slot', () => {
    const crew = [
      { name: 'Writer One', job: 'Screenplay' },
      { name: ' Writer One ', job: 'Story' },
      { name: 'Writer Two', job: 'Story' },
      { name: 'Writer Three', job: 'Writer' },
    ];
    assert.equal(crewNames(crew, WRITING), 'Writer One, Writer Two, Writer Three');
    const providers = { results: { IN: { flatrate: [{ provider_name: 'Foo, Inc' }], free: [{ provider_name: 'Foo Inc' }] } } };
    assert.equal(streaming(providers), 'Foo Inc');
  });

  it('text fields are stored on one line', () => {
    const built = row({
      tagline: '  One last\njob.\n', original_title: ' Orig\tTitle ', imdb_id: ' tt1 ', overview: 'A\n\nB  C',
      belongs_to_collection: { name: ' Saga\r\nCollection ' },
    });
    assert.equal(built.Tagline, 'One last job.');
    assert.equal(built['Original Title'], 'Orig Title');
    assert.equal(built['IMDb ID'], 'tt1');
    assert.equal(built.Overview, 'A B C');
    assert.equal(built.Collection, 'Saga Collection');
  });

  it('trailer: the key is URL-encoded', () => {
    assert.equal(trailerUrl({ results: [{ site: 'YouTube', key: 'abc&list=x#t', type: 'Trailer' }] }),
      'https://www.youtube.com/watch?v=abc%26list%3Dx%23t');
  });

  it('crew: malformed input is no names', () => {
    for (const bad of [undefined, null, 'x', {}, [null, 3, 'a']]) assert.equal(crewNames(bad, WRITING), '');
  });

  it('trailer: a YouTube trailer before other types, official first, TMDB order among equals', () => {
    const video = (key: string, type: string, official: boolean, site = 'YouTube') => ({ key, type, official, site });
    const cases: [unknown, string][] = [
      [{ results: [video('t', 'Teaser', true), video('u', 'Trailer', false), video('o', 'Trailer', true), video('v', 'Trailer', true, 'Vimeo')] }, 'o'],
      [{ results: [video('a', 'Trailer', true), video('b', 'Trailer', true)] }, 'a'],
      [{ results: [video('t', 'Teaser', false), video('u', 'Trailer', false)] }, 'u'],
      [{ results: [video('f', 'Featurette', false), video('t', 'Teaser', true)] }, 't'],
      [{ results: [video('', 'Trailer', true), video('k', 'Clip', false)] }, 'k'],
    ];
    for (const [videos, key] of cases) assert.equal(trailerUrl(videos), `https://www.youtube.com/watch?v=${key}`);
    for (const none of [undefined, null, [], {}, { results: 'x' }, { results: [video('v', 'Trailer', true, 'Vimeo')] }]) {
      assert.equal(trailerUrl(none), '');
    }
  });

  it('certification: India first, else the US, first non-blank value, trimmed', () => {
    const dates = (...pairs: [string, string[]][]) => ({
      results: pairs.map(([iso, certs]) => ({ iso_3166_1: iso, release_dates: certs.map((c) => ({ certification: c })) })),
    });
    assert.equal(certification(dates(['US', ['PG-13']], ['IN', ['', ' UA ']])), 'UA (IN)');
    assert.equal(certification(dates(['IN', ['', '  ']], ['US', ['PG-13']])), 'PG-13 (US)');
    assert.equal(certification(dates(['GB', ['15']])), '');
    for (const bad of [undefined, null, 'x', {}, { results: [null, { iso_3166_1: 'IN' }] }]) {
      assert.equal(certification(bad), '');
    }
  });

  it('streaming: India only; subscription, then free, then ads; distinct; no rent or buy', () => {
    const named = (...names: string[]) => names.map((provider_name) => ({ provider_name }));
    assert.equal(
      streaming({ results: { IN: { ads: named('Ad TV'), flatrate: named('Netflix', 'Zee5'), free: named('Zee5', 'Free TV'), buy: named('Store') } } }),
      'Netflix, Zee5, Free TV, Ad TV',
    );
    assert.equal(streaming({ results: { IN: { rent: named('Store'), buy: named('Store') } } }), '');
    assert.equal(streaming({ results: { US: { flatrate: named('US Only') } } }), '');
    for (const bad of [undefined, null, 'x', {}, { results: [] }, { results: { IN: 'x' } }, { results: { IN: { flatrate: 'x' } } }]) {
      assert.equal(streaming(bad), '');
    }
  });

  it('overview: whitespace runs, line breaks included, become one space', () => {
    assert.equal(row({ overview: '  Line one.\r\n\r\nLine   two.\t' }).Overview, 'Line one. Line two.');
  });

  it('a comma inside a provider, writer or language name becomes a space', () => {
    const built = row({
      credits: { crew: [{ name: 'Doe, Jane', job: 'Writer' }, { name: 'Roe', job: 'Writer' }] },
      'watch/providers': { results: { IN: { flatrate: [{ provider_name: 'Stream, Inc.' }, { provider_name: 'Other' }] } } },
      spoken_languages: [{ english_name: 'A, B' }, { english_name: 'C' }],
    });
    assert.equal(built.Writer, 'Doe Jane, Roe');
    assert.equal(built['Streaming (IN)'], 'Stream Inc., Other');
    assert.equal(built['Spoken Languages'], 'A B, C');
  });

  it('a missing or malformed part leaves only its own columns empty', () => {
    const parts: [string, string[]][] = [
      ['videos', ['Trailer URL']],
      ['release_dates', ['Certification']],
      ['watch/providers', ['Streaming (IN)']],
      ['spoken_languages', ['Spoken Languages']],
      ['belongs_to_collection', ['Collection']],
      ['credits', ['Writer', 'Music Director', 'Director', 'Actors/Actresses']],
      ['imdb_id', ['IMDb ID']],
      ['tagline', ['Tagline']],
      ['overview', ['Overview']],
      ['original_title', ['Original Title']],
    ];
    // A string is a valid value for the plain-text fields, so 'oops' is only malformed for structured parts.
    const textParts = new Set(['imdb_id', 'tagline', 'overview', 'original_title']);
    const full = row();
    for (const [part, columns] of parts) {
      const bads = textParts.has(part) ? [undefined, null, 7, {}] : [undefined, null, 'oops', 7];
      for (const bad of bads) {
        const built = row({ [part]: bad });
        for (const [column, value] of Object.entries(full)) {
          assert.equal(built[column], columns.includes(column) ? '' : value, `${part}=${String(bad)} → ${column}`);
        }
      }
    }
  });
});

describe('Date Added records when a movie was imported', () => {
  it('formats local time as YYYY-MM-DD HH:mm, zero-padded', () => {
    assert.equal(formatDateAdded(new Date(2026, 11, 1, 19, 28, 59)), '2026-12-01 19:28');
    assert.equal(formatDateAdded(new Date(2027, 0, 5, 3, 4)), '2027-01-05 03:04');
  });
});

describe('A new catalogue file has the full column set', () => {
  it('30 distinct columns holding every UI column, every imported column and Date Added', () => {
    assert.equal(NEW_FILE_COLUMNS.length, 30);
    assert.equal(new Set(NEW_FILE_COLUMNS).size, 30);
    for (const column of [...CATALOGUE_COLUMNS, ...EXTRA_COLUMNS, DATE_ADDED_COLUMN]) {
      assert.ok(NEW_FILE_COLUMNS.includes(column), column);
    }
    assert.deepEqual([...Object.keys(row()), DATE_ADDED_COLUMN].sort(), [...NEW_FILE_COLUMNS].sort());
  });

  it('the committed template has the same header', () => {
    assert.equal(readTemplate().split('\n')[0], NEW_FILE_COLUMNS.join(','));
  });

  // spec: dev-quality-gates | Editing a template row
  it('the default server fixture is built in code, not read from the template', () => {
    const ids = FIXTURES.basic().trimEnd().split('\n').slice(1).map((line) => line.split(',')[0]);
    assert.deepEqual(ids, ['1', '2', '3', '4', '5']);
  });
});

// One real TMDB response (api-contract-types), recorded by `npm run record:tmdb` and trimmed. The
// stubs above are hand-written; this is what TMDB actually sends, so a renamed or moved field shows
// up as an empty column here after a re-recording.
const RECORDED_DETAILS = path.join(__dirname, 'fixtures', 'tmdb-details.json');

// Skipped (with the reason shown) until `npm run record:tmdb` has written the fixture: recording calls
// TMDB with the user's key, so it's a manual step.
describe('A recorded TMDB details response fills every column', {
  skip: fs.existsSync(RECORDED_DETAILS) ? false : 'no recorded fixture yet: run `npm run record:tmdb` (calls TMDB)',
}, () => {
  // Read on first use, inside the tests.
  let loaded: { text: string; details: TmdbMovieDetails & Record<string, unknown>; built: Record<string, string> } | undefined;
  const fixture = () => {
    if (!loaded) {
      const text = fs.readFileSync(RECORDED_DETAILS, 'utf8');
      const details = JSON.parse(text) as TmdbMovieDetails & Record<string, unknown>;
      loaded = { text, details, built: buildImportRow(Number(details.id), details) as unknown as Record<string, string> };
    }
    return loaded;
  };

  it('every column the import stores is non-empty (Date Added is the route\'s)', () => {
    const { built } = fixture();
    const empty = NEW_FILE_COLUMNS.filter((c) => c !== DATE_ADDED_COLUMN && (built[c] ?? '').trim() === '');
    assert.deepEqual(empty, []);
  });

  it('name lists follow the joinNames rule', () => {
    const { built, details } = fixture();
    const names = (v: unknown) => v as { name: string }[];
    assert.equal(built.Genres, joinNames(names(details.genres)));
    assert.equal(built['Production Company'], joinNames(names(details.production_companies)));
    assert.equal(built['Production Country'], joinNames(names(details.production_countries)));
    const credits = details.credits as unknown as { cast: { name: string }[] };
    assert.equal(built['Actors/Actresses'], joinNames(credits.cast.slice(0, 5)));
    for (const column of ['Genres', 'Actors/Actresses', 'Writer', 'Music Director', 'Streaming (IN)']) {
      for (const name of built[column].split(', ')) assert.equal(name, cleanName(name), `${column}: "${name}" is a cleaned name`);
    }
  });

  it('the trailer is the allow-listed YouTube form', () => {
    assert.match(fixture().built['Trailer URL'], /^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]+$/);
  });

  it('the fixture holds no API key', () => {
    assert.doesNotMatch(fixture().text, /api_key/i);
  });
});
