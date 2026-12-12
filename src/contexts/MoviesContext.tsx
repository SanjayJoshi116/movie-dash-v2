import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { CATALOGUE_COLUMNS, type Movie } from '../types/movie';
import type { MoviesResponse } from '../types/api';
import { classifyLoadError, firstLoadRetryDelay } from './moviesLoad';
import { assignRowKeys } from '../utils/rowKeys';

/**
 * Every catalogue column becomes a string (`''` when missing or not a string) — a short row
 * or a catalogue without a column must not crash a `.split`/`localeCompare` in any view.
 * Extra (non-catalogue) keys are kept, so the export still writes them.
 */
function normalizeMovie(row: unknown): Movie {
  const source = typeof row === 'object' && row !== null ? (row as Record<string, unknown>) : {};
  const normalized: Record<string, unknown> = { ...source };
  for (const column of CATALOGUE_COLUMNS) {
    const value = source[column];
    normalized[column] = typeof value === 'string' ? value : '';
  }
  return normalized as unknown as Movie;
}

/** When the tab becomes visible and the last load is older than this, the catalogue is re-checked. */
const RECHECK_AFTER_MS = 60_000;

/**
 * What the current load is for: `first` (until a load succeeds; failures retry, then show the
 * full-page error), `refresh` (a refetch() call: spinner + refreshError) or `check` (the silent
 * re-check when the tab returns: no spinner, no error, no settle waiters).
 */
type LoadMode = 'first' | 'refresh' | 'check';

interface MoviesState {
  movies: Movie[];
  /** True only until the first load finishes — drives the full-page skeleton. */
  loading: boolean;
  /** True while a refetch() after the first load is in flight; the page stays mounted. */
  refreshing: boolean;
  /** First-load failure (full-page error). */
  error: string | null;
  /** A refetch() failed; the last loaded `movies` are still shown. Cleared by the next refetch and by any successful load. */
  refreshError: string | null;
  /** Starts a reload; the promise settles (never rejects) once that reload has finished, success or failure. */
  refetch: () => Promise<void>;
}

const MoviesContext = createContext<MoviesState>({
  movies: [],
  loading: true,
  refreshing: false,
  error: null,
  refreshError: null,
  refetch: () => Promise.resolve(),
});

export const MoviesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [fetchKey, setFetchKey] = useState(0);
  // Once data has loaded, refetches (after add/delete) must not flip `loading` — LoadingError
  // would swap the whole page for a skeleton and unmount open dialogs, sort, and pagination.
  const hasLoadedRef = useRef(false);
  // Automatic first-load retries used so far (moviesLoad.ts decides how many); reset on success and on refetch().
  const attemptRef = useRef(0);
  const modeRef = useRef<LoadMode>('first');
  // ETag of the last list applied: an equal one means the same data, so setMovies is skipped.
  const etagRef = useRef<string | undefined>(undefined);
  // When the last load finished (or a check failed): the tab-return re-check waits RECHECK_AFTER_MS after it.
  const lastLoadAtRef = useRef(0);
  // A load (or a scheduled first-load retry) is pending: no re-check starts meanwhile.
  const inFlightRef = useRef(true);
  // refetch() callers waiting for the next load to settle (ErrorBoundary's "Try Again" waits on it).
  const settleRef = useRef<Array<() => void>>([]);
  const settle = () => {
    const waiting = settleRef.current;
    settleRef.current = [];
    waiting.forEach((resolve) => resolve());
  };

  const refetch = useCallback(() => {
    if (hasLoadedRef.current) {
      modeRef.current = 'refresh';
      setRefreshError(null);
      setRefreshing(true);
    } else {
      modeRef.current = 'first';
      attemptRef.current = 0;
      setError(null);
      setLoading(true);
    }
    inFlightRef.current = true;
    setFetchKey(k => k + 1);
    return new Promise<void>((resolve) => { settleRef.current.push(resolve); });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const mode = modeRef.current;
    // Every way out but a retry or an abort ends the load (a retry stays in flight; an abort's
    // successor load is already in flight). `stamp` restarts the RECHECK_AFTER_MS wait.
    const finish = (stamp: boolean) => {
      inFlightRef.current = false;
      if (stamp) lastLoadAtRef.current = Date.now();
    };

    axios
      .get<MoviesResponse>('/api/movies', { signal: controller.signal })
      .then((response) => {
        // A 200 that isn't a list (e.g. a proxy's HTML page) is a failed load, not data: every
        // page would otherwise crash on `.filter`. Thrown so the .catch below handles it.
        if (!Array.isArray(response.data)) throw new Error('Unexpected response from the server');
        hasLoadedRef.current = true;
        attemptRef.current = 0;
        finish(true);
        // An unchanged catalogue keeps its array identity, so nothing downstream recomputes. The
        // browser revalidates (no-cache + ETag) and hands a 304 over as a 200 with the same ETag.
        const etag: unknown = response.headers.etag;
        const sameData = typeof etag === 'string' && etag === etagRef.current;
        etagRef.current = typeof etag === 'string' ? etag : undefined;
        if (!sameData) setMovies(assignRowKeys(response.data.map(normalizeMovie)));
        setLoading(false);
        setRefreshing(false);
        setRefreshError(null);
        settle();
      })
      .catch((err: unknown) => {
        if (axios.isCancel(err)) return;
        const failure = classifyLoadError(err);
        if (mode === 'check') {
          // Silent: the last data stays, with no message; the next check waits RECHECK_AFTER_MS again.
          finish(true);
          return;
        }
        if (hasLoadedRef.current) {
          finish(false);
          setRefreshError(failure.message);
          setRefreshing(false);
          settle();
          return;
        }
        const delay = firstLoadRetryDelay(failure.kind, attemptRef.current);
        if (delay !== null) {
          // Server unreachable or still loading (e.g. Vite up before Express): keep the skeleton up and
          // try again (the setFetchKey bump re-runs this effect).
          attemptRef.current += 1;
          retryTimer = setTimeout(() => setFetchKey((k) => k + 1), delay);
          return;
        }
        finish(false);
        setError(failure.message);
        setLoading(false);
        settle();
      });

    return () => {
      controller.abort();
      clearTimeout(retryTimer);
    };
  }, [fetchKey]);

  // Tab back in view after a while: re-check the catalogue quietly (hand edits, Excel saves).
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (!hasLoadedRef.current || inFlightRef.current) return;
      if (Date.now() - lastLoadAtRef.current <= RECHECK_AFTER_MS) return;
      modeRef.current = 'check';
      inFlightRef.current = true;
      setFetchKey((k) => k + 1);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const value = useMemo<MoviesState>(
    () => ({ movies, loading, refreshing, error, refreshError, refetch }),
    [movies, loading, refreshing, error, refreshError, refetch]
  );

  return (
    <MoviesContext.Provider value={value}>
      {children}
    </MoviesContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its provider, same as ThemeContext
export function useMoviesContext(): MoviesState {
  return useContext(MoviesContext);
}
