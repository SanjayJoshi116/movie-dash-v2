import type { Page } from '@playwright/test';
import {
  test,
  expect,
  expectNoA11yViolations,
  makeMovie,
  mockMovies,
  movieCards,
  movieNameLink,
  openFiltersDrawer,
  waitForStats,
  waitForTable,
} from './helpers';

// Automated WCAG 2.1 A/AA scans (axe) of the main views in both themes. A serious or critical
// violation fails the test unless A11Y_ALLOWLIST (tests/helpers.ts) covers it. Mocked rows keep the
// scanned content the same on every dataset.

// Every whole-page scan also runs axe's best-practice page-has-heading-one rule (page-outline-and-titles).
// spec: accessible-ui | The scan checks for the top-level heading

// Each scan also fails on an allowlist entry naming it that matched nothing (expectNoA11yViolations),
// so scans are independent and run in parallel like the rest of the suite (B237).

const ROWS = [
  // Every drawer section (the movie-drawer scan opens this row): extended columns, links, an extra column.
  makeMovie(1, {
    Genres: 'Drama, Comedy', Language: 'en', 'Movie ID': '603', Overview: 'A hacker learns the truth.', Tagline: 'Free your mind.',
    Writer: 'Lana Wachowski', 'Music Director': 'Don Davis', 'Keywords/Tags': 'simulation, hacker', Certification: 'A (IN)',
    'Original Title': 'Matrix', 'IMDb ID': 'tt0133093', 'Trailer URL': 'https://www.youtube.com/watch?v=vKQi3bBA1y8', Notes: 'Rewatch',
  }),
  makeMovie(2, { Genres: 'Action', Language: 'fr', 'Production Country': 'France' }),
  makeMovie(3, { Genres: 'Comedy', Language: 'hi', 'Production Country': 'India' }),
  makeMovie(4, { Genres: 'Thriller, Action', Language: 'ja', 'Production Country': 'Japan' }),
  makeMovie(5, { Genres: 'Drama', Language: 'en', 'Vote Average': '0', 'Vote Count': '0' }),
  makeMovie(6, { Genres: 'Horror', Language: 'es', 'Production Country': 'Spain' }),
  makeMovie(7, { Genres: 'Drama, Romance', Language: 'en', 'Vote Average': '8.4' }),
  makeMovie(8, { Genres: 'Science Fiction', Language: 'en', 'Box Office Revenue': '0' }),
  makeMovie(9, { Genres: 'Animation, Comedy', Language: 'ko', 'Production Country': 'South Korea' }),
  makeMovie(10, { Genres: 'Documentary', Language: 'de', 'Production Country': 'Germany', Runtime: '0' }),
  makeMovie(11, { Genres: 'Action, Adventure', Language: 'en', 'Vote Average': '3.2' }),
  makeMovie(12, { Genres: 'Drama', Language: 'it', 'Production Country': 'Italy', 'Release Date': '' }),
];

const STATS_TABS = [
  { key: 'overview', name: 'Overview' },
  { key: 'people', name: 'People' },
  { key: 'ratings', name: 'Ratings' },
  { key: 'runtime', name: 'Runtime' },
  { key: 'boxoffice', name: 'Box Office' },
  { key: 'explore', name: 'Explore' },
];

async function openMovies(page: Page) {
  await page.goto('/movies');
  await waitForTable(page);
}

