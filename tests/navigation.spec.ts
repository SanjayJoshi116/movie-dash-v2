import type { Page } from '@playwright/test';
import {
  test,
  expect,
  exportCsv,
  waitForTable,
  waitForStats,
  expectMoviesPage,
  makeMovie,
  mockMovies,
  movieCards,
  movieNameLink,
  activeTabPane,
  allowConsoleErrors,
} from './helpers';

test.describe('Navigation', () => {
  test('sidebar navigates to Stats page', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('.ant-layout-sider');
    await page.getByRole('link', { name: 'Stats' }).click();
    await expect(page).toHaveURL('/stats?tab=overview');
    await expect(page.getByText('📊 Statistics Dashboard')).toBeVisible();
  });

  // B262: on Stats' default address the link is the same URL, so it adds no history entry.
  test('clicking Stats on the Overview tab adds no history entry', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await waitForStats(page);
    await expect(page).toHaveURL('/stats?tab=overview');
    const entries = await page.evaluate(() => history.length);
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await expect(page).toHaveURL('/stats?tab=overview');
    expect(await page.evaluate(() => history.length)).toBe(entries);
    await page.goBack();
    await expect(page).toHaveURL('/');
  });

  test('clicking Stats on another tab moves to Overview in one history entry', async ({ page }) => {
    await page.goto('/');
    await page.goto('/stats?tab=people');
    await waitForStats(page);
    const entries = await page.evaluate(() => history.length);
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await expect(page).toHaveURL('/stats?tab=overview');
    await expect(page.getByRole('tab', { name: /Overview/, selected: true })).toBeVisible();
    expect(await page.evaluate(() => history.length)).toBe(entries + 1);
    await page.goBack();
    await expect(page).toHaveURL('/stats?tab=people');
    await expect(page.getByRole('tab', { name: /People/, selected: true })).toBeVisible();
  });

  test('sidebar navigates to Movies page', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('.ant-layout-sider');
    await page.getByRole('link', { name: 'Movies' }).click();
    await expectMoviesPage(page);
    await expect(page.getByRole('heading', { name: 'Movies', exact: true })).toBeVisible();
  });

  test('sidebar navigates back to Dashboard', async ({ page }) => {
    await page.goto('/stats');
    await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { name: 'Highlights' })).toBeVisible();
  });

  test('404 page for unknown route', async ({ page }) => {
    await page.goto('/nonexistent-route');
    await expect(page.getByRole('heading', { name: 'Page not found', exact: true })).toBeVisible();
    await expect(page).toHaveTitle('Page not found · MovieDash');
    await expect(page.getByRole('button', { name: 'Back to Dashboard' })).toBeVisible();
  });

  test('back to dashboard from 404', async ({ page }) => {
    await page.goto('/nonexistent-route');
    await page.getByRole('button', { name: 'Back to Dashboard' }).click();
    await expect(page).toHaveURL('/');
  });

  /**
   * Serves the Stats page through a wrapper that throws while `window.__crashStats` is true and
   * otherwise renders the real page (loaded from the same URL plus `?real`, which this route skips).
   */
  async function crashStatsWhileFlagged(page: Page): Promise<() => boolean> {
    // React and the route ErrorBoundary log the crash.
    allowConsoleErrors(page, /stats render crash/);
    let served = false;
    await page.addInitScript(() => { (window as unknown as { __crashStats: boolean }).__crashStats = true; });
    await page.route((url) => url.pathname === '/src/pages/Stats.tsx' && !url.search.includes('real'), (route) => {
      served = true;
      return route.fulfill({
        contentType: 'application/javascript',
        // Calls the real page as a function so the wrapper needs no React import (bare imports aren't
        // resolved in a fulfilled body); fine because the flag only flips while Stats is unmounted.
        body: "import Real from '/src/pages/Stats.tsx?real';\n"
          + "export default function Stats(props) { if (window.__crashStats) throw new Error('stats render crash'); return Real(props); }",
      });
    });
    return () => served;
  }

  test('navigating away from a crashed page renders the new page', async ({ page }) => {
    const served = await crashStatsWhileFlagged(page);
    await page.goto('/');
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await expect(page.getByText('Something went wrong')).toBeVisible();
    expect(served(), 'the crashing wrapper was served').toBe(true);
    await page.getByRole('link', { name: 'Movies', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Movies', exact: true })).toBeVisible();
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
  });

  test('re-opening the crashed section clears the error and starts from its default tab', async ({ page }) => {
    const served = await crashStatsWhileFlagged(page);
    await page.goto('/stats?tab=people');
    await expect(page.getByText('Something went wrong')).toBeVisible();
    expect(served(), 'the crashing wrapper was served').toBe(true);
    await page.evaluate(() => { (window as unknown as { __crashStats: boolean }).__crashStats = false; });
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await waitForStats(page);
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
    await expect(page.getByRole('tab', { name: /Overview/, selected: true })).toBeVisible();
    await expect(page).toHaveURL('/stats?tab=overview');
  });

  test('a trailing slash still highlights Movies in the sidebar', async ({ page }) => {
    await page.goto('/movies/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('link', { name: 'Movies', exact: true })).toHaveAttribute('aria-current', 'page');
  });

  test('a wide desktop shows the sidebar and never the bottom nav', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    await expect(page.getByRole('navigation')).toHaveCount(1);
  });

  test('sidebar collapses on trigger click', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(page.locator('.ant-layout-sider-collapsed')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('sidebar toggle works from the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 900 });
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Expand sidebar' });
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.ant-layout-sider-collapsed')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeFocused();
  });

  test('desktop sidebar is a navigation landmark', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('link', { name: 'Movies', exact: true })).toBeVisible();
  });

  test('sidebar navigation is a list of links, not an ARIA menu', async ({ page }) => {
    await page.goto('/stats');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav.getByRole('listitem')).toHaveCount(3);
    await expect(nav.getByRole('menu')).toHaveCount(0);
    await expect(nav.getByRole('menuitem')).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Stats', exact: true })).toHaveAttribute('aria-current', 'page');
    for (const name of ['Dashboard', 'Movies']) {
      await expect(nav.getByRole('link', { name, exact: true })).not.toHaveAttribute('aria-current');
    }
  });

  test('sidebar links are reached with Tab and followed with Enter', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await nav.getByRole('link', { name: 'Dashboard', exact: true }).focus();
    await page.keyboard.press('Tab');
    const movies = nav.getByRole('link', { name: 'Movies', exact: true });
    await expect(movies).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Movies', exact: true })).toBeVisible();
  });

  test('a focused sidebar link keeps focus when the sidebar collapses on resize', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const movies = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Movies', exact: true });
    await movies.focus();
    await page.setViewportSize({ width: 700, height: 900 });
    await expect(page.locator('.ant-layout-sider-collapsed')).toBeVisible();
    await expect(movies).toBeFocused();
  });

  test('collapsed sidebar links keep their names and show them in a tooltip on focus', async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 900 });
    await page.goto('/');
    await expect(page.locator('.ant-layout-sider-collapsed')).toBeVisible();
    const movies = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Movies', exact: true });
    await movies.focus();
    await expect(page.getByRole('tooltip')).toHaveText('Movies');
  });

  test('tablet-width load starts with the sidebar collapsed', async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 900 });
    await page.goto('/');
    await expect(page.locator('.ant-layout-sider')).toBeVisible();
    await expect(page.locator('.ant-layout-sider-collapsed')).toBeVisible();
  });

  test('collapsed sidebar brand link is named for the app and the Dashboard', async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 900 });
    await page.goto('/movies');
    await expect(page.locator('.ant-layout-sider-collapsed')).toBeVisible();
    await page.getByRole('link', { name: 'MovieDash – Dashboard', exact: true }).click();
    await expect(page).toHaveURL('/');
  });

  test('Back keeps the scroll position; a nav link opens the new section at the top', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 500 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Highlights' })).toBeVisible();
    const scrollable = () => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    expect(await scrollable(), 'precondition: Dashboard must be scrollable').toBeGreaterThan(300);
    await page.evaluate(() => window.scrollTo(0, 300));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await page.getByRole('link', { name: 'Movies', exact: true }).click();
    await waitForTable(page);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

    // Record every scroll position from here on: the browser may restore after an app-forced
    // scrollTo(0, 0), so the final position alone can't show whether the app jumped to the top.
    await page.evaluate(() => {
      const w = window as unknown as { __scrolls: number[] };
      w.__scrolls = [];
      addEventListener('scroll', () => w.__scrolls.push(window.scrollY));
    });
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Highlights' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    const scrolls = await page.evaluate(() => (window as unknown as { __scrolls: number[] }).__scrolls);
    const firstUp = scrolls.findIndex((y) => y > 0);
    expect(scrolls.slice(firstUp).filter((y) => y === 0), `scroll positions after Back: ${scrolls.join(', ')}`).toEqual([]);

    await page.goForward();
    await waitForTable(page);
    expect(await scrollable(), 'precondition: Movies must be scrollable').toBeGreaterThan(200);
    await page.evaluate(() => window.scrollTo(0, 200));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await waitForStats(page);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('page heading and document title update on navigation; the new heading takes focus', async ({ page }) => {
    await page.goto('/');
    const dashboard = page.getByRole('heading', { name: 'Dashboard', exact: true });
    await expect(dashboard).toBeVisible();
    await expect(page).toHaveTitle('Dashboard · MovieDash');
    await expect(dashboard).not.toBeFocused(); // the first page of a visit keeps normal focus

    await page.getByRole('link', { name: 'Movies', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Movies', exact: true })).toBeFocused();
    await expect(page).toHaveTitle('Movies · MovieDash');

    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    const stats = page.getByRole('heading', { name: 'Statistics Dashboard', exact: true });
    await expect(stats).toBeFocused();
    await expect(page).toHaveTitle('Overview · Statistics Dashboard · MovieDash');

    // A tab switch rewrites ?tab= but isn't a new page: focus stays on the tab.
    const people = page.getByRole('tab', { name: /People/ });
    await people.click();
    await expect(people).toBeFocused();
  });

  test('the first page keeps normal focus even after Stats rewrites ?tab=', async ({ page }) => {
    await page.goto('/stats');
    await expect(page).toHaveURL(/[?&]tab=overview/);
    const stats = page.getByRole('heading', { name: 'Statistics Dashboard', exact: true });
    await expect(stats).toBeVisible();
    await expect(stats).not.toBeFocused();
    // A reload is a first page too, even though history.state now holds a non-default key.
    await page.reload();
    await expect(stats).toBeVisible();
    await expect(stats).not.toBeFocused();
  });
});

test.describe('Mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('a sort on a column hidden by narrowing is cleared, also for export', async ({ page }) => {
    // Default order Mock 01..03; by Actors/Actresses ascending: 03, 01, 02.
    const rows = [
      makeMovie(1, { 'Actors/Actresses': 'Bea' }),
      makeMovie(2, { 'Actors/Actresses': 'Cid' }),
      makeMovie(3, { 'Actors/Actresses': 'Ada' }),
    ];
    const defaultOrder = rows.map((m) => m.Name);
    await mockMovies(page, rows);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/movies');
    await waitForTable(page);
    const names = page.locator('.ant-table-row .movie-name-button');
    await page.locator('.ant-table-thead th', { hasText: 'Actors/Actresses' }).click();
    await expect(names).toHaveText([rows[2].Name, rows[0].Name, rows[1].Name]);

    await page.setViewportSize({ width: 800, height: 900 });
    await expect(page.locator('.ant-table-thead th', { hasText: 'Actors/Actresses' })).toHaveCount(0);
    await expect(names).toHaveText(defaultOrder);
    const csv = await exportCsv(page);
    const exported = csv.split('\n').slice(1).map((line) => line.split(',')[1]);
    expect(exported).toEqual(defaultOrder);

    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.locator('.ant-table-thead th[aria-sort]')).toHaveCount(0);
    await expect(names).toHaveText(defaultOrder);
  });

  test('phone viewport shows BottomNav instead of the Sidebar, and its links work', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    const nav = page.getByRole('navigation');
    await expect(nav).toBeVisible();
    await expect(page.locator('.ant-layout-sider')).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Dashboard', exact: true })).toHaveAttribute('aria-current', 'page');

    await nav.getByRole('link', { name: 'Movies', exact: true }).click();
    await expectMoviesPage(page);
    await expect(nav.getByRole('link', { name: 'Movies', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Dashboard', exact: true })).not.toHaveAttribute('aria-current', 'page');
    // Below the sm breakpoint the Movies page defaults to the card grid.
    await expect(movieCards(page).first()).toBeVisible();

    await nav.getByRole('link', { name: 'Stats', exact: true }).click();
    await expect(page).toHaveURL('/stats?tab=overview');
    await expect(page.getByRole('heading', { name: 'Statistics Dashboard', exact: true })).toBeVisible();

    await nav.getByRole('link', { name: 'Dashboard', exact: true }).click();
    await expect(page).toHaveURL('/');
  });
});

