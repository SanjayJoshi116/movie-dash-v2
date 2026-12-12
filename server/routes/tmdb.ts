import { Router, type Request, type Response } from 'express';
import type { Movie } from '../../src/types/movie';
import type {
  ApiError, ImportResponse, PersonCandidate, RefreshResponse, RefreshStatus, SearchResponse, SearchResult,
} from '../../src/types/api';
import { CatalogueChangedError, type CatalogueStore, type Logger } from '../catalogueStore';
import {
  buildImportRow, DATE_ADDED_COLUMN, formatDateAdded, isTitledDetails, mergeRefreshed, oneLine, str as asString, TMDB_APPEND, TMDB_IMAGE_BASE,
  TMDB_IMAGE_ORIGIN, type ImportRow,
} from '../tmdbRow';
import { mapWithConcurrency } from '../pool';
import { parseIdsRequest } from './catalogue';
import { TmdbRequestError, tmdbErrorStatus, type TmdbClient } from '../tmdb';
import { describeError } from '../bootstrap';
import { IMDB_ID, TMDB_ID } from '../../src/utils/tmdbLink';

interface TmdbMovieSummary {
  id: number;
  title: string;
  release_date?: string;
  original_language?: string;
  poster_path?: string | null;
  popularity?: number;
  overview?: unknown;
  vote_average?: unknown;
  vote_count?: unknown;
  original_title?: unknown;
}
interface TmdbFindResponse { movie_results?: unknown }
interface TmdbCrewCredit extends TmdbMovieSummary { job?: string }
interface TmdbSearchMovieResponse { results: TmdbMovieSummary[] }
interface TmdbPerson {
  id: number;
  name?: string;
  known_for_department?: string;
  profile_path?: string | null;
  known_for?: { title?: string; name?: string }[];
}
interface TmdbSearchPersonResponse { results: TmdbPerson[] }
interface TmdbPersonCreditsResponse { cast?: TmdbMovieSummary[]; crew?: TmdbCrewCredit[] }

const MAX_PEOPLE = 5;
/** Longest overview a search result carries (the dialog shows two lines of it). */
export const OVERVIEW_MAX = 300;
const MAX_RESULTS = 20;
const ROLES = ['cast', 'director'] as const;
type Role = (typeof ROLES)[number];
const TMDB_PROFILE_BASE = `${TMDB_IMAGE_ORIGIN}/t/p/w185`;
/** Most ids one refresh accepts, and how many TMDB requests it keeps in flight. */
export const REFRESH_MAX = 50;
export const REFRESH_CONCURRENCY = 4;
const REFRESH_MAX_ATTEMPTS = 3;

type Fetched = { status: 'ok'; row: ImportRow } | { status: Exclude<RefreshStatus, 'refreshed'> };

function toCandidate(p: TmdbPerson): PersonCandidate {
  return {
    id: p.id,
    name: p.name ?? '',
    knownFor: (p.known_for ?? []).map((k) => k.title ?? k.name ?? '').filter((t) => t !== '').slice(0, 3),
    department: p.known_for_department ?? '',
    profileUrl: p.profile_path ? `${TMDB_PROFILE_BASE}${p.profile_path}` : '',
  };
}

/**
 * A person's credits as search results: each film once (an actor credited for several roles, or a
 * co-director, appears once per credit; keep the first), narrowed by title text and release year,
 * most popular first so the 20-result cut keeps the films people look for.
 */
