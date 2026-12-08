import { test } from 'node:test';
import assert from 'node:assert/strict';
import { posterSrc } from '../../src/utils/posterSize';
import { POSTER_FALLBACK } from '../../src/utils/poster';

const stored = 'https://image.tmdb.org/t/p/w500/abc123.jpg';
const at = (w: number) => `https://image.tmdb.org/t/p/w${w}/abc123.jpg`;

test('picks the smallest size at least as wide, and one at least twice as wide for 2x', () => {
  for (const [width, one, two] of [
    [48, 92, 154], [92, 92, 185], [93, 154, 342], [180, 185, 500], [240, 342, 500], [480, 500, 780],
  ] as const) {
    assert.deepEqual(posterSrc(stored, width), { src: at(one), srcSet: `${at(one)} 1x, ${at(two)} 2x` }, `width ${width}`);
  }
});

test('wider than every size falls back to the largest', () => {
  assert.deepEqual(posterSrc(stored, 2000), { src: at(780), srcSet: `${at(780)} 1x, ${at(780)} 2x` });
});

test('rewrites any stored size, not just w500', () => {
  assert.equal(posterSrc('https://image.tmdb.org/t/p/w780/x.jpg', 48).src, 'https://image.tmdb.org/t/p/w92/x.jpg');
});

test('anything that is not a sized TMDB image URL comes back unchanged, without srcSet', () => {
  for (const url of [
    '', POSTER_FALLBACK, 'https://example.com/t/p/w500/a.jpg', 'https://image.tmdb.org/t/p/original/a.jpg',
    'http://image.tmdb.org/t/p/w500/a.jpg',
  ]) {
    assert.deepEqual(posterSrc(url, 48), { src: url }, url);
  }
});
