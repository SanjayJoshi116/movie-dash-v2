import type { Page } from '@playwright/test';
import {
  filtersButton,
  test,
  expect,
  searchBox,
  filterChip,
  waitForTable,
  waitForStats,
  openFiltersDrawer,
  closeFiltersDrawer,
  openDropdown,
  chartCanvas,
  dashboardChartCanvas,
  FILTERS_STORAGE_KEY,
  selectInDrawer,
  fetchMovies,
  expectMoviesPage,
  expectTotal,
  makeMovie,
  blockStorage,
  mockMovies,
  escapeRegExp,
  yearRows,
  tabTo,
  activeTabPane,
} from './helpers';
import { findPointer, clickVerticalBar, tallestBucket } from './canvas';
import { formatRevenue, splitNames } from '../src/utils/statsHelpers';
import { RATING_BUCKETS } from '../src/utils/chartBuckets';
import { logScale } from '../src/utils/filterSpans';

test.describe('Movies Advanced Filters', () => {
  test('the language picker finds a language by its name (B177)', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Language: 'ta' }), makeMovie(2, { Language: 'en' }), makeMovie(3, { Language: 'en' })]);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    await page.getByRole('combobox', { name: 'Language' }).fill('Tamil');
    await openDropdown(page).getByTitle('Tamil', { exact: true }).click();
    await page.keyboard.press('Escape');
    await closeFiltersDrawer(page);
    await expectTotal(page, 1);
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/movies');
    await waitForTable(page);
  });

  /**
   * 12 rows with known values: directors A×5, B×4, C×3; runtimes 80–130 by 5 with row 12 unknown
   * (0); revenue (i−1)·$1M, so row 1 is unknown (0). Unknowns drop out while that filter is active.
   */
  const rangeRows = () => Array.from({ length: 12 }, (_, k) => {
    const i = k + 1;
    return makeMovie(i, {
      Director: i <= 5 ? 'Director A' : i <= 9 ? 'Director B' : 'Director C',
      Runtime: i === 12 ? '0' : String(75 + 5 * i),
      'Box Office Revenue': String((i - 1) * 1_000_000),
    });
  });

  test('director filter narrows to that director\'s movies and shows a chip', async ({ page }) => {
    await mockMovies(page, rangeRows());
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    await selectInDrawer(page, 'Director', 'Director B');
    await closeFiltersDrawer(page);

    await expect(filterChip(page, 'Director: Director B')).toBeVisible();
    await expectTotal(page, 4);
  });

  test('actor filter lists exactly the films with that actor', async ({ page }) => {
    const rows = [
      makeMovie(1, { 'Actors/Actresses': 'Tom Hanks, Meg Ryan' }),
      makeMovie(2, { 'Actors/Actresses': 'Tom Hanks' }),
      makeMovie(3, { 'Actors/Actresses': 'Meg Ryan' }),
      makeMovie(4),
    ];
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    await selectInDrawer(page, 'Actor', 'Tom Hanks');
    await closeFiltersDrawer(page);

    await expect(filterChip(page, 'Actor: Tom Hanks')).toBeVisible();
    await expectTotal(page, rows.filter((m) => splitNames(m['Actors/Actresses']).includes('Tom Hanks')).length);
  });

  test('genres match any selected value by default, every one in "all" mode', async ({ page }) => {
    // Two drawer visits, two picks and two mode switches: up to 30 s under a loaded parallel run.
    test.slow();
    await mockMovies(page, [
      makeMovie(1, { Genres: 'Action, Comedy' }),
      makeMovie(2, { Genres: 'Action' }),
      makeMovie(3, { Genres: 'Comedy' }),
      makeMovie(4, { Genres: 'Drama' }),
    ]);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    // No selection, no mode: the toggle can't be switched yet.
    await expect(page.getByLabel('Genre match').getByRole('radio', { name: 'All' })).toBeDisabled();
    await selectInDrawer(page, 'Genre', 'Action');
    await expect(page.getByLabel('Genre match').getByRole('radio', { name: 'All' })).toBeEnabled();
    await selectInDrawer(page, 'Genre', 'Comedy');
    await expect(page).toHaveURL(/[?&]genre=Action&genre=Comedy(&|$)/);
    await page.getByLabel('Genre match').getByText('All', { exact: true }).click();
    await closeFiltersDrawer(page);

    await expect(filterChip(page, 'Genre (all of): Action')).toBeVisible();
    await expect(filterChip(page, 'Genre (all of): Comedy')).toBeVisible();
    await expect(page).toHaveURL(/[?&]all=genre(&|$)/);
    await expectTotal(page, 1);

    // Back to "any": the films with either genre.
    await openFiltersDrawer(page);
    await page.getByLabel('Genre match').getByText('Any', { exact: true }).click();
    await closeFiltersDrawer(page);
    await expect(filterChip(page, 'Genre: Action')).toBeVisible();
    await expectTotal(page, 3);
  });

  test('options show their counts; a dead one is disabled, a selected dead one stays removable', async ({ page }) => {
    // Three drawer round trips plus two dropdowns: 15–23 s alone, so a loaded parallel run overran
    // the 30 s default (4 of 4 repeats).
    test.slow();
    await mockMovies(page, [
      makeMovie(1, { Genres: 'Action' }),
      makeMovie(2, { Genres: 'Action, Western' }),
      makeMovie(3, { Genres: 'Drama' }),
    ]);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    const option = (title: string) => openDropdown(page).locator(`.ant-select-item-option[title="${title}"]`);

    // Western picked, then a search for a film without it (a dead option can't be picked, so the
    // search makes it dead): Western has no film but stays selected and removable.
    await selectInDrawer(page, 'Genre', 'Western');
    await closeFiltersDrawer(page);
    await searchBox(page).fill('Mock Movie 03');
    // No rows → antd hides the pagination, so read the result count line.
    await expect(page.getByRole('status').filter({ hasText: /movies?$/ })).toHaveText('0 of 3 movies');
    await openFiltersDrawer(page);
    await page.getByRole('combobox', { name: 'Genre' }).click();
    await expect(option('Western')).toContainText('(0)');
    await expect(option('Western')).not.toHaveClass(/ant-select-item-option-disabled/);
    await page.keyboard.press('Escape');
    await expect(openDropdown(page)).toHaveCount(0);
    await closeFiltersDrawer(page);
    await expect(filterChip(page, 'Genre: Western')).toBeVisible();

    // Western removed: with the search (Movie 03, a Drama) it is now a dead option, Drama shows its film.
    await page.getByRole('button', { name: 'Remove Genre: Western' }).click();
    await expectTotal(page, 1);
    await openFiltersDrawer(page);
    await page.getByRole('combobox', { name: 'Genre' }).click();
    await expect(option('Drama')).toContainText('(1)');
    await expect(option('Western')).toContainText('(0)');
    await expect(option('Western')).toHaveClass(/ant-select-item-option-disabled/);
    await page.keyboard.press('Escape');
  });

  test('missing-data filter lists the films missing a poster or a rating', async ({ page }) => {
    // Two drawer visits with a pick each: up to 28 s under a loaded parallel run.
    test.slow();
    const poster = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    await mockMovies(page, [
      makeMovie(1, { 'Poster URL': poster, 'Vote Average': '7.0' }),
      makeMovie(2, { 'Poster URL': '', 'Vote Average': '6.5' }),
      makeMovie(3, { 'Poster URL': poster, 'Vote Average': '0' }),
    ]);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    await selectInDrawer(page, 'Missing data', 'Poster');
    await closeFiltersDrawer(page);
    await expect(filterChip(page, 'Missing: Poster')).toBeVisible();
    await expectTotal(page, 1);

    await openFiltersDrawer(page);
    await selectInDrawer(page, 'Missing data', 'Rating');
    await closeFiltersDrawer(page);
    await expect(filterChip(page, 'Missing: Rating')).toBeVisible();
    await expectTotal(page, 2);
  });

  test('runtime range slider narrows to the movies inside its bounds', async ({ page }) => {
    const rows = rangeRows();
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    const handle = page.locator('.ant-drawer-body .ant-slider').nth(2).locator('.ant-slider-handle').first();
    await handle.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await closeFiltersDrawer(page);

    // Expected count from the chip's committed bounds, so slider step sizes don't matter.
    const chip = filterChip(page, 'Runtime:');
    await expect(chip).toHaveText(/Runtime: \d+–\d+m/);
    const [lo, hi] = (await chip.innerText()).match(/(\d+)–(\d+)m/)!.slice(1).map(Number);
    const expected = rows.filter((m) => { const r = Number(m.Runtime); return r > 0 && r >= lo && r <= hi; }).length;
    expect(expected).toBeLessThan(rows.length);
    await expectTotal(page, expected);
  });

  test('dragging the year slider applies the filter once, on release', async ({ page }) => {
    await mockMovies(page, yearRows(1990, 2020));
    // Every applied filter change is saved; count the saves to count the updates.
    await page.addInitScript((key) => {
      const w = window as unknown as { __filterSaves: number };
      w.__filterSaves = 0;
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k: string, v: string) {
        if (this === window.sessionStorage && k === key) w.__filterSaves += 1;
        return orig.call(this, k, v);
      };
    }, FILTERS_STORAGE_KEY);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    const handle = page.getByRole('slider', { name: 'Release year minimum' });
    await handle.hover(); // waits for the drawer's slide-in to finish, so the boxes below are final
    const track = page.locator('.ant-drawer-body .ant-slider').first();
    const box = await track.boundingBox();
    const start = await handle.boundingBox();
    if (!box || !start) throw new Error('year slider not visible');
    const saves = () => page.evaluate(() => (window as unknown as { __filterSaves: number }).__filterSaves);
    const before = await saves();

    const cx = start.x + start.width / 2;
    const cy = start.y + start.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + box.width * 0.65, cy, { steps: 10 });
    expect(await saves(), 'nothing applied while dragging').toBe(before);
    await page.mouse.up();

    await expect.poll(saves).toBe(before + 1);
    const lo = Number(await handle.getAttribute('aria-valuenow'));
    expect(lo).toBeGreaterThanOrEqual(2005); // dragged across 15+ years
    await closeFiltersDrawer(page);
    await expect(filterChip(page, `Year: ${lo}–2020`)).toBeVisible();
    await expectTotal(page, 2020 - lo + 1);
    expect(await saves()).toBe(before + 1);
  });

  test('range slider handles have accessible names', async ({ page }) => {
    await mockMovies(page, rangeRows());
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    const drawer = page.locator('.ant-drawer-body');
    for (const label of ['Release year', 'Vote average', 'Runtime', 'Box office revenue']) {
      await expect(drawer.getByRole('slider', { name: `${label} minimum`, exact: true })).toHaveCount(1);
      await expect(drawer.getByRole('slider', { name: `${label} maximum`, exact: true })).toHaveCount(1);
    }
  });

  test('revenue range slider narrows to the movies inside its bounds', async ({ page }) => {
    const rows = rangeRows();
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    const handles = page.locator('.ant-drawer-body .ant-slider').nth(3).getByRole('slider');
    await expect(handles).toHaveCount(2);
    await handles.first().focus();
    await page.keyboard.press('ArrowRight');
    // $1M–$11M spans ten times $1M, so the track is order-of-magnitude: its handles report positions.
    // One step right moves the lower bound to the track's first position; the upper stays the max.
    const revenues = rows.map((m) => Number(m['Box Office Revenue'])).filter((r) => r > 0);
    const scale = logScale(Math.min(...revenues), Math.max(...revenues));
    expect(scale, 'precondition: a log track').not.toBeNull();
    const [lo, hi] = [scale!.fromSlider(1), Math.max(...revenues)];
    expect(hi).toBeGreaterThan(lo);
    await expect(handles.first()).toHaveAttribute('aria-valuetext', formatRevenue(lo));
    await closeFiltersDrawer(page);

    await expect(filterChip(page, 'Revenue:')).toHaveText(`Revenue: ${formatRevenue(lo)}–${formatRevenue(hi)}`);
    const expected = rows.filter((m) => { const r = Number(m['Box Office Revenue']); return r > 0 && r >= lo && r <= hi; }).length;
    expect(expected).toBeLessThan(rows.length);
    await expectTotal(page, expected);
  });

  test('revenue slider steps by a readable amount from the keyboard', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { 'Box Office Revenue': '1000000' }),
      makeMovie(2, { 'Box Office Revenue': '500000000' }),
      makeMovie(3, { 'Box Office Revenue': '2800000000' }),
    ]);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    const handle = page.locator('.ant-drawer-body .ant-slider').nth(3).locator('.ant-slider-handle').first();
    await handle.focus();
    await page.keyboard.press('ArrowRight');
    await closeFiltersDrawer(page);
    // Span $1M–$2.8B on an order-of-magnitude track: one step multiplies by ~8 %, so $1M → $1.1M
    // (not $1, and not tens of millions).
    await expect(filterChip(page, 'Revenue:')).toContainText('Revenue: $1.1M–$2.8B');
    await expectTotal(page, 2);
  });
});

