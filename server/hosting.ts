import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import path from 'path';

// Vite emits content-hashed file names under assets/, so those can be cached for a year; anything
// else (index.html, favicon, manifest) must revalidate so a redeploy takes effect on the next load.
const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';
const REVALIDATE_CACHE = 'no-cache';

/**
 * Serve the built SPA from `staticDir` with an index.html fallback for client routes. Mount after
 * every API route and the JSON /api 404, before the error middleware.
 */
export function mountStaticSpa(app: Express, staticDir: string): void {
  const indexHtml = path.join(staticDir, 'index.html');
  app.use(express.static(staticDir, {
    index: false,
    setHeaders: (res, filePath) => {
      const top = path.relative(staticDir, filePath).split(path.sep)[0];
      res.setHeader('Cache-Control', top === 'assets' ? IMMUTABLE_CACHE : REVALIDATE_CACHE);
    },
  }));
  // Client routes (/movies, /stats?tab=…) get index.html so deep links and reloads work. Paths
  // with an extension are missing files: a 404 beats HTML served as a stale JS chunk.
  app.get(/^(?!\/api(?:\/|$))/, (req: Request, res: Response, next: NextFunction) => {
    if (path.extname(req.path) !== '') {
      next();
      return;
    }
    res.sendFile(indexHtml, { headers: { 'Cache-Control': REVALIDATE_CACHE } }, (err) => {
      if (err) next(err);
    });
  });
}
