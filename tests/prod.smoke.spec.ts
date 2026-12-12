import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import {
  movieNameLink,
  test,
  expect,
  activeTabPane,
  filterChip,
  makeMovie,
  mockMovies,
  movieCards,
  waitForStats,
  waitForTable,
} from './helpers';

// The built app as the server ships it (`chromium-prod` project, e2e-production-smoke): the e2e API
// runs in production mode, so port 5100 serves dist/ beside /api with helmet's Content-Security-Policy
// and the static hosting + client-route fallback. Vite dev (every other spec) sends no CSP and serves
// unbundled modules, so only these tests exercise the policy, the hashed lazy chunks and the fallback
// in a browser. Every test also fails on any CSP violation the page reports.

const BUILT = existsSync(path.join(process.cwd(), 'dist', 'index.html'));
const NO_BUILD = 'no production build: run `npm run build` first (dist/index.html is missing)';

const ROWS = [
  makeMovie(1, { Name: 'Alpha Harbour', Genres: 'Drama', 'Poster URL': 'https://image.tmdb.org/t/p/w500/alpha.jpg' }),
  makeMovie(2, { Name: 'Bravo Station', Genres: 'Comedy', 'Poster URL': 'https://image.tmdb.org/t/p/w500/bravo.jpg' }),
  makeMovie(3, { Name: 'Charlie Ridge', Genres: 'Comedy, Drama' }),
];

/** A 1×1 transparent PNG: posters are answered locally, so CI needs no network. */
const STUB_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

interface Violation { directive: string; blocked: string; page: string }
const violations = new WeakMap<Page, Violation[]>();

test.beforeEach(async ({ page }) => {
  // Locally a missing build skips (the message says how to build); in CI it builds first, so a
  // missing dist/ there is a broken pipeline.
  if (!BUILT && process.env.CI) throw new Error(NO_BUILD);
  test.skip(!BUILT, NO_BUILD);

  // The page reports each violation through a binding the driver injects (the policy doesn't apply
  // to it, and it survives reloads, unlike an array on window).
  const seen: Violation[] = [];
  violations.set(page, seen);
  await page.exposeBinding('__reportCspViolation', (_source, v: Violation) => { seen.push(v); });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      (window as unknown as { __reportCspViolation: (v: Violation) => void }).__reportCspViolation({
        directive: e.effectiveDirective || e.violatedDirective,
        blocked: e.blockedURI,
        page: e.documentURI,
      });
    });
  });
  await page.route('https://image.tmdb.org/**', (route) => route.fulfill({ contentType: 'image/png', body: STUB_PNG }));
  await mockMovies(page, ROWS);
});

test.afterEach(async ({ page }) => {
  const seen = violations.get(page) ?? [];
  expect(seen.map((v) => `${v.directive} blocked ${v.blocked} on ${v.page}`), 'Content-Security-Policy violations').toEqual([]);
});

// spec: dev-quality-gates | Reloading a deep address
test('every route loads, and deep addresses survive a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();

  await page.goto('/movies?genre=Comedy');
  await waitForTable(page);
  await expect(filterChip(page, 'Comedy')).toBeVisible();
  await expect(page.locator('.ant-table-row')).toHaveCount(2);
  await page.reload();
  await waitForTable(page);
  await expect(page).toHaveURL(/\/movies\?genre=Comedy$/);
  await expect(filterChip(page, 'Comedy')).toBeVisible();
  await expect(page.locator('.ant-table-row')).toHaveCount(2);

  await page.goto('/stats?tab=people');
  await waitForStats(page);
  await expect(page.getByRole('tab', { name: /People/, selected: true })).toBeVisible();
  await page.reload();
  await waitForStats(page);
  await expect(page).toHaveURL(/\/stats\?tab=people$/);
  await expect(page.getByRole('tab', { name: /People/, selected: true })).toBeVisible();

  // An unknown client route gets the app's own 404 page (the fallback), not a server 404 or JSON.
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

// spec: dev-quality-gates | A movie opened from its address
test('a Movies address naming a movie opens its drawer', async ({ page }) => {
  await page.goto('/movies?genre=Drama&movie=900003');
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByRole('heading', { name: 'Charlie Ridge' })).toBeVisible();
});

// spec: dev-quality-gates | Lazy parts of the built app
test('Stats tabs, the movie drawer and Add Movie load their chunks', async ({ page }) => {
  await page.goto('/stats');
  await waitForStats(page);
  for (const tab of [/People/, /Ratings/, /Runtime/, /Box Office/, /Explore/, /Overview/]) {
    await page.getByRole('tab', { name: tab }).click();
    await expect(page.getByRole('tab', { name: tab, selected: true })).toBeVisible();
    await expect(activeTabPane(page)).toBeVisible();
  }
  await expect(page.getByText('Something went wrong')).toHaveCount(0);

  await page.getByRole('link', { name: 'Movies', exact: true }).click();
  await waitForTable(page);
  await movieNameLink(page, 'Alpha Harbour').click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Alpha Harbour' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('button', { name: 'Add Movie' }).click();
  await expect(page.getByRole('dialog', { name: 'Add Movie from TMDB' })).toBeVisible();
});

// spec: dev-quality-gates | A blocked resource
test('TMDB posters pass the policy, and the dev-only chart registry is absent', async ({ page }) => {
  await page.goto('/movies');
  await waitForTable(page);
  await page.getByText('Grid', { exact: true }).click();
  await expect(movieCards(page)).toHaveCount(3);
  const poster = page.getByRole('img', { name: 'Alpha Harbour poster' });
  await expect(poster).toBeVisible();
  // Loaded from image.tmdb.org (the stub), not swapped for the data: fallback after a block.
  await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0 ? img.currentSrc : '')).toMatch(/^https:\/\/image\.tmdb\.org\//);

  await page.goto('/stats');
  await waitForStats(page);
  expect(await page.evaluate(() => (window as unknown as { __charts?: unknown }).__charts)).toBeUndefined();
});
