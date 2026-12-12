// README screenshots (screenshot-script): `npm run screenshots` captures each view into
// docs/screenshots/ from the fictional catalogue in ./fixture.ts. Not part of `npm run test:e2e`
// (its own config, playwright.screenshots.config.ts; the file name avoids *.spec.ts). Uses the e2e
// `test` so the write guard, the browser-error guard and the hermetic servers all apply.
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { test, expect, mockMovies, TMDB_IMAGES } from '../../tests/helpers';
import { nextFrames } from '../../tests/canvas';
import { posterSvg, screenshotCatalogue } from './fixture';

const OUT = path.join(process.cwd(), 'docs', 'screenshots');
const ROWS = screenshotCatalogue();

/** Waits until nothing on screen is still loading: fonts, every image, and two quiet frames. */
async function shoot(page: Page, file: string, fullPage = false) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((img) => img.complete));
  await nextFrames(page);
  await page.screenshot({ path: path.join(OUT, file), fullPage });
}

test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', colorScheme: 'dark' });

// The fictional catalogue, and a coloured SVG poster for every TMDB image (overriding the context's stub).
test.beforeEach(async ({ page }) => {
  await page.route(TMDB_IMAGES, (route) => {
    const id = /shot-(\d+)/.exec(route.request().url())?.[1] ?? '0';
    return route.fulfill({ contentType: 'image/svg+xml', body: posterSvg(id) });
  });
  await mockMovies(page, ROWS);
});

const dashboardReady = (page: Page) => page.getByRole('heading', { name: 'Dashboard', exact: true });

/** Views that need only an address: [file, address, what shows once it has loaded, whole page?]. */
const SIMPLE: [string, string, (page: Page) => Locator, boolean][] = [
  ['dashboard.png', '/', dashboardReady, true],
  ['movies-filters.png', '/movies?genre=Drama&year=2000-2025', (page) => page.getByRole('list', { name: 'Active filters' }), false],
  ['stats-overview.png', '/stats?tab=overview', (page) => page.getByRole('tabpanel'), true],
  ['stats-box-office.png', '/stats?tab=boxoffice', (page) => page.getByRole('tabpanel'), true],
  ['movie-drawer.png', `/movies?movie=${ROWS[3]['Movie ID']}`, (page) => page.getByRole('dialog').filter({ hasText: ROWS[3].Name }), false],
];

for (const [file, address, ready, fullPage] of SIMPLE) {
  test(file, async ({ page }) => {
    await page.goto(address);
    await expect(ready(page)).toBeVisible();
    await shoot(page, file, fullPage);
  });
}

test('add-movie.png', async ({ page }) => {
  await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => route.fulfill({
    json: { results: [
      { id: 9_000_901, title: 'The Lantern Meridian', year: '2019', language: 'en', posterUrl: 'https://image.tmdb.org/t/p/w92/shot-9000901.jpg', alreadyImported: false, overview: 'A lighthouse keeper decodes signals from a ship that sank a century ago.', voteAverage: 7.4 },
      { id: 9_000_902, title: 'Lantern Days', year: '2008', language: 'fr', posterUrl: 'https://image.tmdb.org/t/p/w92/shot-9000902.jpg', alreadyImported: false, overview: 'Two sisters reopen their late father\'s cinema in a fading seaside town.', voteAverage: 6.9, originalTitle: 'Les jours de la lanterne' },
      { id: 9_000_903, title: 'The Last Lantern', year: '2023', language: 'ja', posterUrl: 'https://image.tmdb.org/t/p/w92/shot-9000903.jpg', alreadyImported: false, overview: 'A night-market vendor is the only witness to a disappearance.', voteAverage: 7.9 },
    ] },
  }));
  await page.goto('/movies');
  await page.getByRole('button', { name: 'Add Movie' }).click();
  const modal = page.getByRole('dialog', { name: 'Add Movie from TMDB' });
  await modal.getByPlaceholder('Movie name').fill('Lantern');
  await modal.getByRole('button', { name: 'Search' }).click();
  await expect(modal.getByRole('list', { name: 'Search results' }).getByRole('listitem')).toHaveCount(3);
  await shoot(page, 'add-movie.png');
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  test('mobile.png', async ({ page }) => {
    await page.goto('/');
    await expect(dashboardReady(page)).toBeVisible();
    await shoot(page, 'mobile.png');
  });
});