export function rankCredits<T extends TmdbMovieSummary>(credits: readonly T[], { query, year }: { query: string; year: string }): T[] {
  const seen = new Set<number>();
  const needle = query.toLowerCase();
  return credits
    .filter((m) => {
      if (seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    })
    .filter((m) => !needle || (m.title ?? '').toLowerCase().includes(needle))
    .filter((m) => !year || m.release_date?.slice(0, 4) === year)
    .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
}

/** `text` on one line, cut at a word boundary to at most `max` characters (with "…"). */
export function shortenOverview(raw: unknown, max = OVERVIEW_MAX): string {
  const text = oneLine(raw);
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

const finite = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);

/** A search result the dialog shows: what tells same-name films apart, plus whether it's imported. */
function toResult(m: TmdbMovieSummary, imported: boolean): SearchResult {
  const title = asString(m.title);
  const originalTitle = oneLine(m.original_title);
  const votes = finite(m.vote_count);
  const vote = finite(m.vote_average);
  const overview = shortenOverview(m.overview);
  return {
    id: m.id,
    title,
    year: asString(m.release_date).slice(0, 4),
    language: m.original_language ?? '',
    posterUrl: m.poster_path ? `${TMDB_IMAGE_BASE}${m.poster_path}` : '',
    alreadyImported: imported,
    ...(overview ? { overview } : {}),
    ...(vote !== null && votes !== null && votes > 0 ? { voteAverage: vote } : {}),
    ...(originalTitle && originalTitle !== title.trim() ? { originalTitle } : {}),
  };
}

export interface TmdbRoutesOptions {
  tmdb: TmdbClient;
  tmdbApiKey?: string;
  logger: Logger;
  /** The clock behind an import's `Date Added`. */
  now: () => Date;
}

// TMDB import — lets the Movies page pull new rows into the CSV without leaving the browser
// (it replaced the standalone Tk search script, retired since). The key (TMDB_API_KEY) never reaches
// the client since all TMDB calls happen server-side.
export function tmdbRoutes(store: CatalogueStore, { tmdb, tmdbApiKey, logger, now }: TmdbRoutesOptions): Router {
  const router = Router();

  router.get('/api/tmdb/search', async (req: Request, res: Response<SearchResponse | ApiError>) => {
    if (!tmdbApiKey) {
      res.status(503).json({ error: 'TMDB_API_KEY not configured on server' });
      return;
    }
    const query = typeof req.query.query === 'string' ? req.query.query.trim() : '';
    const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

    // A pasted TMDB/IMDb link (the client parses it): exactly that film, checked before
    // any search-only parameter, which it ignores.
    const tmdbIdParam = str(req.query.tmdbId);
    const imdbIdParam = str(req.query.imdbId);
    if (tmdbIdParam || imdbIdParam) {
      if (tmdbIdParam ? !TMDB_ID.test(tmdbIdParam) : !IMDB_ID.test(imdbIdParam)) {
        res.status(400).json({ error: 'tmdbId must be a positive whole number; imdbId must be tt followed by 7 to 10 digits' });
        return;
      }
      let found: TmdbMovieSummary[];
      try {
        if (tmdbIdParam) {
          const details = await tmdb.get<TmdbMovieSummary | null>(`/movie/${tmdbIdParam}`);
          // The id asked for is the id: TMDB echoes it, but a stub or proxy body may not.
          found = isTitledDetails(details) ? [{ ...details, id: Number(tmdbIdParam) }] : [];
        } else {
          const findRes = await tmdb.get<TmdbFindResponse | null>(`/find/${imdbIdParam}`, { external_source: 'imdb_id' });
          // Only well-formed, titled film entries: a malformed reply is "no match", not a crash, and an
          // untitled one would show as a blank result (B289).
          found = (Array.isArray(findRes?.movie_results) ? findRes.movie_results : [])
            .filter((m): m is TmdbMovieSummary => isTitledDetails(m) && typeof (m as TmdbMovieSummary).id === 'number')
            .slice(0, 1);
        }
      } catch (err) {
        if (tmdbErrorStatus(err) === 404) {
          found = [];
        } else {
          logger.error('TMDB lookup failed:', describeError(err));
          res.status(502).json({ error: 'TMDB request failed' });
          return;
        }
      }
      await store.reloadForRead();
      res.json({ lookup: tmdbIdParam ? 'tmdb' : 'imdb', results: found.map((m) => toResult(m, store.has(String(m.id)))) });
      return;
    }

    // `person` is the name; `actor` (the original name) still works.
    const person = str(req.query.person) || str(req.query.actor);
    const yearParam = str(req.query.year);
    const year = /^\d{4}$/.test(yearParam) ? yearParam : '';
    const roleParam = str(req.query.role) || 'cast';
    if (!(ROLES as readonly string[]).includes(roleParam)) {
      res.status(400).json({ error: 'role must be cast or director' });
      return;
    }
    const role = roleParam as Role;
    // Anything but a positive integer is ignored (first match is used).
    const personIdParam = str(req.query.personId);
    const requestedPersonId = /^[1-9]\d*$/.test(personIdParam) ? Number(personIdParam) : null;

    if (!query && !person) {
      res.status(400).json({ error: 'query or actor is required' });
      return;
    }

    let results: TmdbMovieSummary[];
    let people: PersonCandidate[] | undefined;
    let personId: number | undefined;
    try {
      if (person) {
        // Runs even when personId is given, so the candidate list stays the same while switching.
        const personRes = await tmdb.get<TmdbSearchPersonResponse | null>('/search/person', { query: person });
        people = (personRes?.results ?? []).slice(0, MAX_PEOPLE).map(toCandidate);
        // A personId outside the candidates is still honoured: the client picked it from somewhere.
        personId = requestedPersonId ?? people[0]?.id;
        if (personId === undefined) {
          res.json({ results: [], people });
          return;
        }
        const creditsRes = await tmdb.get<TmdbPersonCreditsResponse | null>(`/person/${personId}/movie_credits`);
        const credits = role === 'director'
          ? (creditsRes?.crew ?? []).filter((c) => c.job === 'Director')
          : (creditsRes?.cast ?? []);
        results = rankCredits(credits, { query, year });
      } else {
        const searchRes = await tmdb.get<TmdbSearchMovieResponse | null>('/search/movie', {
          query,
          ...(year ? { primary_release_year: year } : {}),
        });
        results = searchRes?.results ?? [];
      }
    } catch (err) {
      logger.error('TMDB search failed:', describeError(err));
      res.status(502).json({ error: 'TMDB request failed' });
      return;
    }

    // After the TMDB calls, so the op queue is never held across network I/O.
    await store.reloadForRead();
    res.json({
      ...(people ? { people, personId } : {}),
      results: results.slice(0, MAX_RESULTS).map((m) => toResult(m, store.has(String(m.id)))),
    });
  });

  const inFlightImports = new Set<number>();

  router.post('/api/tmdb/import', async (req: Request, res: Response<ImportResponse | ApiError>) => {
    if (!tmdbApiKey) {
      res.status(503).json({ error: 'TMDB_API_KEY not configured on server' });
      return;
    }
    const movieId = Number((req.body as { movieId?: unknown } | undefined)?.movieId);
    if (!Number.isInteger(movieId) || movieId <= 0) {
      res.status(400).json({ error: 'Invalid movieId' });
      return;
    }
    // Fast-path rejection (no TMDB calls spent); the authoritative duplicate check runs again
    // inside the op queue below. Reconcile first so a row another tool removed doesn't block it.
    await store.reloadForRead();
    if (inFlightImports.has(movieId) || store.has(String(movieId))) {
      res.status(409).json({ error: 'Movie already in catalogue' });
      return;
    }

    inFlightImports.add(movieId);
    try {
      let row: Movie;
      try {
        // Network I/O happens outside the op queue so a slow/retrying TMDB call never blocks
        // other imports, deletes, or list requests. One request per movie.
        const details = await tmdb.get<unknown>(`/movie/${movieId}`, { append_to_response: TMDB_APPEND });
        // A 200 that isn't a titled movie record (null body, a proxy's HTML page) must not be
        // stored as a blank row. Missing credits/keywords parts only cost those columns.
        if (!isTitledDetails(details)) {
          logger.error(`TMDB import fetch failed: /movie/${movieId} returned no usable movie record`);
          res.status(502).json({ error: 'TMDB request failed' });
          return;
        }
        // Carries Keywords/Tags and the other extended columns too: the append maps them onto the
        // header on disk by name, so a file without a column stores no value for it and is never
        // given the column.
        // Date Added is the import time; a refresh builds no such key, so it never changes it.
        row = { ...buildImportRow(movieId, details), [DATE_ADDED_COLUMN]: formatDateAdded(now()) } as Movie;
      } catch (err) {
        if (tmdbErrorStatus(err) === 404) {
          res.status(404).json({ error: 'Movie not found on TMDB' });
          return;
        }
        // Only a TMDB failure is a 502. A throw while building the row (a malformed genres list)
        // is a bug-shaped failure: let the error middleware answer with its generic 500.
        if (!(err instanceof TmdbRequestError)) throw err;
        logger.error('TMDB import fetch failed:', describeError(err));
        res.status(502).json({ error: 'TMDB request failed' });
        return;
      }

      let saved: Movie | null;
      try {
        saved = await store.enqueue(async (tx) => {
          await tx.reloadIfChanged();
          if (store.has(row['Movie ID'])) return null;
          return tx.append(row);
        });
      } catch (err) {
        logger.error('Failed to save imported movie to CSV:', describeError(err));
        res.status(500).json({ error: 'Failed to save movie' });
        return;
      }
      if (!saved) {
        res.status(409).json({ error: 'Movie already in catalogue' });
        return;
      }
      res.status(201).json(saved);
    } finally {
      inFlightImports.delete(movieId);
    }
  });

  // Re-fetch stored movies from TMDB and update their TMDB-derived values in place. Fetches run
  // outside the op queue (4 at a time); the merge and the single rewrite run inside it, on the
  // rows as they are then, so a concurrent external edit or delete is respected.
  router.post('/api/movies/refresh', async (req: Request, res: Response<RefreshResponse | ApiError>) => {
    if (!tmdbApiKey) {
      res.status(503).json({ error: 'TMDB_API_KEY not configured on server' });
      return;
    }
    const parsed = parseIdsRequest(req.body, REFRESH_MAX);
    if ('error' in parsed) {
      res.status(400).json(parsed);
      return;
    }
    const { ids, operation } = parsed;
    await store.reloadForRead();

    const fetchOne = async (id: string): Promise<Fetched> => {
      // Not in the catalogue, or not a TMDB id: nothing to refresh, no TMDB call spent.
      if (!store.has(id) || !/^[1-9]\d*$/.test(id)) return { status: 'not_found' };
      try {
        const details = await tmdb.get<unknown>(`/movie/${id}`, { append_to_response: TMDB_APPEND });
        if (!isTitledDetails(details)) {
          logger.error(`TMDB refresh failed: /movie/${id} returned no usable movie record`);
          return { status: 'failed' };
        }
        return { status: 'ok', row: buildImportRow(Number(id), details) };
      } catch (err) {
        if (tmdbErrorStatus(err) === 404) return { status: 'not_found' };
        logger.error(`TMDB refresh failed for ${id}:`, describeError(err));
        return { status: 'failed' };
      }
    };
    const fetched = await mapWithConcurrency(ids, REFRESH_CONCURRENCY, async (id) => [id, await fetchOne(id)] as const);

    try {
      const results = await store.enqueue(async (tx) => {
        await tx.reloadIfChanged();
        for (let attempt = 1; ; attempt++) {
          const statuses = new Map<string, RefreshStatus>();
          const updates = new Map<string, ImportRow>();
          for (const [id, f] of fetched) {
            if (f.status !== 'ok') statuses.set(id, f.status);
            else if (!store.has(id)) statuses.set(id, 'not_found'); // deleted since the fetch
            else {
              updates.set(id, f.row);
              statuses.set(id, 'refreshed');
            }
          }
          if (updates.size > 0) {
            const rows = store.list().map((m) => {
              const row = updates.get(m['Movie ID']);
              return row ? mergeRefreshed(m, row) : m;
            });
            try {
              await tx.rewrite(rows, { operation });
            } catch (err) {
              // Another writer got there first: redo the merge on its contents (TMDB data reused).
              if (!(err instanceof CatalogueChangedError) || attempt >= REFRESH_MAX_ATTEMPTS) throw err;
              await tx.reload();
              continue;
            }
          }
          return ids.map((id) => ({ id, status: statuses.get(id) as RefreshStatus }));
        }
      });
      res.json({ results });
    } catch (err) {
      logger.error('Failed to rewrite CSV after refresh:', describeError(err));
      res.status(500).json({ error: 'Failed to save refreshed movies' });
    }
  });

  return router;
}