// page-outline-and-titles: one h1 per page, no skipped levels, tab titles naming what is open.
test.describe('Page outline and titles', () => {
  const ROWS = [
    makeMovie(1, { Name: 'Heat', 'Release Year': '1995', 'Release Date': '1995-12-15' }),
    makeMovie(2, { Name: 'Undated', 'Release Year': '', 'Release Date': '' }),
    ...Array.from({ length: 4 }, (_, i) => makeMovie(i + 3)),
  ];
  test.beforeEach(async ({ page }) => { await mockMovies(page, ROWS); });

  // spec: accessible-ui | Jump to the top-level heading
  for (const { path, title } of [
    { path: '/', title: 'Dashboard' },
    { path: '/movies', title: 'Movies' },
    { path: '/stats', title: 'Statistics Dashboard' },
    { path: '/no-such-page', title: 'Page not found' },
  ]) {
    test(`${title} has exactly one level-1 heading, its page title`, async ({ page }) => {
      await page.goto(path);
      const h1 = page.getByRole('heading', { level: 1 });
      await expect(h1).toHaveCount(1);
      await expect(h1).toHaveText(new RegExp(`${title}$`));
    });
  }

  // spec: accessible-ui | Stats chart cards follow the page title
  test('Stats chart card titles sit at level 2, with no level skipped', async ({ page }) => {
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    const pane = activeTabPane(page);
    await expect(pane.getByRole('heading', { level: 2 }).first()).toBeVisible();
    await expect(pane.getByRole('heading', { level: 3 })).toHaveCount(0);
    await expect(pane.getByRole('heading', { level: 4 })).toHaveCount(0);
    await expect(pane.getByRole('heading', { level: 5 })).toHaveCount(0);
  });

  // spec: accessible-ui | Stats tab
  test('the Stats tab title names the shown tab', async ({ page }) => {
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    await expect(page).toHaveTitle('Ratings · Statistics Dashboard · MovieDash');
    await page.getByRole('tab', { name: /Box Office/ }).click();
    await expect(page).toHaveTitle('Box Office · Statistics Dashboard · MovieDash');
  });

  // spec: accessible-ui | Movie details open
  // spec: accessible-ui | Details closed
  test('the tab title names the open movie, with its year when known', async ({ page }) => {
    await page.goto('/movies');
    await waitForTable(page);
    await movieNameLink(page, 'Heat').click();
    await expect(page).toHaveTitle('Heat (1995) · Movies · MovieDash');
    await page.keyboard.press('Escape');
    await expect(page).toHaveTitle('Movies · MovieDash');
    await movieNameLink(page, 'Undated').click();
    await expect(page).toHaveTitle('Undated · Movies · MovieDash');
  });
});