test.describe('Filter Persistence', () => {
  test('search filter persists across navigation', async ({ page }) => {
    await page.goto('/movies');
    await waitForTable(page);

    await searchBox(page).fill('drama');
    // The chip renders from the (immediately persisted) filter state.
    await expect(filterChip(page, 'Search: drama')).toBeVisible();

    await page.getByRole('link', { name: 'Stats' }).click();
    await expect(page).toHaveURL('/stats?tab=overview');
    await page.getByRole('link', { name: 'Movies' }).click();
    await waitForTable(page);

    await expect(searchBox(page)).toHaveValue('drama');

    // Cleanup
    await page.locator('button[title="Clear all filters"]').click();
  });

  test('with all site storage blocked the app loads and the theme toggle works', async ({ page }) => {
    await blockStorage(page);
    // A page error fails the test through the browser-error guard (consoleGuard in helpers.ts).
    await page.goto('/movies');
    await waitForTable(page);
    await searchBox(page).fill('Mock');
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await waitForStats(page);
    await page.locator('button[title*="light mode"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.getByText('Something went wrong')).toHaveCount(0);
  });

  test('filters restore with localStorage blocked; theme toggle still works', async ({ page }) => {
    await blockStorage(page, ['localStorage']);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    const genre = await selectInDrawer(page, 'Genre');
    await closeFiltersDrawer(page);
    const chip = filterChip(page, genre);
    await expect(chip).toBeVisible();

    await page.reload();
    await waitForTable(page);
    await expect(chip).toBeVisible();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('button[title*="light mode"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});

test.describe('Filters in the address', () => {
  // Ten movies, 2001–2010: odd ids Drama, even ids Comedy (five each).
  const rows = Array.from({ length: 10 }, (_, i) => makeMovie(i + 1, { Genres: i % 2 === 0 ? 'Drama' : 'Comedy' }));
  const hasParam = (name: string, value: string) => new RegExp(`[?&]${name}=${escapeRegExp(value)}(&|$)`);

  test('a bookmarked filtered view opens with the same filters in a fresh session', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    await selectInDrawer(page, 'Genre', 'Comedy');
    await closeFiltersDrawer(page);
    await searchBox(page).fill('Mock');
    await expect(page).toHaveURL(hasParam('genre', 'Comedy'));
    await expect(page).toHaveURL(hasParam('q', 'Mock'));
    const bookmark = page.url();

    // A fresh session: nothing saved, only the address.
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.goto(bookmark);
    await waitForTable(page);
    await expect(filterChip(page, 'Genre: Comedy')).toBeVisible();
    await expect(filterChip(page, 'Search: Mock')).toBeVisible();
    await expect(searchBox(page)).toHaveValue('Mock');
    await expectTotal(page, 5);
  });

  test('a drill-down keeps its filter after a reload', async ({ page }) => {
    const movies = await fetchMovies(page);
    const { counts, index } = tallestBucket(movies, RATING_BUCKETS);
    await page.goto('/');
    const canvas = dashboardChartCanvas(page, 'Rating Distribution');
    await expect(canvas).toBeVisible();
    await clickVerticalBar(page, canvas, index, RATING_BUCKETS.length);
    await expectMoviesPage(page);
    await waitForTable(page);
    const voteChip = filterChip(page, 'Vote:');
    await expect(voteChip).toBeVisible();
    await expect(page).toHaveURL(/[?&]vote=/);
    const chipText = await voteChip.innerText();

    await page.reload();
    await waitForTable(page);
    await expect(voteChip).toHaveText(chipText);
    await expectTotal(page, counts[index]);
  });

  test('Back after a Stats drill-down shows the tab it started from', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Director: 'Busy One' }),
      makeMovie(2, { Director: 'Busy One' }),
      makeMovie(3, { Director: 'Other Two' }),
    ]);
    await page.goto('/stats?tab=people');
    await waitForStats(page);
    const byCount = chartCanvas(page, 'Top 15 Directors');
    await expect(byCount).toBeVisible();
    const pt = await findPointer(page, byCount, 'y', 0.4);
    await page.mouse.click(pt.x, pt.y);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Director: Busy One')).toBeVisible();
    await expect(page).toHaveURL(hasParam('director', 'Busy+One'));

    await page.goBack();
    await expect(page).toHaveURL('/stats?tab=people');
    await waitForStats(page);
    await expect(page.getByRole('tab', { name: /People/, selected: true })).toBeVisible();
  });

  test('editing filters adds no history: one Back returns to the Dashboard', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/');
    await page.getByRole('button', { name: 'Go to Movies' }).click();
    await expectMoviesPage(page);
    await waitForTable(page);

    await searchBox(page).fill('Mock');
    await expect(page).toHaveURL(hasParam('q', 'Mock'));
    await openFiltersDrawer(page);
    await selectInDrawer(page, 'Genre', 'Comedy');
    await selectInDrawer(page, 'Director', 'Director 2');
    await closeFiltersDrawer(page);
    await expect(page).toHaveURL(hasParam('genre', 'Comedy'));
    await expect(page).toHaveURL(hasParam('director', 'Director+2'));

    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(page.getByText('Total Movies')).toBeVisible();
  });

  test('an invalid parameter is ignored and the others still apply', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?genre=Drama&year=banana');
    await waitForTable(page);
    await expect(filterChip(page, 'Genre: Drama')).toBeVisible();
    await expect(filterChip(page, 'Year:')).toHaveCount(0);
    await expectTotal(page, 5);
    // The rewrite drops what wasn't applied.
    await expect(page).toHaveURL('/movies?genre=Drama');
  });

  test('an address range beyond the data is clamped, in the chip and the address', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?year=2005-2100');
    await waitForTable(page);
    await expect(filterChip(page, 'Year: 2005–2010')).toBeVisible();
    await expect(page).toHaveURL('/movies?year=2005-2010');
    await expectTotal(page, 6);
  });

  test('an address range covering all the data is no filter at all', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?year=1900-2100');
    await waitForTable(page);
    await expect(filterChip(page, 'Year:')).toHaveCount(0);
    await expect(page).toHaveURL('/movies');
    await expectTotal(page, 10);
  });

  test('with all site storage blocked a reload keeps the filters from the address', async ({ page }) => {
    await blockStorage(page);
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);
    await openFiltersDrawer(page);
    await selectInDrawer(page, 'Genre', 'Comedy');
    await closeFiltersDrawer(page);
    await expect(page).toHaveURL(hasParam('genre', 'Comedy'));

    await page.reload();
    await waitForTable(page);
    await expect(filterChip(page, 'Genre: Comedy')).toBeVisible();
    await expectTotal(page, 5);
  });

  test('a bookmark with the new filters and an "all" mode reopens with the same chips', async ({ page }) => {
    const mixed = [
      makeMovie(1, { Genres: 'Action, Comedy', 'Actors/Actresses': 'Tom Hanks' }),
      makeMovie(2, { Genres: 'Action', 'Actors/Actresses': 'Tom Hanks' }),
      makeMovie(3, { Genres: 'Action, Comedy', 'Actors/Actresses': 'Meg Ryan' }),
    ];
    await mockMovies(page, mixed);
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.goto('/movies?genre=Action&genre=Comedy&actor=Tom+Hanks&missing=poster&all=genre');
    await waitForTable(page);
    await expect(filterChip(page, 'Genre (all of): Action')).toBeVisible();
    await expect(filterChip(page, 'Genre (all of): Comedy')).toBeVisible();
    await expect(filterChip(page, 'Actor: Tom Hanks')).toBeVisible();
    await expect(filterChip(page, 'Missing: Poster')).toBeVisible();
    await expectTotal(page, 1);
    await expect(page).toHaveURL(hasParam('all', 'genre'));
  });

  test('an address from before the new filters keeps its form and meaning', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?genre=Drama&year=2001-2005');
    await waitForTable(page);
    await expect(filterChip(page, 'Genre: Drama')).toBeVisible();
    await expect(filterChip(page, 'Year: 2001–2005')).toBeVisible();
    await expectTotal(page, 3);
    await expect(page).toHaveURL(/\/movies\?genre=Drama&year=2001-2005$/);
  });

  test('a bare /movies in a fresh session has no filters and no parameters', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);
    await expectTotal(page, 10);
    await expect(filterChip(page, '')).toHaveCount(0);
    await expect(page).toHaveURL('/movies');
  });
});

