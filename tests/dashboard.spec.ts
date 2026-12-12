import type { Page } from '@playwright/test';
import {
  test,
  expect,
  activeTabPane,
  filterChip,
  waitForTable,
  waitForStats,
  dashboardChartCanvas,
  expectMoviesPage,
  expectTotal,
  makeMovie,
  mockMovies,
  escapeRegExp,
  allowConsoleErrors,
} from './helpers';
import { recordCanvasText, canvasTexts, canvasTextX, isPointerAt, findPointer, pointerRuns, firstPaintedX } from './canvas';
import { formatRevenue } from '../src/utils/statsHelpers';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('.ant-layout-sider');
  });

  test('layout renders — header, sidebar, stat cards, highlights', async ({ page }) => {
    await expect(page.locator('.ant-layout-sider')).toBeVisible();
    await expect(page.locator('.ant-layout-header')).toBeVisible();
    await expect(page.getByText('Total Movies')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Highlights' })).toBeVisible();
  });

  test('highlight cards show top rated, most voted, newest', async ({ page }) => {
    await expect(page.getByText('Top Rated')).toBeVisible();
    await expect(page.getByText('Most Voted')).toBeVisible();
    await expect(page.getByText('Newest Release')).toBeVisible();
  });

  test('CTA buttons navigate to Movies and Stats', async ({ page }) => {
    await page.getByRole('button', { name: 'Go to Movies' }).click();
    await expectMoviesPage(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Go to Stats' }).click();
    await expect(page).toHaveURL('/stats');
  });

  test('highlight card click opens movie drawer', async ({ page }) => {
    await page.getByText('Top Rated').click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('Movie ID')).toBeVisible();
  });

  test('Total Box Office stat card navigates to Stats Box Office tab', async ({ page }) => {
    await page.getByText('Total Box Office').click();
    // The hand-off tab is written to ?tab= on arrival, so the URL is shareable/reloadable at once.
    await expect(page).toHaveURL('/stats?tab=boxoffice');
    await waitForStats(page);
    await expect(page.getByRole('tab', { name: /Box Office/, selected: true })).toBeVisible();
    await page.reload();
    await waitForStats(page);
    await expect(page.getByRole('tab', { name: /Box Office/, selected: true })).toBeVisible();
  });

  // Every stat card opens the Stats tab that explains its figure, by click and by keyboard.
  for (const [label, tab, tabName, key] of [
    ['Total Movies', 'overview', /Overview/, null],
    ['Average Rating', 'ratings', /Ratings/, 'Enter'],
    ['Average Runtime', 'runtime', /Runtime/, ' '],
  ] as const) {
    test(`${label} stat card opens the Stats ${tab} tab${key ? ' from the keyboard' : ''}`, async ({ page }) => {
      const card = page.getByRole('button', { name: new RegExp(`^${label}\\s.*, view details$`) });
      if (key) {
        await card.focus();
        await page.keyboard.press(key);
      } else {
        await card.click();
      }
      await expect(page).toHaveURL(`/stats?tab=${tab}`);
      await waitForStats(page);
      await expect(page.getByRole('tab', { name: tabName, selected: true })).toBeVisible();
    });
  }

  test('future-dated films never lead Newest or Recent, but count in Total Movies', async ({ page }) => {
    const rows = [
      makeMovie(1, { Name: 'Released Film', 'Release Date': '2020-03-01', 'Release Year': '2020' }),
      makeMovie(2, { Name: 'Older Film', 'Release Date': '2010-03-01', 'Release Year': '2010' }),
      // Far in the future so the test never depends on the clock.
      makeMovie(3, { Name: 'Announced Film', 'Release Date': '2099-01-01', 'Release Year': '2099' }),
    ];
    await mockMovies(page, rows);
    await page.goto('/');
    await expect(page.getByRole('button', { name: /^Total Movies\s*3\s*, view details$/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Newest Release\s*Released Film/ })).toBeVisible();
    const recent = page.getByRole('list', { name: 'Recent releases' });
    await expect(recent.getByRole('listitem')).toHaveCount(2);
    await expect(recent).not.toContainText('Announced Film');
  });

  test('Most Voted shows the film with the most votes and its count', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Trendy Import', 'Popularity Score': '1009.5', 'Vote Count': '2000' }),
      makeMovie(2, { Name: 'Classic Film', 'Popularity Score': '30.1', 'Vote Count': '36110' }),
    ]);
    await page.goto('/');
    await expect(page.getByRole('button', { name: /^Most Voted\s*Classic Film\s*36,110 votes$/ })).toBeVisible();
  });

  test('Last Added shows the catalogue\'s last row with its added date, and opens it', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'First In', 'Date Added': '2025-01-02 09:00' }),
      // Released long ago, added last: Recent Releases would never show it.
      makeMovie(2, { Name: 'Old Classic', 'Release Date': '1994-09-23', 'Release Year': '1994', 'Date Added': '2026-12-10 14:05' }),
    ]);
    await page.goto('/');
    const card = page.getByRole('button', { name: /^Last Added\s*Old Classic\s*10-12-2026$/ });
    await expect(card).toBeVisible();
    await card.click();
    await expect(page.getByRole('dialog')).toContainText('Old Classic');
  });

  test('Last Added without an added date says "Latest in catalogue"', async ({ page }) => {
    await mockMovies(page, [makeMovie(1), makeMovie(2, { Name: 'Hand Added' })]);
    await page.goto('/');
    await expect(page.getByRole('button', { name: /^Last Added\s*Hand Added\s*Latest in catalogue$/ })).toBeVisible();
  });

  test('Pick something to watch opens the only qualifying film', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Rated Low', 'Vote Average': '6.0' }),
      makeMovie(2, { Name: 'Only Pick', 'Vote Average': '8.2' }),
      makeMovie(3, { Name: 'Not Out Yet', 'Vote Average': '9.0', 'Release Date': '2099-01-01', 'Release Year': '2099' }),
    ]);
    await page.goto('/');
    await page.getByRole('button', { name: 'Pick something to watch' }).click();
    await expect(page.getByRole('dialog')).toContainText('Only Pick');
  });

  test('pressing Pick something to watch again opens a different film', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Pick One', 'Vote Average': '8.0' }),
      makeMovie(2, { Name: 'Pick Two', 'Vote Average': '7.5' }),
    ]);
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Pick something to watch' });
    const drawer = page.getByRole('dialog');
    await button.click();
    await expect(drawer).toContainText(/Pick (One|Two)/);
    const first = (await drawer.textContent())?.includes('Pick One') ? 'Pick One' : 'Pick Two';
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await button.click();
    await expect(drawer).toContainText(first === 'Pick One' ? 'Pick Two' : 'Pick One');
  });

  test('no Pick button when no released film is rated 7 or more', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { 'Vote Average': '6.5' }),
      makeMovie(2, { Name: 'Future Gem', 'Vote Average': '9.0', 'Release Date': '2099-01-01', 'Release Year': '2099' }),
    ]);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Highlights' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pick something to watch' })).toHaveCount(0);
  });

  test('a click well above a release-trend point still drills down to that year', async ({ page }) => {
    // 2015–2024, five movies a year except one in 2020, so the 2020 point sits near the bottom.
    const rows = Array.from({ length: 10 }, (_, y) => Array.from({ length: y === 5 ? 1 : 5 }, (_, k) =>
      makeMovie(y * 10 + k + 1, { 'Release Year': String(2015 + y), 'Release Date': `${2015 + y}-01-15` }))).flat();
    await recordCanvasText(page);
    await mockMovies(page, rows);
    await page.goto('/');
    const canvas = page.getByText('Movies Released — 2015–2024', { exact: true }).locator('xpath=..').locator('canvas');
    await expect(canvas).toBeVisible();
    await canvas.scrollIntoViewIfNeeded();
    // Aim at the 2020 tick label's drawn position, not an estimate of the plot area: the old pixel
    // estimate hit a neighbouring year under a loaded parallel run. Wait until two reads agree, so a
    // late resize of the responsive chart has been redrawn.
    let last = null as number | null; // assigned in the poll callback, so not narrowed to null
    await expect.poll(async () => {
      const x = await canvasTextX(canvas, '2020');
      const settled = x !== null && x === last;
      last = x;
      return settled;
    }).toBe(true);
    const box = await canvas.boundingBox();
    if (!box || last === null) throw new Error('trend canvas not visible');
    const x = box.x + last;
    // 30% down the canvas: far above the 2020 point (value 1 of 5), so only index-mode hit-testing reaches it.
    await page.mouse.move(x, box.y + box.height * 0.3);
    await expect.poll(() => canvas.evaluate((el) => (el as HTMLElement).style.cursor)).toBe('pointer');
    await page.mouse.click(x, box.y + box.height * 0.3);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Year: 2020–2020')).toBeVisible();
    await expectTotal(page, 1);
  });

  test('the single-series rating distribution draws no legend', async ({ page }) => {
    await recordCanvasText(page);
    await page.goto('/');
    const canvas = dashboardChartCanvas(page, 'Rating Distribution');
    await expect(canvas).toBeVisible();
    // Bars (and so axis labels) are drawn; the dataset label "Movies" would only appear in a legend.
    await expect.poll(() => canvasTexts(canvas)).toContain('0–2');
    expect(await canvasTexts(canvas)).not.toContain('Movies');
  });

  test('empty catalogue shows the Empty view with a Go to Movies CTA', async ({ page }) => {
    await mockMovies(page, []);
    await page.reload();
    await expect(page.getByText('No movies yet — add one to see stats and trends here.')).toBeVisible();
    await expect(page.getByText('Total Movies')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Highlights' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Go to Movies' }).click();
    await expectMoviesPage(page);
  });

  test('Top Rated needs enough votes and matches Stats › Explore Highest Rated #1', async ({ page }) => {
    // 10 movies with ≥ 50 votes (so the cutoff applies) plus a 10.0 from a single vote.
    const rows = [
      ...Array.from({ length: 9 }, (_, i) => makeMovie(i + 1)),
      makeMovie(10, { Name: 'Best Voted', 'Vote Average': '9.1', 'Vote Count': '5000' }),
      makeMovie(11, { Name: 'Lucky Single', 'Vote Average': '10.0', 'Vote Count': '1' }),
    ];
    await mockMovies(page, rows);
    await page.goto('/');
    await expect(page.getByRole('button', { name: /^Top Rated\s*Best Voted\b/ })).toBeVisible();

    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    const pane = activeTabPane(page);
    await expect(pane.getByText('min. 50 votes')).toBeVisible();
    await expect(pane.getByText('Lucky Single')).toHaveCount(0);
    const text = (await pane.textContent()) ?? '';
    const best = text.indexOf('Best Voted');
    expect(best).toBeGreaterThan(-1);
    for (const r of rows.slice(0, 9)) {
      const at = text.indexOf(r.Name);
      if (at !== -1) expect(at, r.Name).toBeGreaterThan(best);
    }
  });

  /** Makes the next download of the MovieDrawer chunk fail; later ones go through. Returns whether it fired. */
  async function failDrawerChunkOnce(page: Page): Promise<() => boolean> {
    // React logs the failed download its boundary caught (Chromium/WebKit wording).
    allowConsoleErrors(page, /ChunkLoadError|dynamically imported module|Importing a module script failed/);
    let aborted = false;
    // The drawer's own module only (`/MovieDrawer.tsx` in dev, `MovieDrawer-<hash>.js` built), not
    // `useLazyMovieDrawer.tsx`, which loads it.
    await page.route(/\/MovieDrawer[.-]/, (route) => {
      if (aborted) return route.fallback();
      aborted = true;
      return route.abort('internetdisconnected');
    });
    return () => aborted;
  }

  test('a failed details chunk keeps the Dashboard up and the next click retries', async ({ page }) => {
    const aborted = await failDrawerChunkOnce(page);
    await page.goto('/');
    const topRated = page.getByRole('button', { name: /^Top Rated\b/ });
    await topRated.click();
    const alert = page.getByRole('alert').filter({ hasText: "Couldn't open movie details. Check your connection and try again." });
    await expect(alert).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(aborted()).toBe(true);

    await topRated.click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('Movie ID')).toBeVisible();
    await expect(alert).toHaveCount(0);
  });

  test('the details failure alert offers a page reload', async ({ page }) => {
    await failDrawerChunkOnce(page);
    await page.goto('/');
    await page.getByRole('button', { name: /^Top Rated\b/ }).click();
    const reload = page.getByRole('button', { name: 'Reload page' });
    await expect(reload).toBeVisible();
    await Promise.all([page.waitForEvent('load'), reload.click()]);
    await expect(reload).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  });

  // spec: dev-quality-gates | An error the test provokes
  test('a drawer that crashes after loading shows the error view, not the load-failure alert', async ({ page }) => {
    // The chunk downloads fine; the component it exports throws on render (React and ErrorBoundary log it).
    allowConsoleErrors(page, /drawer render crash/);
    await page.route(/\/MovieDrawer[.-]/, (route) => route.fulfill({
      contentType: 'application/javascript',
      body: "export default function MovieDrawer() { throw new Error('drawer render crash'); }",
    }));
    await page.goto('/');
    await page.getByRole('button', { name: /^Top Rated\b/ }).click();
    await expect(page.getByText('Something went wrong')).toBeVisible();
    await expect(page.getByText("Couldn't open movie details")).toHaveCount(0);
  });

  test('a route page whose chunk failed to download loads on Try Again', async ({ page }) => {
    let fail = true;
    allowConsoleErrors(page, /ChunkLoadError|dynamically imported module|Importing a module script failed/);
    await page.route(/\/src\/pages\/Stats\.tsx/, (route) => (fail ? route.abort() : route.fallback()));
    await page.goto('/');
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await expect(page.getByText("Couldn't load this page.", { exact: false })).toBeVisible();
    // On a local server a rebuild is the likelier cause, so the message says so and reload comes first.
    await expect(page.getByText('The app may have been updated', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reload page' })).toHaveClass(/ant-btn-primary/);
    await expect(page.getByRole('button', { name: 'Try Again' })).not.toHaveClass(/ant-btn-primary/);
    // The failed page never rendered its title, so the tab doesn't keep the Dashboard's.
    await expect(page).toHaveTitle('Something went wrong · MovieDash');
    fail = false;
    // A download retry doesn't wait on the catalogue: hold every reload and Stats still appears.
    await page.route('**/api/movies', () => new Promise<void>(() => {}));
    await page.getByRole('button', { name: 'Try Again' }).click();
    await expect(page.getByRole('heading', { name: 'Statistics Dashboard', exact: true })).toBeVisible();
  });

  test('Try Again keeps the error view up until the catalogue reload finishes', async ({ page }) => {
    allowConsoleErrors(page, /drawer render crash/);
    await page.route(/\/MovieDrawer[.-]/, (route) => route.fulfill({
      contentType: 'application/javascript',
      body: "export default function MovieDrawer() { throw new Error('drawer render crash'); }",
    }));
    // Only reloads after the crash are held (dev StrictMode already fetches twice on load).
    let holding = false;
    let held = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    await page.route('**/api/movies', async (route) => {
      if (holding) { held += 1; await gate; }
      await route.fallback();
    });
    await page.goto('/');
    await page.getByRole('button', { name: /^Top Rated\b/ }).click();
    const tryAgain = page.getByRole('button', { name: 'Try Again' });
    holding = true;
    await tryAgain.click();
    await expect.poll(() => held).toBe(1);
    // Reload still in flight: the error view stays, its button busy.
    await expect(page.getByText('Something went wrong')).toBeVisible();
    await expect(tryAgain).toHaveClass(/ant-btn-loading/);
    release();
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  });

  test('sections render in order: Overview, Highlights, Trends & Breakdown, Explore More', async ({ page }) => {
    await mockMovies(page, Array.from({ length: 6 }, (_, i) => makeMovie(i + 1)));
    await page.goto('/');
    const headings = page.getByRole('heading', { level: 4 });
    await expect(headings.first()).toBeVisible();
    expect(await headings.allInnerTexts()).toEqual(['Overview', 'Highlights', 'Trends & Breakdown', 'Explore More']);
  });

  test('Total Movies is styled as the primary metric', async ({ page }) => {
    await mockMovies(page, Array.from({ length: 6 }, (_, i) => makeMovie(i + 1)));
    await page.goto('/');
    const valueSize = (label: string) => page.locator('.ant-statistic').filter({ hasText: label })
      .locator('.ant-statistic-content').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const total = await valueSize('Total Movies');
    for (const label of ['Average Rating', 'Average Runtime', 'Total Box Office']) {
      expect(total, label).toBeGreaterThan(await valueSize(label));
    }
  });

  test('a genre slice drills down to that genre', async ({ page }) => {
    // Drama covers the first 3/5 of the ring (clockwise from the top), Comedy the rest, so the ring's
    // upper-left quarter is Comedy.
    await mockMovies(page, [
      ...[1, 2, 3].map((i) => makeMovie(i, { Genres: 'Drama' })),
      ...[4, 5].map((i) => makeMovie(i, { Genres: 'Comedy' })),
    ]);
    await page.goto('/');
    const canvas = dashboardChartCanvas(page, 'Genre Breakdown (Top 7)');
    await expect(canvas).toBeVisible();
    const pt = await findPointer(page, canvas, 'x', 0.35);
    await page.mouse.click(pt.x, pt.y);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Comedy')).toBeVisible();
    await expectTotal(page, 2);
  });

  test('the Other genre slice is not a drill-down target', async ({ page }) => {
    // 7 named genres with 2 movies each, then 20 single-movie genres folded into "Other" (20 of 34):
    // Other is the last slice, covering the ring's whole upper-left quarter.
    const rows = [
      ...Array.from({ length: 14 }, (_, i) => makeMovie(i + 1, { Genres: `Named ${Math.floor(i / 2)}` })),
      ...Array.from({ length: 20 }, (_, i) => makeMovie(100 + i, { Genres: `Rare ${i}` })),
    ];
    await mockMovies(page, rows);
    await page.goto('/');
    const canvas = dashboardChartCanvas(page, 'Genre Breakdown (Top 7)');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('genre canvas not visible');
    const middle = box.x + box.width / 2;
    const runs = await pointerRuns(page, canvas, 'x', 0.35, { step: 8 });
    expect(runs.length, 'the named slices on the right are clickable').toBeGreaterThan(0);
    for (const pt of runs) expect(pt.x, 'no pointer over the Other slice').toBeGreaterThan(middle);
    // Click where the ring is actually drawn on the left (the Other slice), not on empty canvas.
    const now = await canvas.boundingBox(); // the sweep scrolled the chart into view
    const y = now!.y + now!.height * 0.35;
    const x = await firstPaintedX(canvas, y, box.x, middle);
    expect(x, 'the Other slice is drawn on the left of the sweep line').not.toBeNull();
    expect(await isPointerAt(page, canvas, x! + 6, y)).toBe(false);
    await page.mouse.click(x! + 6, y);
    await expect(page).toHaveURL('/');
  });

  test('Recent Releases says so when no movie has a release date', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { 'Release Date': '' }), makeMovie(2, { 'Release Date': '' })]);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await expect(page.getByText('No released movies yet')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Recent releases' })).toHaveCount(0);
  });

  test('unknown revenue and ratings are not shown as real values', async ({ page }) => {
    const rows = [
      makeMovie(1, { 'Box Office Revenue': '-1000000' }),
      makeMovie(2, { 'Box Office Revenue': '250000000' }),
      // Dated in the past: a future date would no longer be the newest release.
      makeMovie(3, { Name: 'Newest Unrated', 'Vote Average': '0', 'Release Date': '2025-06-01', 'Release Year': '2025' }),
    ];
    await mockMovies(page, rows);
    await page.goto('/');
    const positive = rows.reduce((sum, m) => sum + Math.max(0, Number(m['Box Office Revenue'])), 0);
    // Named by their content (B229): the visible text in order, then the StatCard's hidden ", view details".
    await expect(page.getByRole('button', { name: new RegExp(`^Total Box Office\\s*${escapeRegExp(formatRevenue(positive))}\\s*, view details$`) })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Newest Unrated\s*01-06-2025\s*Not rated$/ })).toContainText('Not rated');

    const unrated = rows.map((m) => ({ ...m, 'Vote Average': '0' }));
    await mockMovies(page, unrated);
    await page.reload();
    const avg = page.locator('.ant-card').filter({ hasText: 'Average Rating' });
    await expect(avg).toContainText('—');
    await expect(avg).not.toContainText('/ 10');
  });

  test('cards, Recent Releases and headings expose their content to assistive tech', async ({ page }) => {
    const rows = Array.from({ length: 6 }, (_, i) => makeMovie(i + 1));
    await mockMovies(page, rows);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 4, name: 'Highlights' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 4, name: 'Overview' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Total Box Office\s*\$.+, view details$/ })).toBeVisible();

    const list = page.getByText('Recent Releases', { exact: true }).locator('xpath=..').getByRole('list');
    const items = list.getByRole('listitem');
    await expect(items).toHaveCount(5);
    for (const item of await items.all()) await expect(item.getByRole('button')).toHaveCount(1);

    const newest = rows[rows.length - 1];
    const button = list.getByRole('button', { name: new RegExp(`^${escapeRegExp(newest.Name)}\\s*15-01-${newest['Release Year']}\\s*⭐`) });
    await button.focus();
    await page.keyboard.press('Enter');
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText(newest.Name).first()).toBeVisible();
  });
});