/** Each scanned view: `open` leaves the page showing it, ready (web-first) for the scan. */
const VIEWS: { label: string; open: (page: Page) => Promise<void> }[] = [
  {
    label: 'dashboard',
    open: async (page) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
      await expect(page.getByRole('list', { name: 'Recent releases' })).toBeVisible();
    },
  },
  {
    // `dashboard-chart-access`: a mini chart card's data table open.
    label: 'dashboard-chart-data',
    open: async (page) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Show data' }).first().click();
      await expect(page.getByRole('table').first()).toBeVisible();
    },
  },
  { label: 'movies-table', open: openMovies },
  {
    label: 'movies-grid',
    open: async (page) => {
      await openMovies(page);
      await page.getByText('Grid', { exact: true }).click();
      await expect(movieCards(page)).toHaveCount(ROWS.length);
    },
  },
  {
    label: 'movie-drawer',
    open: async (page) => {
      await openMovies(page);
      await movieNameLink(page, ROWS[0].Name).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.getByRole('dialog').getByRole('button', { name: 'Delete' })).toBeVisible();
      // Scanned with its Previous/Next controls and drill-down buttons.
      await expect(page.getByRole('dialog').getByRole('button', { name: 'Next movie' })).toBeVisible();
    },
  },
  {
    label: 'filters-drawer',
    open: async (page) => {
      await openMovies(page);
      await openFiltersDrawer(page);
    },
  },
  {
    label: 'add-movie-dialog',
    open: async (page) => {
      await openMovies(page);
      // A mocked search, so the scan covers results (overview, vote, original title) and an Added + View row.
      await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => route.fulfill({ json: { results: [
        { id: 603, title: ROWS[0].Name, year: '1999', language: 'en', posterUrl: '', alreadyImported: true, overview: 'A hacker learns the truth.', voteAverage: 8.2 },
        { id: 194, title: 'Amélie', year: '2001', language: 'fr', posterUrl: '', alreadyImported: false, originalTitle: "Le Fabuleux Destin d'Amélie Poulain" },
      ] } }));
      await page.getByRole('button', { name: 'Add Movie' }).click();
      const modal = page.getByRole('dialog', { name: 'Add Movie from TMDB' });
      await expect(modal).toBeVisible();
      await modal.getByPlaceholder('Movie name').fill('Amélie');
      await modal.getByRole('button', { name: 'Search' }).click();
      await expect(modal.getByRole('status')).toContainText('2 results');
    },
  },
  ...STATS_TABS.map(({ key, name }) => ({
    label: `stats-${key}`,
    open: async (page: Page) => {
      await page.goto(`/stats?tab=${key}`);
      await waitForStats(page);
      await expect(page.getByRole('tab', { name, selected: true })).toBeVisible();
    },
  })),
  {
    // A scoped Stats page (`stats-scope-in-address`): scope chips, the count link.
    label: 'stats-scoped',
    open: async (page: Page) => {
      await page.goto('/stats?tab=overview&genre=Drama&lang=en&year=2001-2010');
      await waitForStats(page);
      await expect(page.getByRole('list', { name: 'Active filters' })).toBeVisible();
    },
  },
  {
    // A chart's figures shown as a table, with drill-down row buttons (`stats-chart-data`).
    label: 'stats-data-table',
    open: async (page: Page) => {
      await page.goto('/stats?tab=overview');
      await waitForStats(page);
      await page.getByRole('button', { name: 'Show data' }).first().click();
      await expect(page.getByRole('table').first()).toBeVisible();
    },
  },
  {
    // The Stats drawer host (`stats-explore-tab`), opened from the Top 10 list.
    label: 'stats-drawer',
    open: async (page: Page) => {
      await page.goto('/stats?tab=explore');
      await waitForStats(page);
      await page.getByRole('list', { name: /^Top 10: / }).getByRole('button').first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
    },
  },
];

for (const theme of ['dark', 'light'] as const) {
  test.describe(`Accessibility scans (${theme})`, () => {
    test.beforeEach(async ({ page }) => {
      await mockMovies(page, ROWS);
      // The app's own saved-choice key (ThemeContext); the config's colorScheme gives dark.
      if (theme === 'light') await page.addInitScript(() => localStorage.setItem('movieDash_theme', 'light'));
    });

    for (const view of VIEWS) {
      test(`${view.label} has no serious or critical violations`, async ({ page }, testInfo) => {
        await view.open(page);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expectNoA11yViolations(page, testInfo, { label: `${view.label}-${theme}` });
      });
    }
  });
}
