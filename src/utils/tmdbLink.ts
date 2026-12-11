// Add Movie: a pasted TMDB or IMDb link (or a bare IMDb id) looks up exactly that film
// (`tmdb-search-results`). Anything else, a bare number included ("1917"), is a title search.

export type TmdbLink = { tmdbId: string } | { imdbId: string };

/** A TMDB movie id: 1–10 digits, no leading zero. */
export const TMDB_ID = /^[1-9]\d{0,9}$/;
/** An IMDb title id: `tt` and 7–10 digits. */
export const IMDB_ID = /^tt\d{7,10}$/;

/** The film a pasted link names, or `null` for a title search. */
export function parseTmdbLink(text: string): TmdbLink | null {
  const value = text.trim();
  if (IMDB_ID.test(value)) return { imdbId: value };
  if (!/^(https?:\/\/)?([\w-]+\.)*(themoviedb\.org|imdb\.com)\//i.test(value)) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (host === 'themoviedb.org' || host.endsWith('.themoviedb.org')) {
    // /movie/603-the-matrix, also with a language prefix (/en/movie/603)
    const match = /^(?:\/[a-z]{2}(?:-[A-Z]{2})?)?\/movie\/([1-9]\d{0,9})(?:[-/]|$)/.exec(url.pathname);
    return match ? { tmdbId: match[1] } : null;
  }
  if (host === 'imdb.com' || host.endsWith('.imdb.com')) {
    const match = /^(?:\/[a-z]{2})?\/title\/(tt\d{7,10})(?:\/|$)/.exec(url.pathname);
    return match ? { imdbId: match[1] } : null;
  }
  return null;
}