// ── Keyboard journeys (`keyboard-focus-journeys`): no click() or focus(), only keys ──────────────

test.describe('Filter chips keyboard journey', () => {
  const ROWS = [
    makeMovie(1, { Name: 'Alpha Harbour', Genres: 'Drama' }),
    makeMovie(2, { Name: 'Bravo Station', Genres: 'Comedy' }),
    makeMovie(3, { Name: 'Charlie Ridge', Genres: 'Action, Drama' }),
    makeMovie(4, { Name: 'Delta Crossing', Genres: 'Action' }),
  ];
  const removeButton = (page: Page, chip: string) => page.getByRole('button', { name: `Remove ${chip}`, exact: true });

  test('keyboard: pick a genre in the Filters drawer; closing it returns focus to Filters', async ({ page }) => {
    await mockMovies(page, ROWS);
    await page.goto('/movies');
    await waitForTable(page);
    await tabTo(page, filtersButton(page));
    await page.keyboard.press('Enter');
    const genre = page.getByRole('combobox', { name: 'Genre' });
    await tabTo(page, genre);
    await page.keyboard.type('Comedy');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape'); // closes the dropdown (antd's Select keeps Escape, so it never reaches the drawer)
    await tabTo(page, page.getByRole('button', { name: /^Show \d+ movies?$/ }));
    await page.keyboard.press('Enter');
    await expect(page.locator('.ant-drawer-open')).toHaveCount(0);
    await expect(filterChip(page, 'Genre: Comedy')).toBeVisible();
    await expect(filtersButton(page)).toBeFocused();
  });

  // spec: accessible-ui | Removing a chip among several
  // spec: accessible-ui | Removing the last chip
  test('keyboard: removing chips keeps focus on the next chip, then the previous, then Filters', async ({ page }) => {
    await mockMovies(page, ROWS);
    await page.goto('/movies?genre=Drama&genre=Comedy&genre=Action');
    await waitForTable(page);
    await tabTo(page, removeButton(page, 'Genre: Comedy'));
    await page.keyboard.press('Enter');
    await expect(filterChip(page, 'Genre: Comedy')).toHaveCount(0);
    await expect(removeButton(page, 'Genre: Action')).toBeFocused();
    // The last chip in the row: focus moves to the one before it.
    await page.keyboard.press('Enter');
    await expect(removeButton(page, 'Genre: Drama')).toBeFocused();
    // The only chip left: focus moves to the Filters button.
    await page.keyboard.press('Enter');
    await expect(page.getByRole('list', { name: 'Active filters' })).toHaveCount(0);
    await expect(filtersButton(page)).toBeFocused();
  });

  // spec: accessible-ui | Clear all
  test('keyboard: Clear all clears every filter and focuses Filters', async ({ page }) => {
    await mockMovies(page, ROWS);
    await page.goto('/movies?genre=Drama&genre=Comedy');
    await waitForTable(page);
    await tabTo(page, page.getByRole('button', { name: 'Clear all' }));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('list', { name: 'Active filters' })).toHaveCount(0);
    await expect(page.locator('.ant-table-row')).toHaveCount(4);
    await expect(filtersButton(page)).toBeFocused();
  });

  // spec: accessible-ui | Last scope chip on Stats
  test('keyboard: removing the last Stats scope chip focuses the Release year slider', async ({ page }) => {
    await mockMovies(page, ROWS);
    await page.goto('/stats?tab=overview&genre=Drama');
    await expect(activeTabPane(page)).toBeVisible();
    await tabTo(page, removeButton(page, 'Genre: Drama'));
    await page.keyboard.press('Enter');
    await expect(page.getByRole('list', { name: 'Active filters' })).toHaveCount(0);
    await expect(page.getByRole('slider', { name: 'Release year minimum' })).toBeFocused();
  });
});
