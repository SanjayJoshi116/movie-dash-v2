// The request and reply shapes of every /api route the client calls (api-contract-types). Types
// only, so nothing here reaches a bundle. The server types its replies with them (server/tsconfig.json
// includes this file) and the client and the server tests read them, so a renamed field fails the
// type-check on both sides instead of showing "undefined" in the UI.
import type { Movie } from './movie';

/** Every error reply: Express handlers always send `{ error }`. */
export interface ApiError {
  error: string;
}

/** `GET /api/health`. */
export interface HealthResponse {
  status: 'ok' | 'loading' | 'error';
  movies: number;
}

/** `GET /api/movies` (read-only to its reader: the server sends its current snapshot). */
export type MoviesResponse = readonly Movie[];

/** `GET /api/movies/:id`, `DELETE /api/movies/:id` (the removed row), `POST /api/movies/:id/restore` (the stored row). */
export type MovieResponse = Movie;
export type DeleteResponse = Movie;
export type RestoreResponse = Movie;

/**
 * The body of `POST /api/movies/bulk-delete` and `POST /api/movies/refresh`. `operation` ties the
 * chunks of one bulk action together, so the server pins the backup taken before the first one.
 */
export interface IdsRequest {
  ids: string[];
  operation?: string;
}

/** `POST /api/movies/bulk-delete`. */
export interface BulkDeleteResponse {
  deleted: string[];
  missing: string[];
}

export type RefreshStatus = 'refreshed' | 'not_found' | 'failed';

/** `POST /api/movies/refresh`: one result per requested id, in request order. */
export interface RefreshResponse {
  results: { id: string; status: RefreshStatus }[];
}

/** One `GET /api/tmdb/search` result: what tells same-name films apart, plus whether it's imported. */
export interface SearchResult {
  id: number;
  title: string;
  year: string;
  language: string;
  posterUrl: string;
  alreadyImported: boolean;
  /** Each only when TMDB has it (`tmdb-search-results`). */
  overview?: string;
  voteAverage?: number;
  originalTitle?: string;
}

/** A person a name search matched, so the user can pick the right one. */
export interface PersonCandidate {
  id: number;
  name: string;
  knownFor: string[];
  department: string;
  profileUrl: string;
}

/** `GET /api/tmdb/search`. */
export interface SearchResponse {
  results: SearchResult[];
  /** Person searches only: up to 5 matching people, and whose films `results` are. */
  people?: PersonCandidate[];
  personId?: number;
  /** Set when the search was a lookup by a pasted TMDB/IMDb link. */
  lookup?: 'tmdb' | 'imdb';
}

/** `POST /api/tmdb/import`: the stored row. */
export type ImportResponse = Movie;
