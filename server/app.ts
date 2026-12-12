import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createTmdbClient, type TmdbClient } from './tmdb';
import { describeError } from './bootstrap';
import { createCatalogueStore, type FsHooks, type Logger } from './catalogueStore';
import { catalogueRoutes } from './routes/catalogue';
import { tmdbRoutes } from './routes/tmdb';
import { TMDB_IMAGE_ORIGIN } from './tmdbRow';
import { mountStaticSpa } from './hosting';
import { hostCheck } from './hostCheck';
import type { HealthResponse } from '../src/types/api';

export { joinNames, type FsHooks } from './catalogueStore';

export interface CreateAppOptions {
  /** Absolute path of the catalogue CSV. The entry point resolves it from process.cwd(). */
  csvPath: string;
  tmdbApiKey?: string;
  /** Defaults to the axios-based client with retries; tests pass a stub. */
  tmdb?: TmdbClient;
  clientOrigin?: string;
  rateLimitPerMinute?: number;
  /** Test seam: awaited before the initial CSV load, so requests can be made while not ready. */
  onBeforeLoad?: () => Promise<void>;
  logger?: Logger;
  /** Test seam: the clock an import stamps `Date Added` from. Defaults to the system clock. */
  now?: () => Date;
  /** Test seam: replace the file-system calls that tests need to fail or intercept. */
  fsHooks?: Partial<FsHooks>;
  /**
   * Built SPA directory (Vite's dist/) to serve alongside /api, with an index.html fallback for
   * client routes. Unset (dev, tests): API only — Vite serves the app. The caller checks it exists.
   */
  staticDir?: string;
  /**
   * Express 'trust proxy' value (hop count or an address list). Unset: not trusted. Never `true`:
   * that trusts every X-Forwarded-For hop, so any client could pick its own rate-limit key.
   */
  trustProxy?: number | string;
  /**
   * Host names (normalised with hostnameOf) the server answers to; any other `Host` gets `421`.
   * Unset/null: no check (tests, and a wildcard listen without ALLOWED_HOSTS).
   */
  allowedHosts?: ReadonlySet<string> | null;
}

export interface CreatedApp {
  app: Express;
  /** Resolves once the initial CSV load has finished (successfully or not). */
  ready: Promise<void>;
  /** Resolves once every catalogue operation queued before the call has settled (graceful shutdown). */
  drain: () => Promise<void>;
}

// Everything the built SPA loads: its own bundle, TMDB posters, POSTER_FALLBACK (a data: URI), and
// Ant Design's CSS-in-JS, which injects <style> tags at runtime ('unsafe-inline' in style-src).
// upgrade-insecure-requests is dropped: every URL is relative or already https, and on a plain-HTTP
// LAN/host deployment it would rewrite the app's own same-origin requests to https and break them.
const CSP_DIRECTIVES = {
  'img-src': ["'self'", 'data:', TMDB_IMAGE_ORIGIN],
  'style-src': ["'self'", "'unsafe-inline'"],
  'script-src': ["'self'"],
  'connect-src': ["'self'"],
  'upgrade-insecure-requests': null,
};

export function createApp(options: CreateAppOptions): CreatedApp {
  const {
    csvPath,
    tmdbApiKey,
    tmdb = createTmdbClient({ apiKey: tmdbApiKey }),
    clientOrigin = 'http://localhost:3000',
    rateLimitPerMinute = 300,
    onBeforeLoad,
    logger = console,
    now = () => new Date(),
    fsHooks,
    staticDir,
    trustProxy,
    allowedHosts,
  } = options;

  const store = createCatalogueStore({ csvPath, fsHooks, logger, onBeforeLoad });

  const app = express();
  // Only behind a reverse proxy: trusting X-Forwarded-For without one lets clients pick their own
  // rate-limit key by spoofing the header.
  if (trustProxy !== undefined) app.set('trust proxy', trustProxy);
  // First, so a refused request does no other work.
  if (allowedHosts) app.use(hostCheck(allowedHosts));
  app.use(helmet({ contentSecurityPolicy: { directives: CSP_DIRECTIVES } }));
  app.use(cors({ origin: clientOrigin }));
  app.use(compression());
  app.use(express.json({ limit: '10kb' }));

  const apiLimiter = rateLimit({ windowMs: 60000, limit: rateLimitPerMinute, standardHeaders: true, legacyHeaders: false });
  app.use('/api', apiLimiter);

  // Async handlers need no wrapper: Express 5 forwards their rejections to the error middleware.
  // Routes still map their own storage/TMDB failures; only unexpected throws reach the generic 500.

  app.get('/api/health', (_req: Request, res: Response<HealthResponse>) => {
    const { ready, loadError, count } = store.status();
    res.json({ status: loadError ? 'error' : ready ? 'ok' : 'loading', movies: count });
  });

  app.use(['/api/movies', '/api/tmdb/import', '/api/tmdb/search'], async (_req, res, next) => {
    if (!store.status().ready) {
      res.status(503).json({ error: 'Data still loading' });
      return;
    }
    // Retry the failed boot load on every request, so a file fixed by hand recovers on "Try Again"
    // (the store always reloads while loadError is set).
    if (store.status().loadError) await store.reloadForRead();
    if (store.status().loadError) {
      res.status(500).json({ error: 'Catalogue file could not be loaded; see server log' });
      return;
    }
    next();
  });

  app.use(catalogueRoutes(store, logger));
  app.use(tmdbRoutes(store, { tmdb, tmdbApiKey, logger, now }));

  // Unknown API paths get JSON, never the SPA's HTML (a typo'd fetch would otherwise "succeed").
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (staticDir) mountStaticSpa(app, staticDir);

  app.use((err: Error & { status?: number; statusCode?: number }, _req: Request, res: Response, next: NextFunction) => {
    // Response already started: let Express close the connection.
    if (res.headersSent) {
      next(err);
      return;
    }
    // body-parser and friends tag client errors (malformed JSON → 400, oversized body → 413);
    // pass those through with a generic message rather than reporting them as server faults.
    const status = err.status ?? err.statusCode;
    if (status !== undefined && status >= 400 && status < 500) {
      res.status(status).json({ error: status === 413 ? 'Request body too large' : 'Bad request' });
      return;
    }
    // One line, never the object: util.inspect of an HTTP-client error can print request secrets.
    logger.error('Unhandled error:', describeError(err));
    res.status(500).json({ error: 'Internal server error' });
  });

  return { app, ready: store.ready, drain: store.drain };
}
