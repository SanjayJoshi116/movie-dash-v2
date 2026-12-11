import React, { Suspense, useCallback, useState } from 'react';
import { Alert, Button } from 'antd';
import ChunkErrorBoundary from '../components/ChunkErrorBoundary';
import { retryableLazy, retryFailedLazies } from '../utils/retryableLazy';
import type { Movie } from '../types/movie';

// Lazy: the drawer (Drawer, Descriptions, Image, Popconfirm) isn't needed for a page's first paint,
// so it stays out of the landing bundle (frontend-performance spec) and loads on first open.
// retryableLazy, like the route pages: a failed download is a ChunkLoadError (so the boundary passes
// real drawer crashes up, B178) and retryFailedLazies() lets the next open download it again.
const MovieDrawer = retryableLazy(() => import('../components/MovieDrawer'));

const DRAWER_LOAD_ERROR = "Couldn't open movie details. Check your connection and try again.";

/**
 * The movie details drawer for a page without its own movie address (Dashboard, Stats): mounted on
 * first open and kept mounted (so its close animation plays), a failed download shown inline with a
 * reload action and retried on the next open. Render `loadErrorAlert` where the page shows alerts
 * and `drawer` anywhere. The drawer shows the catalogue's current copy of the movie itself.
 */
export function useLazyMovieDrawer(): { openMovie: (movie: Movie) => void; loadErrorAlert: React.ReactNode; drawer: React.ReactNode } {
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [drawerMounted, setDrawerMounted] = useState(false);
  if (selectedMovie && !drawerMounted) setDrawerMounted(true);
  // An inline Alert, not antd `message`: message isn't on the landing route and would add ~9 kB gzip to it.
  const [loadFailed, setLoadFailed] = useState(false);
  const handleLoadError = useCallback(() => {
    setLoadFailed(true);
    setSelectedMovie(null);
    // Unmounting drops the failed boundary; the next open mounts a fresh one and downloads again.
    // Chromium fetches a failed module again; a browser that caches the failure keeps failing, which
    // is why the alert also offers a reload (B179).
    setDrawerMounted(false);
    retryFailedLazies();
  }, []);
  // A new open is a retry, so the previous failure's alert goes away.
  const openMovie = useCallback((movie: Movie) => {
    setLoadFailed(false);
    setSelectedMovie(movie);
  }, []);

  const loadErrorAlert = loadFailed && (
    <Alert
      type="error"
      showIcon
      title={DRAWER_LOAD_ERROR}
      action={<Button size="small" onClick={() => window.location.reload()}>Reload page</Button>}
      closable={{ onClose: () => setLoadFailed(false) }}
      style={{ marginBottom: 16 }}
    />
  );
  const drawer = drawerMounted && (
    <ChunkErrorBoundary onError={handleLoadError}>
      <Suspense fallback={null}>
        <MovieDrawer movie={selectedMovie} onClose={() => setSelectedMovie(null)} />
      </Suspense>
    </ChunkErrorBoundary>
  );
  return { openMovie, loadErrorAlert, drawer };
}
