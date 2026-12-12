import { Router, type Request, type Response } from 'express';
import type { Movie } from '../../src/types/movie';
import type {
  ApiError, BulkDeleteResponse, DeleteResponse, MovieResponse, MoviesResponse, RestoreResponse,
} from '../../src/types/api';
import { CatalogueChangedError, type CatalogueStore, type Logger } from '../catalogueStore';
import { describeError } from '../bootstrap';

const DELETE_MAX_ATTEMPTS = 3;
const MAX_ID_LENGTH = 32;
/** How many deletes Undo can reach back. In memory only: a restart forgets them (backups remain). */
export const TRASH_SIZE = 20;

/** Most ids one bulk delete accepts. */
export const BULK_DELETE_MAX = 200;

interface TrashEntry { id: string; row: Movie; deletedAt: number }

/**
 * A request body's `ids`: 1 to `max` movie-id strings of 1–32 characters, de-duplicated in first-seen
 * order. Anything else is null, which the route answers with 400.
 */
export function parseIdList(body: unknown, max: number): string[] | null {
  const ids = (body as { ids?: unknown } | undefined)?.ids;
  if (!Array.isArray(ids) || ids.length === 0) return null;
  if (!ids.every((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= MAX_ID_LENGTH)) return null;
  const unique = [...new Set(ids)];
  return unique.length <= max ? unique : null;
}

/** List, get-by-id and delete. Mounted after the readiness middleware. */
export function catalogueRoutes(store: CatalogueStore, logger: Logger): Router {
  const router = Router();
  // Newest last; one entry per id (deleting a re-imported movie replaces its older entry).
  let trash: TrashEntry[] = [];
  const remember = (id: string, row: Movie) => {
    trash = [...trash.filter((t) => t.id !== id), { id, row, deletedAt: Date.now() }].slice(-TRASH_SIZE);
  };

  // One check for every `:id` route (copied per route before).
  router.param('id', (_req, res, next, id: string) => {
    if (!id || id.length > MAX_ID_LENGTH) {
      res.status(400).json({ error: 'Invalid movie id' });
      return;
    }
    next();
  });

  router.get('/api/movies', async (req: Request, res: Response<MoviesResponse>) => {
    await store.reloadForRead();
    const etag = store.etag();
    res.set('Cache-Control', 'no-cache');
    res.set('ETag', etag);
    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }
    res.json(store.list());
  });

  router.get('/api/movies/:id', async (req: Request<{ id: string }>, res: Response<MovieResponse | ApiError>) => {
    await store.reloadForRead();
    const movie = store.get(req.params.id);
    if (movie) {
      res.json(movie);
    } else {
      res.status(404).json({ error: 'Movie not found' });
    }
  });

  router.delete('/api/movies/:id', async (req: Request<{ id: string }>, res: Response<DeleteResponse | ApiError>) => {
    const { id } = req.params;
    try {
      const removed = await store.enqueue(async (tx): Promise<Movie | null> => {
        await tx.reloadIfChanged();
        for (let attempt = 1; ; attempt++) {
          const target = store.get(id);
          if (!target) return null;
          try {
            // Writes first and swaps memory only on success: a failed write leaves both untouched.
            await tx.rewrite(store.list().filter((m) => m !== target));
          } catch (err) {
            // Another tool wrote the file while the rewrite was prepared: redo it on the new contents.
            if (!(err instanceof CatalogueChangedError) || attempt >= DELETE_MAX_ATTEMPTS) throw err;
            await tx.reload();
            continue;
          }
          remember(id, target);
          return target;
        }
      });
      if (!removed) {
        res.status(404).json({ error: 'Movie not found' });
        return;
      }
      res.json(removed);
    } catch (err) {
      logger.error('Failed to rewrite CSV after delete:', describeError(err));
      res.status(500).json({ error: 'Failed to delete movie' });
    }
  });

  // Many movies in one rewrite (one backup, one fingerprint check) instead of one per movie. Every
  // row with a listed id goes, repeated ids included. A POST with a body: proxies drop DELETE bodies.
  router.post('/api/movies/bulk-delete', async (req: Request, res: Response<BulkDeleteResponse | ApiError>) => {
    const ids = parseIdList(req.body, BULK_DELETE_MAX);
    if (!ids) {
      res.status(400).json({ error: `ids must be 1 to ${BULK_DELETE_MAX} movie ids` });
      return;
    }
    try {
      const outcome = await store.enqueue(async (tx) => {
        await tx.reloadIfChanged();
        for (let attempt = 1; ; attempt++) {
          const deleted = ids.filter((id) => store.has(id));
          const missing = ids.filter((id) => !store.has(id));
          if (deleted.length === 0) return { deleted, missing };
          const removedRows = deleted.map((id) => [id, store.get(id)] as const);
          const gone = new Set(deleted);
          try {
            await tx.rewrite(store.list().filter((m) => !gone.has(m['Movie ID'])));
          } catch (err) {
            if (!(err instanceof CatalogueChangedError) || attempt >= DELETE_MAX_ATTEMPTS) throw err;
            await tx.reload();
            continue;
          }
          for (const [id, row] of removedRows) if (row) remember(id, row);
          return { deleted, missing };
        }
      });
      res.json(outcome);
    } catch (err) {
      logger.error('Failed to rewrite CSV after bulk delete:', describeError(err));
      res.status(500).json({ error: 'Failed to delete movies' });
    }
  });

  // Undo for delete: the remembered row goes back through the same queued, duplicate-checked
  // append as an import (so it lands at the end of the file, mapped onto the current header).
  router.post('/api/movies/:id/restore', async (req: Request<{ id: string }>, res: Response<RestoreResponse | ApiError>) => {
    const { id } = req.params;
    let outcome: Movie | 'missing' | 'duplicate';
    try {
      outcome = await store.enqueue(async (tx) => {
        await tx.reloadIfChanged();
        const entry = trash.find((t) => t.id === id);
        if (!entry) return 'missing';
        if (store.has(id)) return 'duplicate';
        const stored = await tx.append(entry.row);
        trash = trash.filter((t) => t !== entry);
        return stored;
      });
    } catch (err) {
      logger.error('Failed to append restored movie to CSV:', describeError(err));
      res.status(500).json({ error: 'Failed to restore movie' });
      return;
    }
    if (outcome === 'missing') {
      res.status(404).json({ error: 'Nothing to restore for this movie' });
    } else if (outcome === 'duplicate') {
      res.status(409).json({ error: 'Movie already in catalogue' });
    } else {
      res.status(201).json(outcome);
    }
  });

  // The file exactly as stored (BOM, line endings, columns the app doesn't know): a real backup,
  // unlike Export CSV. Not behind the readiness middleware and never reloads, so it works while the
  // file can't be parsed, which is when the user needs it most.
  router.get('/api/catalogue/file', (_req, res, next) => {
    const date = new Date().toISOString().slice(0, 10);
    res.attachment(`movies-${date}.csv`);
    res.sendFile(store.filePath, { dotfiles: 'allow', headers: { 'Cache-Control': 'no-store' } }, (err) => {
      if (!err) return;
      if ((err as NodeJS.ErrnoException).code === 'ENOENT' && !res.headersSent) {
        res.removeHeader('Content-Disposition');
        res.status(404).json({ error: 'No catalogue file yet' });
        return;
      }
      next(err);
    });
  });

  return router;
}