test.describe('Dashboard chart data', () => {
  // Years 2001 (2), 2003, 2004, 2006: the trend has zero years. Genres Drama 3, Comedy 1, Action 1.
  // Rating buckets (RATING_BUCKETS): 0–2 none, 2–4 three, 4–6 one, 6–8 one, 8–10 none.
  const ROWS = [
    makeMovie(1, { Genres: 'Drama', 'Vote Average': '2.5', 'Release Year': '2001', 'Release Date': '2001-01-15' }),
    makeMovie(2, { Genres: 'Comedy', 'Vote Average': '3.0', 'Release Year': '2001', 'Release Date': '2001-03-15' }),
    makeMovie(3, { Genres: 'Drama', 'Vote Average': '3.5', 'Release Year': '2003', 'Release Date': '2003-01-15' }),
    makeMovie(4, { Genres: 'Action', 'Vote Average': '4.0', 'Release Year': '2004', 'Release Date': '2004-01-15' }),
    makeMovie(5, { Genres: 'Drama', 'Vote Average': '7.0', 'Release Year': '2006', 'Release Date': '2006-01-15' }),
  ];
  const YEARS = 'Movies Released — 1997–2006';
  const GENRES = 'Genre Breakdown (Top 7)';
  const RATINGS = 'Rating Distribution';
  // The innermost div holding the chart (named by its card title) and its own "Show data" toggle.
  const card = (page: Page, title: string) =>
    page.locator('div').filter({ has: page.getByRole('img', { name: title, exact: true }) })
      .filter({ has: page.getByRole('button', { name: /^(Show|Hide) data$/ }) }).last();

  test.beforeEach(async ({ page }) => {
    await mockMovies(page, ROWS);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  });

  test('every chart card shows its figures as a captioned table', async ({ page }) => {
    for (const [title, rows] of [[YEARS, 10], [GENRES, 3], [RATINGS, 5]] as const) {
      const toggle = card(page, title).getByRole('button', { name: 'Show data' });
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await toggle.click();
      await expect(card(page, title).getByRole('button', { name: 'Hide data' })).toHaveAttribute('aria-expanded', 'true');
      const table = page.getByRole('table', { name: title });
      await expect(table).toBeVisible();
      await expect(table.getByRole('row')).toHaveCount(rows + 1);
    }
    const ratings = page.getByRole('table', { name: RATINGS });
    await expect(ratings.getByRole('row').filter({ has: page.getByRole('rowheader', { name: '2–4', exact: true }) })).toContainText('3');
  });

  test('a genre row drills down from the keyboard with the genre\'s total', async ({ page }) => {
    await card(page, GENRES).getByRole('button', { name: 'Show data' }).click();
    await page.getByRole('table', { name: GENRES }).getByRole('button', { name: 'Drama', exact: true }).press('Enter');
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Drama')).toBeVisible();
    await waitForTable(page);
    await expectTotal(page, 3);
  });

  test('a zero year and an empty rating bucket are plain rows, not buttons', async ({ page }) => {
    await card(page, YEARS).getByRole('button', { name: 'Show data' }).click();
    const years = page.getByRole('table', { name: YEARS });
    await expect(years.getByRole('button', { name: '2001', exact: true })).toBeVisible();
    await expect(years.getByRole('rowheader', { name: '2002', exact: true })).toBeVisible();
    await expect(years.getByRole('button', { name: '2002', exact: true })).toHaveCount(0);

    await card(page, RATINGS).getByRole('button', { name: 'Show data' }).click();
    const ratings = page.getByRole('table', { name: RATINGS });
    await expect(ratings.getByRole('button', { name: '2–4', exact: true })).toBeVisible();
    await expect(ratings.getByRole('button', { name: '0–2', exact: true })).toHaveCount(0);
  });

  test('each chart card says what a click does', async ({ page }) => {
    await expect(card(page, RATINGS)).toContainText('Click a bar to see those movies');
    await expect(card(page, GENRES)).toContainText('Click a segment to see those movies');
    await expect(card(page, YEARS)).toContainText('Click a point to see those movies');
  });
});
