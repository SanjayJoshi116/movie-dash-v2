import { readFileSync } from 'node:fs';
import {
  test,
  expect,
  searchBox,
  columnCells,
  filterChip,
  exportCsv,
  waitForTable,
  waitForStats,
  openFiltersDrawer,
  closeFiltersDrawer,
  confirmDrawerDelete,
  codesByLanguageName,
  FILTERS_STORAGE_KEY,
  selectInDrawer,
  fetchMovies,
  expectTotal,
  makeMovie,
  mockDelete,
  mockMovies,
  searchMatchCount,
  paginationTotal,
  movieCards,
  movieNameLink,
  expectFirstTwoOrdered,
} from './helpers';
import { getLanguageName } from '../src/utils/languages';
import { matchesSearch } from '../src/utils/search';
import { voteColor } from '../src/utils/vote';

test.describe('Edge Cases', () => {
  test('an empty catalogue shows a count badge of 0', async ({ page }) => {
    await mockMovies(page, []);
    await page.goto('/');
    await expect(page.getByTitle('0 movies in catalogue')).toBeVisible();
  });

  test('corrupted saved filters fall back to defaults instead of crashing', async ({ page }) => {
    await page.addInitScript(([key, value]) => sessionStorage.setItem(key, value), [
      FILTERS_STORAGE_KEY,
      JSON.stringify({ genres: null, yearRange: 'x', languages: [1], search: 5 }),
    ]);
    await mockMovies(page, [makeMovie(1), makeMovie(2)]);
    await page.goto('/movies');
    await waitForTable(page);
    await expectTotal(page, 2);
    await expect(page.getByRole('list', { name: 'Active filters' })).toHaveCount(0);
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
  });

  test('export after sorting by vote writes the highest rated first', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { 'Vote Average': '6.1' }),
      makeMovie(2, { 'Vote Average': '9.2' }),
      makeMovie(3, { 'Vote Average': '7.5' }),
    ]);
    await page.goto('/movies');
    await waitForTable(page);
    const header = page.locator('.ant-table-thead th', { hasText: 'Vote Avg' });
    await header.click();
    if ((await header.getAttribute('aria-sort')) !== 'descending') await header.click();
    await expect(header).toHaveAttribute('aria-sort', 'descending');
    const lines = (await exportCsv(page)).split('\n').slice(1).filter(Boolean);
    expect(lines.map((line) => line.split(',')[1])).toEqual(['Mock Movie 02', 'Mock Movie 03', 'Mock Movie 01']);
  });

  test('a formula-like title is exported escaped', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Name: '=SUM(1+1)' })]);
    await page.goto('/movies');
    await waitForTable(page);
    const row = (await exportCsv(page)).split('\n')[1];
    expect(row.split(',')[1]).toBe("'=SUM(1+1)");
  });

  test('a filter change on grid page 3 returns to page 1', async ({ page }) => {
    await mockMovies(page, Array.from({ length: 40 }, (_, i) => makeMovie(i + 1)));
    await page.goto('/movies');
    await waitForTable(page);
    await page.getByText('Grid', { exact: true }).click();
    await page.locator('.ant-pagination-item-3').click();
    await expect(paginationTotal(page)).toHaveText('25–36 of 40 movies');
    await searchBox(page).fill('Mock Movie');
    await expect(paginationTotal(page)).toHaveText('1–12 of 40 movies');
  });

  test('search ignores accents', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Name: 'Amélie' }), makeMovie(2, { Name: 'Heat' })]);
    await page.goto('/movies');
    await waitForTable(page);
    await searchBox(page).fill('amelie');
    await expectTotal(page, 1);
    await expect(page.locator('.ant-table-row')).toContainText('Amélie');
  });

  test('search ignores surrounding whitespace', async ({ page }) => {
    await mockMovies(page, [makeMovie(1), makeMovie(2), makeMovie(3)]);
    await page.goto('/movies');
    await waitForTable(page);
    await searchBox(page).fill('Mock Movie 01 ');
    await expectTotal(page, 1);
    await searchBox(page).fill(' ');
    await expectTotal(page, 3);
    await expect(filterChip(page, 'Search:')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Filters', exact: true })).toBeVisible();
  });

  test('a saved genre filter on a catalogue without Genres loads with an empty result', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2)];
    rows.forEach((r) => delete r.Genres);
    await mockMovies(page, rows);
    await page.addInitScript(([key, value]) => sessionStorage.setItem(key, value), [FILTERS_STORAGE_KEY, JSON.stringify({ genres: ['Drama'] })]);
    await page.goto('/movies');
    await expect(filterChip(page, 'Genre: Drama')).toBeVisible();
    await expect(page.locator('.ant-table')).toBeVisible();
    await expect(page.locator('.ant-table-row')).toHaveCount(0);
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
  });

  test('runtime 0 is unknown: not in the slider span, not matched by a runtime filter', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Zero Runtime', Runtime: '0' }),
      makeMovie(2, { Runtime: '85' }),
      makeMovie(3, { Runtime: '88' }),
      makeMovie(4, { Runtime: '120' }),
    ]);
    await page.goto('/movies');
    await waitForTable(page);
    await expectTotal(page, 4); // no runtime filter: still listed
    await openFiltersDrawer(page);
    const runtimeHandle = page.locator('.ant-drawer-body .ant-slider').nth(2).getByRole('slider').first();
    await expect(runtimeHandle).toHaveAttribute('aria-valuemin', '85');
    await closeFiltersDrawer(page);

    await page.evaluate(([key, value]) => sessionStorage.setItem(key, value), [FILTERS_STORAGE_KEY, JSON.stringify({ runtimeRange: [85, 90] })]);
    await page.reload();
    await waitForTable(page);
    await expectTotal(page, 2);
    await expect(page.locator('.ant-table-row', { hasText: 'Zero Runtime' })).toHaveCount(0);
  });

  test('Export CSV explains itself to screen readers and names filtered exports', async ({ page }) => {
    await mockMovies(page, [makeMovie(1), makeMovie(2), makeMovie(3)]);
    await page.goto('/movies');
    await waitForTable(page);
    const exportButton = page.getByRole('button', { name: /Export CSV/i });
    await expect(exportButton).toHaveAccessibleDescription(/currently shown/);

    await page.evaluate(([key, value]) => sessionStorage.setItem(key, value), [FILTERS_STORAGE_KEY, JSON.stringify({ genres: ['Drama'] })]);
    await page.reload();
    await waitForTable(page);
    const downloadPromise = page.waitForEvent('download');
    await exportButton.click();
    expect((await downloadPromise).suggestedFilename()).toMatch(/^movies-filtered-\d+\.csv$/);
  });

  test('table sorts Language by the name it shows', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Language: 'en' }),
      makeMovie(2, { Language: 'de' }),
      makeMovie(3, { Language: 'el' }),
    ]);
    await page.goto('/movies');
    await waitForTable(page);
    await page.locator('.ant-table-thead th', { hasText: 'Language' }).click();
    const languageCells = await columnCells(page, 'Language');
    await expect(languageCells).toHaveText(['English', 'German', 'Greek']);
  });

  test('a row missing Genres and Release Date renders in every view', async ({ page }) => {
    const short = makeMovie(1, { Name: 'Short Row' });
    delete short.Genres;
    delete short['Release Date'];
    await mockMovies(page, [short, makeMovie(2), makeMovie(3)]);
    // A page error fails the test through the browser-error guard (consoleGuard in helpers.ts).

    await page.goto('/movies');
    await waitForTable(page);
    for (const column of ['Genres', 'Release Date']) {
      await page.locator('.ant-table-thead th', { hasText: column }).click();
      await expect(page.locator('.ant-table-row')).toHaveCount(3);
    }
    await page.locator('.ant-table-row', { hasText: 'Short Row' }).click();
    const drawer = page.locator('.ant-drawer-open');
    await expect(drawer.getByRole('heading', { name: 'Short Row' })).toBeVisible();
    await drawer.locator('.ant-drawer-close').click();
    await expect(page.locator('.ant-drawer-open')).toHaveCount(0);

    await page.getByText('Grid', { exact: true }).click();
    await expect(movieCards(page)).toHaveCount(3);

    await page.goto('/stats');
    await waitForStats(page);
    for (const tab of [/Explore/, /People/]) {
      await page.getByRole('tab', { name: tab }).click();
      await expect(page.getByRole('tab', { name: tab, selected: true })).toBeVisible();
      await expect(page.getByText('Something went wrong')).toHaveCount(0);
    }
  });

  test('grid cards describe their visible details', async ({ page }) => {
    const movie = makeMovie(1, { Name: 'Described', 'Release Year': '1994', Director: 'Jane Doe' });
    await mockMovies(page, [movie]);
    await page.goto('/movies');
    await waitForTable(page);
    await page.getByText('Grid', { exact: true }).click();
    const card = movieNameLink(page, 'Described');
    await expect(card).toHaveAccessibleDescription(/1994.*Jane Doe/);
    // The name is already the card's label, so the description doesn't repeat it.
    await expect(card).not.toHaveAccessibleDescription(/Described/);
  });

  test('CSV export starts with a UTF-8 BOM and guards header names', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { '=X': 'extra' }), makeMovie(2)]);
    await page.goto('/movies');
    await waitForTable(page);
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export CSV/i }).click();
    const bytes = readFileSync(await (await downloadPromise).path());
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const header = bytes.subarray(3).toString('utf8').split('\n')[0].split(',');
    expect(header).toContain("'=X");
    expect(header).not.toContain('=X');
  });

  test("a failed first load shows the server's reason and no catalogue count", async ({ page }) => {
    const reason = 'Catalogue file could not be loaded; see server log';
    await page.route('**/api/movies', (route) => route.fulfill({ status: 500, json: { error: reason } }));
    await page.goto('/movies');
    await expect(page.getByText(reason)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
    await expect(page.locator('[title$="movies in catalogue"]')).toHaveCount(0);
  });

  test('a failed first load still names the page and moves focus on navigation', async ({ page }) => {
    await page.route('**/api/movies', (route) => route.fulfill({ status: 500, json: { error: 'down' } }));
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await expect(page).toHaveTitle('Dashboard · MovieDash');
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Statistics Dashboard', exact: true })).toBeFocused();
    await expect(page).toHaveTitle('Statistics Dashboard · MovieDash');
    await expect(page.getByText('Failed to load movies')).toBeVisible();
  });

  test('a first-load 503 is retried automatically', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2)];
    // 503 for every request in the first 300 ms (StrictMode's dev double-fetch lands there too);
    // only an automatic retry (the first comes 0.5 s later) gets data. Without it the page shows the error.
    let firstAt: number | undefined;
    await page.route('**/api/movies', (route) => {
      firstAt ??= Date.now();
      return Date.now() - firstAt < 300
        ? route.fulfill({ status: 503, json: { error: 'Data still loading' } })
        : route.fulfill({ json: rows });
    });
    await page.goto('/movies');
    await waitForTable(page);
    await expectTotal(page, 2);
    await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0);
    await expect(page.getByText('Data still loading')).toHaveCount(0);
  });

  // Vite's proxy answers a stopped API with an empty-bodied 502 (checked 2026-12-09).
  const serverDown = { status: 502, contentType: 'text/plain', body: '' };

  test('a server that starts a moment after the page is retried until it answers', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2)];
    // Every request in the first 2 s gets the proxy's 502; the backoff (0.5 s, 1 s, 2 s…) reaches one after.
    let firstAt: number | undefined;
    await page.route('**/api/movies', (route) => {
      firstAt ??= Date.now();
      return Date.now() - firstAt < 2000 ? route.fulfill(serverDown) : route.fulfill({ json: rows });
    });
    await page.goto('/movies');
    await waitForTable(page);
    await expectTotal(page, 2);
    await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0);
  });

  test('a server that never answers is reported as unreachable after the retries', async ({ page }) => {
    await page.route('**/api/movies', (route) => route.fulfill(serverDown));
    await page.goto('/movies');
    // The retries take 7.5 s in all before the error shows.
    await expect(page.getByText("Can't reach the catalogue server")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/npm run dev.*npm start/)).toBeVisible();
    await expect(page.getByText('Request failed with status code 502')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  });

  test('a refresh that finds the server stopped says so and keeps the data', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2), makeMovie(3)];
    await mockMovies(page, rows);
    let stopped = false;
    await page.route('**/api/movies', (route) => (route.request().method() === 'GET' && stopped
      ? route.fulfill(serverDown)
      : route.fallback()));
    await mockDelete(page, () => { stopped = true; });
    await page.goto('/movies');
    await waitForTable(page);
    await page.locator('.ant-table-row', { hasText: rows[0].Name }).click();
    await confirmDrawerDelete(page);
    const retry = page.getByRole('button', { name: 'Catalogue refresh failed — retry' });
    await expect(retry).toBeVisible();
    await retry.hover();
    await expect(page.getByRole('tooltip')).toContainText("Can't reach the catalogue server");
    await expectTotal(page, rows.length);
  });

  test('returning to the tab after a minute re-checks the catalogue quietly', async ({ page }) => {
    const rows = Array.from({ length: 30 }, (_, i) => makeMovie(i + 1, { 'Vote Average': (1 + i * 0.25).toFixed(2) }));
    const setMovies = await mockMovies(page, rows);
    let gets = 0;
    let hold: Promise<void> | null = null;
    let fail = false;
    await page.route('**/api/movies', async (route) => {
      if (route.request().method() !== 'GET') return route.fallback();
      gets += 1;
      if (hold) await hold;
      return fail ? route.fulfill(serverDown) : route.fallback();
    });
    // The page is always visible under Playwright; the event is what the app listens to.
    const tabShown = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.clock.install();
    await page.goto('/movies');
    await waitForTable(page);
    const voteHeader = page.getByRole('columnheader', { name: /Vote Avg/ });
    await voteHeader.click();
    await expect(voteHeader).toHaveAttribute('aria-sort', 'ascending');
    await page.locator('.ant-pagination-item-2').click();
    const activePage = page.locator('.ant-pagination-item-active');
    await expect(activePage).toHaveText('2');
    const before = gets;

    // Back within a minute of the last load: nothing is fetched (counted below).
    await tabShown();
    // A movie added by another program while the tab was hidden; back after more than a minute.
    setMovies([...rows, makeMovie(31, { Name: 'Added Elsewhere' })]);
    let release!: () => void;
    hold = new Promise((resolve) => { release = resolve; });
    await page.clock.fastForward(61_000);
    await tabShown();
    await expect.poll(() => gets).toBe(before + 1);
    // While the check is in flight: no refreshing indicator.
    await expect(page.getByText('Refreshing catalogue…')).toHaveCount(0);
    hold = null;
    release();
    await expectTotal(page, 31);
    expect(gets).toBe(before + 1);
    await expect(voteHeader).toHaveAttribute('aria-sort', 'ascending');
    await expect(activePage).toHaveText('2');

    // A check that finds the server stopped stays silent.
    fail = true;
    await page.clock.fastForward(61_000);
    await tabShown();
    await expect.poll(() => gets).toBe(before + 2);
    await expect(page.getByRole('button', { name: 'Catalogue refresh failed — retry' })).toHaveCount(0);
    await expectTotal(page, 31);
  });

  test('a 200 response that is not a list shows the load error, not the crash screen', async ({ page }) => {
    await page.route('**/api/movies', (route) =>
      route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>proxy</title>' }));
    await page.goto('/movies');
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
    await expect(page.getByText('Unexpected response from the server')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try Again' })).toHaveCount(0);
  });

  test('Clear all drops the search at once, without waiting for the debounce', async ({ page }) => {
    const movies = await fetchMovies(page);
    const term = movies[0].Name;
    await page.clock.install();
    await page.goto('/movies');
    await waitForTable(page);
    await page.clock.pauseAt(Date.now() + 60_000);

    await searchBox(page).fill(term);
    await page.clock.runFor(400);
    await expectTotal(page, searchMatchCount(movies, term));

    // Clock stays paused: a cleared search must not wait for the 300 ms timer.
    await page.locator('button[title="Clear all filters"]').click();
    await expect(searchBox(page)).toHaveValue('');
    await expectTotal(page, movies.length);
  });

  test('multiple filters combined', async ({ page }) => {
    const movies = await fetchMovies(page);
    await page.goto('/movies');
    await waitForTable(page);

    await searchBox(page).fill('a');
    await expectTotal(page, searchMatchCount(movies, 'a'));

    // A language among the search's matches whose name stands for one code only (B146).
    const matches = movies.filter((m) => matchesSearch(m, 'a') && m.Language);
    const codesByName = codesByLanguageName(movies);
    const code = matches.map((m) => m.Language).find((c) => codesByName.get(getLanguageName(c))!.size === 1);
    test.skip(!code, 'no search match has an unambiguous language');
    const language = getLanguageName(code!);
    const expected = matches.filter((m) => m.Language === code).length;
    expect(expected).toBeGreaterThan(0);

    await openFiltersDrawer(page);
    await selectInDrawer(page, 'Language', language);
    await closeFiltersDrawer(page);

    await expectTotal(page, expected);
    await expect(filterChip(page, 'Search: a')).toBeVisible();
    await expect(filterChip(page, language)).toBeVisible();
    const cells = await (await columnCells(page, 'Language')).allInnerTexts();
    expect(cells.length).toBe(Math.min(expected, 10));
    for (const cell of cells) expect(cell).toBe(language);
  });

  test('second page of pagination loads', async ({ page }) => {
    // 25 mocked rows guarantee a second page on any dataset (the CI template has only 5).
    await mockMovies(page, Array.from({ length: 25 }, (_, i) => makeMovie(i + 1)));
    await page.goto('/movies');
    await waitForTable(page);
    await expect(page.locator('.ant-pagination')).toBeVisible();
    await expect(paginationTotal(page)).toHaveText('1–10 of 25 movies');
    await expect(page.locator('.ant-table-row').first()).toContainText('Mock Movie 01');

    await page.locator('.ant-pagination-next').click();
    await expect(paginationTotal(page)).toHaveText('11–20 of 25 movies');
    await expect(page.locator('.ant-table-row')).toHaveCount(10);
    await expect(page.locator('.ant-table-row').first()).toContainText('Mock Movie 11');
  });

  test('sort then filter maintains sort direction', async ({ page }) => {
    const movies = await fetchMovies(page);
    await page.goto('/movies');
    await waitForTable(page);

    // Sort by Name
    const nameHeader = page.locator('th.ant-table-cell').filter({ hasText: /^Name$/ });
    await nameHeader.click();
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');

    // Apply filter (wait for the debounced search to land)
    await searchBox(page).fill('a');
    const expected = searchMatchCount(movies, 'a');
    await expectTotal(page, expected);

    // Sort indicator and order persist
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    if (expected > 1) await expectFirstTwoOrdered(page, page.locator('.ant-table-row .movie-name-button'), 1);
  });

  test('drawer shows Vote Average rating colour', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Name: 'Well Rated', 'Vote Average': '8.5' })]);
    await page.goto('/movies');
    await waitForTable(page);
    await page.locator('.ant-table-row').first().click();
    const drawer = page.getByRole('dialog');
    const tag = drawer.locator('.ant-tag').filter({ hasText: '8.5' });
    await expect(tag).toBeVisible();
    await expect(tag).toHaveClass(new RegExp(`\\bant-tag-${voteColor(8.5)}\\b`)); // green for ≥ 7
  });
});
