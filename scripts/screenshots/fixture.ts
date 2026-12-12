// A fictional catalogue for the README screenshots (screenshot-script): every title, person and
// company is made up. Seeded, so every run draws the same rows; separate from the starter template
// and from the e2e mocks, so neither has to change for a better-looking picture.
import { mulberry32, int, pick } from '../../tests/seeded';
import type { ApiMovie } from '../../tests/helpers';

const ADJECTIVES = ['Silent', 'Crimson', 'Distant', 'Hollow', 'Golden', 'Last', 'Paper', 'Velvet', 'Northern', 'Broken', 'Midnight', 'Glass'];
const NOUNS = ['Harbour', 'Orchard', 'Signal', 'Lantern', 'Meridian', 'Tide', 'Kingdom', 'Archive', 'Frontier', 'Garden', 'Engine', 'Comet'];
const FIRST = ['Mira', 'Tomas', 'Ines', 'Kenji', 'Amara', 'Lukas', 'Priya', 'Oren', 'Sofia', 'Rafael', 'Hana', 'Elias', 'Noor', 'Dmitri'];
const LAST = ['Calder', 'Okafor', 'Lindqvist', 'Moreau', 'Takeda', 'Varga', 'Ashworth', 'Quintero', 'Sato', 'Brennan', 'Haddad', 'Novak'];
const GENRES = ['Drama', 'Comedy', 'Thriller', 'Science Fiction', 'Romance', 'Animation', 'Adventure', 'Crime', 'Fantasy', 'Mystery', 'Family', 'Documentary'];
const LANGUAGES = ['en', 'en', 'en', 'fr', 'ja', 'es', 'ko', 'hi', 'de', 'it'];
const COUNTRIES: Record<string, string> = {
  en: 'United Kingdom', fr: 'France', ja: 'Japan', es: 'Spain', ko: 'South Korea', hi: 'India', de: 'Germany', it: 'Italy',
};
const STUDIOS = ['Lantern Pictures', 'Northlight Films', 'Blue Meridian', 'Paper Crane Studio', 'Atlas Reel', 'Quiet Harbour Media'];
const KEYWORDS = ['friendship', 'road trip', 'heist', 'coming of age', 'time loop', 'small town', 'family secret', 'rivalry'];

const person = (rand: () => number) => `${pick(rand, FIRST)} ${pick(rand, LAST)}`;
const distinct = <T>(rand: () => number, items: readonly T[], n: number): T[] => {
  const pool = [...items];
  return Array.from({ length: Math.min(n, pool.length) }, () => pool.splice(int(rand, 0, pool.length - 1), 1)[0]!);
};

/** `count` rows across ~30 years, several languages and genres; ids in the reserved 9000000 range. */
export function screenshotCatalogue(count = 36, seed = 2026): ApiMovie[] {
  const rand = mulberry32(seed);
  const directors = Array.from({ length: 12 }, () => person(rand));
  const titles = new Set<string>();
  const pad2 = (n: number) => String(n).padStart(2, '0');
  /** `YYYY-MM-DD` with a random month up to `lastMonth` (then a day up to 28; the draw order is fixed). */
  const date = (year: number, lastMonth: number) => `${year}-${pad2(int(rand, 1, lastMonth))}-${pad2(int(rand, 1, 28))}`;
  return Array.from({ length: count }, (_, i) => {
    let name: string;
    do name = `The ${pick(rand, ADJECTIVES)} ${pick(rand, NOUNS)}`; while (titles.has(name));
    titles.add(name);
    const year = int(rand, 1994, 2025);
    const lang = pick(rand, LANGUAGES);
    const budget = int(rand, 2, 180) * 1_000_000;
    // Most films earn a multiple of their budget, a few lose money, some report no revenue.
    const revenue = rand() < 0.12 ? 0 : Math.round(budget * (0.4 + rand() * 4.5));
    const id = String(9_000_101 + i);
    return {
      'Movie ID': id,
      Name: name,
      Language: lang,
      Runtime: String(int(rand, 84, 168)),
      'Release Year': String(year),
      Genres: distinct(rand, GENRES, int(rand, 1, 3)).join(', '),
      Director: pick(rand, directors),
      'Actors/Actresses': Array.from({ length: 4 }, () => person(rand)).join(', '),
      'Production Company': distinct(rand, STUDIOS, int(rand, 1, 2)).join(', '),
      'Production Country': COUNTRIES[lang] ?? 'United States of America',
      'Box Office Revenue': String(revenue),
      Budget: String(budget),
      'Popularity Score': (5 + rand() * 90).toFixed(1),
      'Vote Average': (5.2 + rand() * 3.5).toFixed(1),
      'Vote Count': String(int(rand, 60, 9000)),
      'Keywords/Tags': distinct(rand, KEYWORDS, 3).join(', '),
      'Poster URL': `https://image.tmdb.org/t/p/w500/shot-${id}.jpg`,
      'Release Date': date(year, 12),
      'Date Added': `${date(2026, 11)} 20:00`,
    };
  });
}

/** A poster for a screenshot (`id`: the digits of its `shot-<id>` URL): an SVG gradient with the film's id-derived hue, so the grid isn't a wall of placeholders. */
export function posterSvg(id: string): string {
  const hue = (Number(id) * 47) % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="hsl(${hue},55%,42%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360},60%,18%)"/>
</linearGradient></defs><rect width="500" height="750" fill="url(#g)"/>
<circle cx="380" cy="170" r="90" fill="hsla(${(hue + 30) % 360},80%,80%,0.25)"/></svg>`;
}
