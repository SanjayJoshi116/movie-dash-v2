/** TMDB's poster widths (`/configuration` `poster_sizes`, minus `original`). */
export const TMDB_POSTER_WIDTHS = [92, 154, 185, 342, 500, 780] as const;

// A stored Poster URL is `https://image.tmdb.org/t/p/w500/<file>`: the size is one path segment.
const TMDB_SIZED_URL = /^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+(\/.+)$/;

const widthFor = (px: number): number =>
  TMDB_POSTER_WIDTHS.find((w) => w >= px) ?? TMDB_POSTER_WIDTHS[TMDB_POSTER_WIDTHS.length - 1];

export interface PosterSource {
  src: string;
  /** A 1x/2x pair for high-density screens; absent for URLs that aren't sized TMDB images. */
  srcSet?: string;
}

/**
 * The `src`/`srcSet` for a poster shown `cssWidth` CSS pixels wide: the smallest TMDB size at
 * least that wide, and one at least twice as wide for 2x screens. Anything that isn't a sized TMDB
 * image URL (a blank value, POSTER_FALLBACK's data URI, another host) comes back unchanged. Only
 * the request changes; the stored Poster URL is never rewritten.
 */
export function posterSrc(url: string, cssWidth: number): PosterSource {
  const match = TMDB_SIZED_URL.exec(url);
  if (!match) return { src: url };
  const [, base, file] = match;
  const at = (w: number) => `${base}w${w}${file}`;
  return { src: at(widthFor(cssWidth)), srcSet: `${at(widthFor(cssWidth))} 1x, ${at(widthFor(cssWidth * 2))} 2x` };
}
