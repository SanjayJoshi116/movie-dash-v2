import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import {
  test,
  expect,
  type ApiMovie,
  activeTabPane,
  filterChip,
  waitForTable,
  waitForStats,
  confirmDrawerDelete,
  chartCanvas,
  statsChartCard,
  chartDataTable,
  clickChartElement,
  chooseOption,
  fetchMovies,
  expectMoviesPage,
  expectTotal,
  makeMovie,
  mockDelete,
  mockMovies,
  yearSpan,
  SINGLE_YEAR_SKIP,
  yearRows,
} from './helpers';
import { recordCanvasText, canvasTexts, canvasTextX, nextFrames, findPointer, pointerRuns, type CanvasTextWindow } from './canvas';
import { getLanguageName } from '../src/utils/languages';
import { slugify } from '../src/utils/slugify';
import { groupByField, topNWithOther, isDrillableLabel } from '../src/utils/statsHelpers';
import type { Movie } from '../src/types/movie';

test.describe('Stats Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/stats');
    await waitForStats(page);
  });

  test('all 6 tabs are visible', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /Overview/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /People/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Ratings/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Runtime/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Box Office/ })).toBeVisible();
    await expect(page.getByRole('tab', { name: /Explore/ })).toBeVisible();
  });

  test('Overview tab shows stat cards and charts', async ({ page }) => {
    const pane = activeTabPane(page);
    await expect(pane.getByText('Total Movies')).toBeVisible();
    await expect(pane.getByText('Average Runtime')).toBeVisible();
    await expect(pane.getByText('Longest Runtime')).toBeVisible();
    await expect(pane.getByRole('heading', { name: 'Movies by Country', exact: true })).toBeVisible();
    await expect(pane.locator('canvas').first()).toBeVisible();
  });

  test('People tab loads charts', async ({ page }) => {
    await page.getByRole('tab', { name: /People/ }).click();
    const pane = activeTabPane(page);
    await expect(pane.getByText('Top 15 Actors & Actresses')).toBeVisible();
    await expect(pane.getByText('Top 15 Directors')).toBeVisible();
    await expect(pane.locator('canvas').first()).toBeVisible();
  });

  test('Ratings tab loads charts', async ({ page }) => {
    await page.getByRole('tab', { name: /Ratings/ }).click();
    const pane = activeTabPane(page);
    await expect(pane.getByText('Vote Average Distribution')).toBeVisible();
    await expect(pane.getByText('Average Vote by Language')).toBeVisible();
  });

  test('Runtime tab loads charts', async ({ page }) => {
    await page.getByRole('tab', { name: /Runtime/ }).click();
    const pane = activeTabPane(page);
    await expect(pane.getByText('Runtime Distribution')).toBeVisible();
    await expect(pane.getByText('Top 50 Longest Films')).toBeVisible();
  });

  test('Box Office tab loads charts', async ({ page }) => {
    await page.getByRole('tab', { name: /Box Office/ }).click();
    const pane = activeTabPane(page);
    await expect(pane.getByText('Top 20 Highest Grossing Films')).toBeVisible();
    await expect(pane.getByText('Top 20 Highest Budget Films')).toBeVisible();
  });

  test('Explore tab loads with heatmap and TopN', async ({ page }) => {
    await page.getByRole('tab', { name: /Explore/ }).click();
    const pane = activeTabPane(page);
    await expect(pane.getByText('Genre Distribution')).toBeVisible();
    await expect(pane.getByText('Decade × Genre')).toBeVisible();
    await expect(pane.getByText('Top 10 Explorer')).toBeVisible();
  });

  test('TopN explorer metric dropdown changes content', async ({ page }) => {
    await page.getByRole('tab', { name: /Explore/ }).click();
    const pane = activeTabPane(page);
    await expect(pane.getByText('Sort by:')).toBeVisible();

    await chooseOption(page, 'Top 10 metric', 'Longest Runtime');
    await expect(pane.getByRole('list', { name: 'Top 10: Longest Runtime' })).toBeVisible();
    await expect(pane.getByText(/^\d+ min$/).first()).toBeVisible();
  });

  test('People: count tooltips show whole numbers, not ".00"', async ({ page }) => {
    const rows = Array.from({ length: 10 }, (_, i) => makeMovie(i + 1, { 'Actors/Actresses': `Star One, Extra ${i + 1}` }));
    await mockMovies(page, rows);
    await recordCanvasText(page);
    await page.goto('/stats?tab=people');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Top 15 Actors & Actresses');
    await expect(canvas).toBeVisible();
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('actors canvas not visible');
    // "Star One" (10 movies) is the first, full-width bar: sweep down its left part until its tooltip draws.
    let texts: string[] = [];
    for (let y = box.y + 4; y < box.y + box.height / 3 && !texts.includes(' 10'); y += 4) {
      await page.mouse.move(box.x + box.width * 0.4, y);
      await nextFrames(page);
      texts = await canvasTexts(canvas);
    }
    expect(texts).toContain(' 10');
    expect(texts.filter((t) => /\.00$/.test(t))).toEqual([]);
  });

  test('switching tabs updates ?tab= without remounting the Stats page', async ({ page }) => {
    const heading = page.getByRole('heading', { name: 'Statistics Dashboard', exact: true });
    await heading.evaluate((el) => { (el as HTMLElement).dataset.e2eMarker = 'mounted-once'; });
    await page.getByRole('tab', { name: /People/ }).click();
    await expect(page).toHaveURL('/stats?tab=people');
    await page.getByRole('tab', { name: /Ratings/ }).click();
    await expect(page).toHaveURL('/stats?tab=ratings');
    await expect(heading).toHaveAttribute('data-e2e-marker', 'mounted-once');
  });

  test('tab switch keeps previously loaded tab (no destroyInactiveTabPane)', async ({ page }) => {
    // Load Overview stats
    await expect(activeTabPane(page).getByText('Total Movies')).toBeVisible();

    // Switch to People
    await page.getByRole('tab', { name: /People/ }).click();
    await expect(activeTabPane(page).getByText('Top 15 Directors')).toBeVisible();

    // Switch back to Overview — should still be there (not destroyed)
    await page.getByRole('tab', { name: /Overview/ }).click();
    await expect(activeTabPane(page).getByText('Total Movies')).toBeVisible();
    // People stays mounted (hidden) rather than being destroyed.
    await expect(page.getByRole('tabpanel', { includeHidden: true }).getByText('Top 15 Directors')).toHaveCount(1);
  });

  test('year range slider narrows the scope and Reset restores the full span', async ({ page }) => {
    const movies = await fetchMovies(page);
    const span = yearSpan(movies);
    test.skip(!span || span.yearMin === span.yearMax, SINGLE_YEAR_SKIP);
    const { years, yearMin, yearMax } = span!;
    const fmt = (n: number) => page.evaluate((v) => v.toLocaleString(), n);
    const scoped = years.filter((y) => y >= yearMin + 1 && y <= yearMax).length;

    const reset = page.getByRole('button', { name: 'Reset', exact: true });
    await expect(page.getByText(`${yearMin} – ${yearMax} · ${await fmt(movies.length)} movies`)).toBeVisible();
    await expect(reset).toHaveCount(0);

    const lowerHandle = page.getByRole('slider').first();
    await lowerHandle.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText(`${yearMin + 1} – ${yearMax} · ${await fmt(scoped)} movies`)).toBeVisible();

    await reset.click();
    await expect(page.getByText(`${yearMin} – ${yearMax} · ${await fmt(movies.length)} movies`)).toBeVisible();
    await expect(reset).toHaveCount(0);
  });

  test('chart PNG download emits a .png file named after the chart', async ({ page }) => {
    const button = activeTabPane(page).getByRole('button', { name: /^Download .+ as PNG$/ }).first();
    await expect(button).toBeVisible();
    const title = (await button.getAttribute('aria-label'))!.replace(/^Download (.+) as PNG$/, '$1');
    const slug = slugify(title);

    const downloadPromise = page.waitForEvent('download');
    await button.click();
    const dl = await downloadPromise;
    expect(dl.suggestedFilename()).toBe(`${slug}.png`);
  });

  test('per-year chart has no Unknown point and fills gap years', async ({ page }) => {
    const rows = [
      makeMovie(1, { 'Release Year': '1950', 'Release Date': '1950-03-01' }),
      makeMovie(2, { 'Release Year': '1960', 'Release Date': '1960-03-01' }),
      makeMovie(3, { 'Release Year': '2000', 'Release Date': '2000-03-01' }),
      makeMovie(4, { 'Release Year': '', 'Release Date': '' }),
    ];
    await mockMovies(page, rows);
    await recordCanvasText(page);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Movies Released per Year');
    await expect(canvas).toBeVisible();
    await expect.poll(() => canvasTexts(canvas)).toContain('1950');
    const texts = await canvasTexts(canvas);
    expect(texts).not.toContain('Unknown');
    const years = texts.filter((t) => /^\d{4}$/.test(t)).map(Number);
    // Ascending, and the axis shows years with no data (gap-filled), not only 1950/1960/2000.
    expect(years.slice(0, 10)).toEqual([...years.slice(0, 10)].sort((a, b) => a - b));
    expect(years.some((y) => ![1950, 1960, 2000].includes(y))).toBe(true);
    await expect(activeTabPane(page).getByText('1950', { exact: true })).toBeVisible(); // Earliest Release card

    // No dated movie at all → Earliest/Latest Release show "—", not 0.
    await mockMovies(page, rows.map((m) => ({ ...m, 'Release Year': '', 'Release Date': '' })));
    await page.reload();
    await waitForStats(page);
    const card = activeTabPane(page).getByText('Earliest Release', { exact: true }).locator('xpath=..');
    await expect(card).toContainText('—');
    await expect(card).not.toContainText(/\b0\b/);
  });

  test('a year range with no releases shows an empty state; Clear scope brings the tab back', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { 'Release Year': '1950', 'Release Date': '1950-03-01' }),
      makeMovie(2, { 'Release Year': '1960', 'Release Date': '1960-03-01' }),
    ]);
    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    const [lower, upper] = [page.getByRole('slider').first(), page.getByRole('slider').last()];
    await lower.focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await upper.focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
    await expect(page.getByText('1953 – 1957 · 0 movies')).toBeVisible();
    await expect(page.getByText('No movies match this scope')).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(0);

    await page.getByRole('button', { name: 'Clear scope' }).click();
    await expect(page.getByRole('tab', { name: /Explore/, selected: true })).toBeVisible();
    await expect(page).toHaveURL('/stats?tab=explore');
  });

  test('empty catalogue shows an empty state with a Go to Movies CTA', async ({ page }) => {
    await mockMovies(page, []);
    await page.reload();
    await expect(page.getByText('No movies yet — add one to see analytics here.')).toBeVisible();
    await expect(page.getByRole('slider')).toHaveCount(0);
    await expect(page.getByRole('tab')).toHaveCount(0);
    await page.getByRole('button', { name: 'Go to Movies' }).click();
    await expectMoviesPage(page);
  });

  /**
   * Stats has no refresh control of its own; the TopBar retry after a failed refresh is the one way
   * the catalogue changes while Stats stays mounted. Deletes `victim` on Movies with the follow-up
   * refetch failing, then opens Stats through the sidebar (an in-app navigation).
   */
  async function openStatsWithFailedRefresh(page: Page, rows: ApiMovie[], victim: ApiMovie) {
    // Two page loads, a delete, a route change, slider steps and a refresh after the beforeEach's own
    // Stats load: under a loaded parallel run that overran the 30 s default (4 of 10 local repeats).
    test.slow();
    const setMovies = await mockMovies(page, rows);
    let failGet = false;
    await page.route('**/api/movies', (route) => (route.request().method() === 'GET' && failGet
      ? route.fulfill({ status: 500, json: { error: 'boom' } })
      : route.fallback()));
    await mockDelete(page, () => { failGet = true; });
    await page.goto('/movies');
    await waitForTable(page);
    await page.locator('.ant-table-row', { hasText: victim.Name }).click();
    await confirmDrawerDelete(page);
    const retry = page.getByRole('button', { name: 'Catalogue refresh failed — retry' });
    await expect(retry).toBeVisible();
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await waitForStats(page);
    return {
      refresh: async (next: ApiMovie[]) => { setMovies(next); failGet = false; await retry.click(); },
    };
  }

  test('the year range is clamped when a refresh shrinks the data span', async ({ page }) => {
    const rows = yearRows(2010, 2024);
    const { refresh } = await openStatsWithFailedRefresh(page, rows, rows[0]);
    await page.getByRole('slider').first().focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    await expect(page.getByText(/^2015 – 2024 · /)).toBeVisible();

    await refresh(yearRows(2010, 2020));
    await expect(page.getByText(/^2015 – 2020 · /)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset', exact: true })).toBeVisible();
  });

  test('a refresh that fits inside the narrowed range resets it and hides Reset', async ({ page }) => {
    const rows = yearRows(2010, 2024);
    const { refresh } = await openStatsWithFailedRefresh(page, rows, rows[0]);
    await page.getByRole('slider').first().focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    await expect(page.getByText(/^2015 – 2024 · /)).toBeVisible();

    await refresh(yearRows(2016, 2020));
    await expect(page.getByText('2016 – 2020 · 5 movies')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset', exact: true })).toHaveCount(0);
  });

  test('Oldest ranks by release date and leaves out undated movies', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'No Date At All', 'Release Year': '', 'Release Date': '' }),
      makeMovie(2, { Name: 'August Ninety', 'Release Year': '1990', 'Release Date': '1990-08-01' }),
      makeMovie(3, { Name: 'February Ninety', 'Release Year': '1990', 'Release Date': '1990-02-01' }),
      makeMovie(4, { Name: 'Later One', 'Release Year': '2005', 'Release Date': '2005-01-01' }),
    ]);
    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    await chooseOption(page, 'Top 10 metric', 'Oldest');
    const pane = activeTabPane(page);
    await expect(pane.getByText('01-02-1990')).toBeVisible();
    await expect(pane.getByText('No Date At All')).toHaveCount(0);
    const text = (await pane.textContent()) ?? '';
    expect(text.indexOf('February Ninety')).toBeGreaterThan(-1);
    expect(text.indexOf('February Ninety')).toBeLessThan(text.indexOf('August Ninety'));
    expect(text.indexOf('August Ninety')).toBeLessThan(text.indexOf('Later One'));
  });

  test('rating averages leave out unrated films; the director drill-down still lists them', async ({ page }) => {
    const rows = [
      makeMovie(1, { Director: 'Mixed Bag', 'Vote Average': '8.0' }),
      makeMovie(2, { Director: 'Mixed Bag', 'Vote Average': '0' }),
      makeMovie(3, { Director: 'Steady A', 'Vote Average': '7.0' }),
      makeMovie(4, { Director: 'Steady A', 'Vote Average': '7.2' }),
      makeMovie(5, { Director: 'Steady B', 'Vote Average': '6.0' }),
      makeMovie(6, { Director: 'Steady B', 'Vote Average': '6.4' }),
    ];
    await mockMovies(page, rows);
    await recordCanvasText(page);
    await page.goto('/stats?tab=people');
    await waitForStats(page);
    const rated = chartCanvas(page, 'Highest Rated Directors (2+ films)');
    await expect(rated).toBeVisible();
    await rated.scrollIntoViewIfNeeded();
    await expect.poll(() => canvasTexts(rated)).toContain('Steady A');
    expect(await canvasTexts(rated)).not.toContain('Mixed Bag');

    // "Top 15 Directors" counts films, rated or not: Mixed Bag (first in the data) is the top bar.
    const byCount = chartCanvas(page, 'Top 15 Directors');
    await expect(byCount).toBeVisible();
    const pt = await findPointer(page, byCount, 'y', 0.4);
    await page.mouse.click(pt.x, pt.y);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Mixed Bag')).toBeVisible();
    await expectTotal(page, 2);
  });

  test('language averages are a ranked bar with no Unknown or unrated-only bar; a bar drills down', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Language: 'en', 'Vote Average': '7.0' }),
      makeMovie(2, { Language: 'en', 'Vote Average': '6.0' }),
      makeMovie(3, { Language: 'ja', 'Vote Average': '8.0' }),
      makeMovie(4, { Language: '', 'Vote Average': '5.0' }),
      makeMovie(5, { Language: '', 'Vote Average': '5.5' }),
      makeMovie(6, { Language: 'fr', 'Vote Average': '0' }),
    ]);
    await recordCanvasText(page);
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    const bar = chartCanvas(page, 'Average Vote by Language');
    await expect(bar).toBeVisible();
    await bar.scrollIntoViewIfNeeded();
    await expect.poll(() => canvasTexts(bar)).toContain('Japanese');
    const texts = await canvasTexts(bar);
    // Highest average first: Japanese (8.0) above English (6.5).
    expect(texts.indexOf('Japanese')).toBeLessThan(texts.indexOf('English'));
    expect(texts).not.toContain('Unknown');
    expect(texts).not.toContain('French');

    await clickChartElement(page, 'Average Vote by Language', 0);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Japanese')).toBeVisible();
    await expectTotal(page, 1);
  });

  test('average vote by year covers gap years, and a point drills down to its year', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { 'Release Year': '1962', 'Release Date': '1962-05-01', 'Vote Average': '7.0' }),
      makeMovie(2, { 'Release Year': '1971', 'Release Date': '1971-05-01', 'Vote Average': '8.0' }),
      makeMovie(3, { 'Release Year': '1966', 'Release Date': '1966-05-01', 'Vote Average': '0' }),
    ]);
    await recordCanvasText(page);
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    const line = chartCanvas(page, 'Average Vote by Year');
    await expect(line).toBeVisible();
    await line.scrollIntoViewIfNeeded();
    await expect.poll(() => canvasTexts(line)).toContain('1962');
    const texts = await canvasTexts(line);
    for (let y = 1962; y <= 1971; y++) expect(texts, String(y)).toContain(String(y));

    // Sweeping from the left, the first clickable column is 1962 (empty years aren't targets).
    const pt = await findPointer(page, line, 'x', 0.5);
    await page.mouse.click(pt.x, pt.y);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Year: 1962–1962')).toBeVisible();
    await expectTotal(page, 1);
  });

  test('a co-production counts toward each of its countries (Overview)', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { 'Production Country': 'United Kingdom, United States of America' }),
      makeMovie(2, { 'Production Country': 'France' }),
    ]);
    await recordCanvasText(page);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    const bar = chartCanvas(page, 'Movies by Country');
    await expect(bar).toBeVisible();
    await bar.scrollIntoViewIfNeeded();
    await expect.poll(() => canvasTexts(bar)).toContain('United Kingdom');
    const texts = await canvasTexts(bar);
    expect(texts).toContain('United States of America');
    expect(texts).toContain('France');
    expect(texts).not.toContain('United Kingdom, United States of America');
  });

  test('Top 10 toolbar wraps at 320 px instead of squeezing the metric select', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await mockMovies(page, Array.from({ length: 12 }, (_, i) => makeMovie(i + 1)));
    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    const pane = activeTabPane(page);
    await expect(pane.getByText('min. 50 votes')).toBeVisible();
    const select = pane.locator('.ant-select').filter({ has: page.getByLabel('Top 10 metric') });
    await select.scrollIntoViewIfNeeded();
    const box = await select.boundingBox();
    expect(Math.round(box?.width ?? 0)).toBe(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test.describe('Stats chart data', () => {

  test('Show data lists every Movies by Language bar with its count; a row drills down like the bar', async ({ page }) => {
    const movies = await fetchMovies(page);
    const counts = topNWithOther(groupByField(movies as unknown as Movie[], 'Language'));
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    const toggle = statsChartCard(page, 'Movies by Language').getByRole('button', { name: 'Show data' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(statsChartCard(page, 'Movies by Language').getByRole('button', { name: 'Hide data' })).toHaveAttribute('aria-expanded', 'true');
    const table = chartDataTable(page, 'Movies by Language');
    await expect(table.getByRole('row')).toHaveCount(Object.keys(counts).length + 1);
    for (const [code, n] of Object.entries(counts)) {
      const label = isDrillableLabel(code) ? getLanguageName(code) : code;
      await expect(table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) }))
        .toContainText(n.toLocaleString('en-US'));
    }

    const [code, n] = Object.entries(counts).find(([c]) => isDrillableLabel(c))!;
    await table.getByRole('button', { name: getLanguageName(code), exact: true }).press('Enter');
    await expectMoviesPage(page);
    await waitForTable(page);
    await expectTotal(page, n);
  });

  test('an "Other" row shows its value but has no drill-down button', async ({ page }) => {
    const langs = ['en', 'fr', 'de', 'es', 'it', 'ja', 'ko', 'hi', 'zh'];
    // English twice, so it is named whatever the tie order of the rest.
    await mockMovies(page, [...langs.map((l, i) => makeMovie(i + 1, { Language: l })), makeMovie(10, { Language: 'en' })]);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    await statsChartCard(page, 'Movies by Language').getByRole('button', { name: 'Show data' }).click();
    const other = chartDataTable(page, 'Movies by Language').getByRole('rowheader', { name: 'Other', exact: true });
    await expect(other).toBeVisible();
    await expect(other.getByRole('button')).toHaveCount(0);
    await expect(chartDataTable(page, 'Movies by Language').getByRole('rowheader', { name: 'English' }).getByRole('button')).toHaveCount(1);
  });

  test('the scatter table lists each plotted film with both values', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Big Hit', 'Vote Count': '36110', 'Vote Average': '8.3' }),
      makeMovie(2, { Name: 'Not Voted', 'Vote Count': '0', 'Vote Average': '0' }),
    ]);
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    const title = 'Vote Count vs Vote Average (outlier check)';
    await statsChartCard(page, title).getByRole('button', { name: 'Show data' }).click();
    const table = chartDataTable(page, title);
    await expect(table.getByRole('columnheader')).toHaveText(['Movie', 'Vote Count', 'Vote Average']);
    await expect(table.getByRole('row').filter({ hasText: 'Big Hit' })).toContainText('36,110');
    await expect(table.getByRole('row').filter({ hasText: 'Big Hit' })).toContainText('8.3');
    await expect(table.getByRole('row')).toHaveCount(2);
  });

  test('Download data as CSV saves the table with a BOM and raw numbers', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Language: 'en' }), makeMovie(2, { Language: 'en' }), makeMovie(3, { Language: 'fr' })]);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    const download = page.waitForEvent('download');
    await statsChartCard(page, 'Movies by Language').getByRole('button', { name: 'Download Movies by Language data as CSV' }).click();
    const dl = await download;
    expect(dl.suggestedFilename()).toBe('movies-by-language.csv');
    const text = readFileSync((await dl.path())!, 'utf-8');
    expect(text.charCodeAt(0)).toBe(0xfeff);
    expect(text.slice(1).split('\n')).toEqual(['Category,Movies', 'English,2', 'French,1']);
  });

  test('the PNG export draws the chart title and the Stats scope above the chart', async ({ page }) => {
    await mockMovies(page, [1, 2, 3, 4].map((i) => makeMovie(i, { Genres: i === 4 ? 'Comedy' : 'Drama' })));
    await recordCanvasText(page);
    await page.goto('/stats?tab=overview&year=2002-2004&genre=Drama');
    await waitForStats(page);
    const download = page.waitForEvent('download');
    await statsChartCard(page, 'Movies by Language').getByRole('button', { name: 'Download Movies by Language as PNG' }).click();
    expect((await download).suggestedFilename()).toBe('movies-by-language.png');
    const exported = await page.evaluate(() => (window as unknown as CanvasTextWindow).__canvasTexts
      .filter((e) => !e.c.isConnected).map((e) => e.t));
    expect(exported).toContain('Movies by Language');
    expect(exported).toContain('2002–2004 · 2 movies · Genre: Drama');
  });
});

test.describe('Stats coverage and averages', () => {
  const heading = (page: Page, title: string) => page.getByRole('heading', { name: title, exact: true });
  // The innermost element holding both the title and a coverage line: the chart's card.
  const coverageLine = (page: Page, title: string) =>
    activeTabPane(page).locator('div').filter({ has: heading(page, title) }).filter({ has: page.locator('p') }).last().locator('p');

  test('a Box Office chart says how many movies have a known revenue', async ({ page }) => {
    await mockMovies(page, [makeMovie(1), makeMovie(2), makeMovie(3), makeMovie(4, { 'Box Office Revenue': '0' })]);
    await page.goto('/stats?tab=boxoffice');
    await waitForStats(page);
    await expect(coverageLine(page, 'Top 20 Highest Grossing Films')).toHaveText('Based on 3 of 4 movies with known revenue');
    // Every budget is known: the budget chart has no line.
    await expect(activeTabPane(page).getByText('with known budget', { exact: false })).toHaveCount(0);
  });

  test('no coverage line when every figure is known', async ({ page }) => {
    await mockMovies(page, [makeMovie(1), makeMovie(2), makeMovie(3)]);
    await page.goto('/stats?tab=boxoffice');
    await waitForStats(page);
    await expect(heading(page, 'Top 20 Highest Grossing Films')).toBeVisible();
    await expect(activeTabPane(page).getByText(/^Based on /)).toHaveCount(0);
  });

  test('the coverage line follows a narrowed scope', async ({ page }) => {
    await mockMovies(page, [makeMovie(1), makeMovie(2, { 'Box Office Revenue': '0' }), makeMovie(3)]);
    await page.goto('/stats?tab=boxoffice&year=2001-2002');
    await waitForStats(page);
    await expect(coverageLine(page, 'Top 20 Highest Grossing Films')).toHaveText('Based on 1 of 2 movies with known revenue');
  });

  test('"Average Vote by Genre" shows the films behind each average in its data table', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Genres: 'Drama', 'Vote Average': '6.0' }),
      makeMovie(2, { Genres: 'Drama', 'Vote Average': '8.0' }),
      makeMovie(3, { Genres: 'Comedy', 'Vote Average': '7.0' }),
    ]);
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    const title = 'Average Vote by Genre (Top 15)';
    await statsChartCard(page, title).getByRole('button', { name: 'Show data' }).click();
    const table = chartDataTable(page, title);
    await expect(table.getByRole('columnheader')).toHaveText(['Category', 'Avg Vote', 'Films']);
    await expect(table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Drama', exact: true }) })).toHaveText(/Drama\s*7\s*2/);
  });

  test('a director whose films have one vote each is not ranked once 10+ films have 50+ votes', async ({ page }) => {
    // Ten well-voted films (makeMovie's vote count is 100 × i), two per director.
    const rows = Array.from({ length: 10 }, (_, i) => makeMovie(i + 1, { Director: `Pair ${Math.floor(i / 2) + 1}` }));
    rows.push(
      makeMovie(11, { Director: 'One Vote', 'Vote Average': '10.0', 'Vote Count': '1' }),
      makeMovie(12, { Director: 'One Vote', 'Vote Average': '10.0', 'Vote Count': '1' }),
    );
    await mockMovies(page, rows);
    await page.goto('/stats?tab=people');
    await waitForStats(page);
    const title = 'Highest Rated Directors (2+ films)';
    await expect(coverageLine(page, title)).toHaveText('Based on 10 of 12 movies rated, with 50+ votes');
    await statsChartCard(page, title).getByRole('button', { name: 'Show data' }).click();
    const table = chartDataTable(page, title);
    await expect(table.getByRole('rowheader', { name: 'Pair 1', exact: true })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'One Vote', exact: true })).toHaveCount(0);
    await expect(table.getByRole('columnheader')).toHaveText(['Category', 'Avg Vote', 'Films']);
  });
});

test.describe('Stats film clicks', () => {

  test('the first Top 50 Longest bar opens the longest film', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Short One', Runtime: '95' }),
      makeMovie(2, { Name: 'Epic Length', Runtime: '230' }),
      makeMovie(3, { Name: 'Middle One', Runtime: '140' }),
    ]);
    await page.goto('/stats?tab=runtime');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Top 50 Longest Films');
    await expect(canvas).toBeVisible();
    // Longest first: bar 0 is Epic Length.
    await clickChartElement(page, 'Top 50 Longest Films', 0);
    await expect(page.getByRole('dialog')).toContainText('Epic Length');
    await expect(page).toHaveURL(/\/stats\?tab=runtime/);
  });

  test('a Top 20 Gross bar opens its own film when two films share the name', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Hamlet', Director: 'Small Director', 'Box Office Revenue': '1000000' }),
      makeMovie(2, { Name: 'Hamlet', Director: 'Big Director', 'Box Office Revenue': '90000000' }),
    ]);
    await page.goto('/stats?tab=boxoffice');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Top 20 Highest Grossing Films');
    await expect(canvas).toBeVisible();
    await clickChartElement(page, 'Top 20 Highest Grossing Films', 0);
    const drawer = page.getByRole('dialog');
    await expect(drawer).toContainText('Big Director');
    await expect(drawer).not.toContainText('Small Director');
  });

  test('a Top 50 Longest data-table row opens its film from the keyboard', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Name: 'Short One', Runtime: '95' }), makeMovie(2, { Name: 'Epic Length', Runtime: '230' })]);
    await page.goto('/stats?tab=runtime');
    await waitForStats(page);
    const title = 'Top 50 Longest Films';
    await statsChartCard(page, title).getByRole('button', { name: 'Show data' }).click();
    await chartDataTable(page, title).getByRole('button', { name: 'Epic Length', exact: true }).press('Enter');
    await expect(page.getByRole('dialog')).toContainText('Epic Length');
  });

  test('a scatter data-table row opens the film behind the point', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Big Hit', 'Vote Count': '36110', 'Vote Average': '8.3' }),
      makeMovie(2, { Name: 'Quiet One', 'Vote Count': '12', 'Vote Average': '6.1' }),
    ]);
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    const title = 'Vote Count vs Vote Average (outlier check)';
    await statsChartCard(page, title).getByRole('button', { name: 'Show data' }).click();
    await chartDataTable(page, title).getByRole('button', { name: 'Quiet One', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('Quiet One');
  });

  test('a vote-scatter point opens its film', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Big Hit', 'Vote Count': '36110', 'Vote Average': '8.3' }),
      makeMovie(2, { Name: 'Quiet One', 'Vote Count': '12', 'Vote Average': '6.1' }),
    ]);
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    await expect(chartCanvas(page, 'Vote Count vs Vote Average (outlier check)')).toBeVisible();
    await clickChartElement(page, 'Vote Count vs Vote Average (outlier check)', 1);
    await expect(page.getByRole('dialog')).toContainText('Quiet One');
  });

  test('an actor bar opens Movies filtered by that actor, with the bar\'s count', async ({ page }) => {
    await mockMovies(page, Array.from({ length: 10 }, (_, i) =>
      makeMovie(i + 1, { 'Actors/Actresses': i < 6 ? `Star One, Extra ${i + 1}` : `Extra ${i + 1}` })));
    await page.goto('/stats?tab=people');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Top 15 Actors & Actresses');
    await expect(canvas).toBeVisible();
    await clickChartElement(page, 'Top 15 Actors & Actresses', 0);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Star One')).toBeVisible();
    await expectTotal(page, 6);
  });

  test('a company segment drills down within the year scope; "Other" is not a target', async ({ page }) => {
    const companies = ['Big Studio', 'Big Studio', 'Big Studio', 'A Co', 'B Co', 'C Co', 'D Co', 'E Co', 'F Co', 'G Co', 'H Co'];
    await mockMovies(page, companies.map((c, i) => makeMovie(i + 1, { 'Production Company': c })));
    await page.goto('/stats?tab=people');
    await waitForStats(page);
    const title = 'Movies by Production Company';
    await statsChartCard(page, title).getByRole('button', { name: 'Show data' }).click();
    const other = chartDataTable(page, title).getByRole('rowheader', { name: 'Other', exact: true });
    await expect(other).toBeVisible();
    await expect(other.getByRole('button')).toHaveCount(0);

    // Within 2001–2003 every film is Big Studio's: the doughnut is one full ring.
    await page.goto('/stats?tab=people&year=2001-2003');
    await waitForStats(page);
    const canvas = chartCanvas(page, title);
    await expect(canvas).toBeVisible();
    await clickChartElement(page, title, 0);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Big Studio')).toBeVisible();
    await expect(filterChip(page, 'Year: 2001–2003')).toBeVisible();
    await expectTotal(page, 3);
  });

  test('the vote scatter has a log axis and shades "Fewer than 50 votes" only while that rule applies', async ({ page }) => {
    // makeMovie's vote count is 100 × i: twelve films with 50+ votes, one with a single vote.
    await mockMovies(page, [...Array.from({ length: 12 }, (_, i) => makeMovie(i + 1)), makeMovie(13, { 'Vote Count': '1' })]);
    await recordCanvasText(page);
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    const title = 'Vote Count vs Vote Average (outlier check)';
    const canvas = chartCanvas(page, title);
    await expect(canvas).toBeVisible();
    await canvas.scrollIntoViewIfNeeded();
    await expect.poll(() => canvasTexts(canvas)).toContain('Fewer than 50 votes');
    const texts = await canvasTexts(canvas);
    for (const tick of ['1', '10', '100', '1,000']) expect(texts, tick).toContain(tick);
    expect(texts).not.toContain('500');
  });

  test('no vote band in a small catalogue', async ({ page }) => {
    await mockMovies(page, Array.from({ length: 5 }, (_, i) => makeMovie(i + 1)));
    await recordCanvasText(page);
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Vote Count vs Vote Average (outlier check)');
    await expect(canvas).toBeVisible();
    await canvas.scrollIntoViewIfNeeded();
    await expect.poll(() => canvasTexts(canvas)).toContain('100');
    expect(await canvasTexts(canvas)).not.toContain('Fewer than 50 votes');
  });
});

test.describe('Stats regrouped tabs', () => {

  // spec: analytics-drilldown | Bounds agree with the drill-down
  test('a Runtime Distribution bar opens Movies with exactly the films it counts', async ({ page }) => {
    // 90–120 min holds 95, 100 and 119; 120 is the next bucket's (half-open buckets).
    await mockMovies(page, [95, 100, 119, 120, 200, 0].map((r, i) => makeMovie(i + 1, { Runtime: String(r) })));
    await page.goto('/stats?tab=runtime');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Runtime Distribution');
    await expect(canvas).toBeVisible();

    // The data table states each bucket's real bounds (bucket-tooltip-bounds).
    await statsChartCard(page, 'Runtime Distribution').getByRole('button', { name: 'Show data' }).click();
    const table = page.getByRole('table', { name: 'Runtime Distribution' });
    await expect(table.getByRole('columnheader', { name: 'Includes' })).toBeVisible();
    const row = (label: string) => table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label, exact: true }) });
    await expect(row('90–120 min')).toContainText('90 to under 120 min');
    await expect(row('90–120 min')).toContainText('3');
    await expect(row('> 180 min')).toContainText('180 min and over');

    await clickChartElement(page, 'Runtime Distribution', 2);
    await expectMoviesPage(page);
    // The bucket's inclusive range is 90–119; Movies clamps the lower bound to the shortest film (95).
    await expect(filterChip(page, 'Runtime: 95–119m')).toBeVisible();
    await expectTotal(page, 3);
  });

  test('a Movies by Country bar on Overview drills down by country', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { 'Production Country': 'United States of America' }),
      makeMovie(2, { 'Production Country': 'United Kingdom, United States of America' }),
      makeMovie(3, { 'Production Country': 'United States of America' }),
      makeMovie(4, { 'Production Country': 'France' }),
    ]);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Movies by Country');
    await expect(canvas).toBeVisible();
    await clickChartElement(page, 'Movies by Country', 0);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'United States of America')).toBeVisible();
    await expectTotal(page, 3);
  });

  test('the first Biggest Flops bar opens the largest loss; no loss shows a sentence instead', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Small Loss', 'Box Office Revenue': '900000', Budget: '1000000' }),
      makeMovie(2, { Name: 'Huge Loss', 'Box Office Revenue': '1000000', Budget: '90000000' }),
      makeMovie(3, { Name: 'Hit', 'Box Office Revenue': '9000000', Budget: '1000000' }),
    ]);
    await page.goto('/stats?tab=boxoffice');
    await waitForStats(page);
    const title = 'Biggest Flops (Revenue − Budget)';
    const canvas = chartCanvas(page, title);
    await expect(canvas).toBeVisible();
    // Largest loss first: bar 0 is Huge Loss.
    await clickChartElement(page, title, 0);
    await expect(page.getByRole('dialog')).toContainText('Huge Loss');
  });

  test('Biggest Flops says so when nothing lost money', async ({ page }) => {
    await mockMovies(page, [makeMovie(1), makeMovie(2)]);
    await page.goto('/stats?tab=boxoffice');
    await waitForStats(page);
    await expect(statsChartCard(page, 'Biggest Flops (Revenue − Budget)')).toBeVisible();
    await expect(activeTabPane(page).getByText('No movie in scope lost money.')).toBeVisible();
    await expect(chartCanvas(page, 'Biggest Flops (Revenue − Budget)')).toHaveCount(0);
  });

  test('Budget vs Revenue draws its guide lines, and a row opens its film', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Cheap Hit', Budget: '1000000', 'Box Office Revenue': '50000000' }),
      makeMovie(2, { Name: 'Costly Flop', Budget: '80000000', 'Box Office Revenue': '2000000' }),
    ]);
    await recordCanvasText(page);
    await page.goto('/stats?tab=boxoffice');
    await waitForStats(page);
    const title = 'Budget vs Revenue';
    const canvas = chartCanvas(page, title);
    await expect(canvas).toBeVisible();
    await canvas.scrollIntoViewIfNeeded();
    await expect.poll(() => canvasTexts(canvas)).toContain('Break-even');
    expect(await canvasTexts(canvas)).toContain('2.5× budget');
    await statsChartCard(page, title).getByRole('button', { name: 'Show data' }).click();
    await chartDataTable(page, title).getByRole('button', { name: 'Costly Flop', exact: true }).click();
    await expect(page.getByRole('dialog')).toContainText('Costly Flop');
  });

  test('median revenue by genre lists the mean and the films beside the median', async ({ page }) => {
    await mockMovies(page, [10, 20, 30, 2000].map((m, i) => makeMovie(i + 1, { Genres: 'Drama', 'Box Office Revenue': String(m * 1_000_000) })));
    await page.goto('/stats?tab=boxoffice');
    await waitForStats(page);
    const title = 'Median Box Office Revenue by Genre (Top 15)';
    await statsChartCard(page, title).getByRole('button', { name: 'Show data' }).click();
    const table = chartDataTable(page, title);
    await expect(table.getByRole('columnheader')).toHaveText(['Category', 'Median Box Office Revenue', 'Mean', 'Films']);
    await expect(table.getByRole('row').filter({ hasText: 'Drama' })).toContainText('$25.0M');
    await expect(table.getByRole('row').filter({ hasText: 'Drama' })).toContainText('$515.0M');
  });

  test('a director × actor pair opens the films they made together', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Director: 'Rohit Shetty', 'Actors/Actresses': 'Ajay Devgn, Kajol' }),
      makeMovie(2, { Director: 'Rohit Shetty', 'Actors/Actresses': 'Ajay Devgn' }),
      makeMovie(3, { Director: 'Rohit Shetty', 'Actors/Actresses': 'Someone Else' }),
      makeMovie(4, { Director: 'Other Director', 'Actors/Actresses': 'Ajay Devgn' }),
    ]);
    await page.goto('/stats?tab=people');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Frequent Director × Actor Pairs');
    await expect(canvas).toBeVisible();
    await clickChartElement(page, 'Frequent Director × Actor Pairs', 0);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Rohit Shetty')).toBeVisible();
    await expect(filterChip(page, 'Ajay Devgn')).toBeVisible();
    await expectTotal(page, 2);
  });
});

test.describe('Stats Overview', () => {
  const metricValue = (page: Page, label: string) =>
    activeTabPane(page).getByText(label, { exact: true }).locator('xpath=preceding-sibling::*[1]');

  test('the summary describes a catalogue: Total runtime, nothing "Watched"', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Runtime: '120' }), makeMovie(2, { Runtime: '60' })]);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    const pane = activeTabPane(page);
    await expect(pane.getByText('Total runtime', { exact: true })).toBeVisible();
    await expect(metricValue(page, 'Minutes')).toHaveText('180 mins');
    await expect(metricValue(page, 'Hours')).toHaveText('3 hrs');
    await expect(pane.getByText(/Watched/)).toHaveCount(0);
  });

  test('numbers are final on first paint and a scope change shows the new value directly', async ({ page }) => {
    // No reduced motion here. A paused clock would freeze any count-up at 0 (see the Reduced motion
    // suite for why Stats loads once before the clock is paused).
    await mockMovies(page, Array.from({ length: 12 }, (_, i) => makeMovie(i + 1)));
    await page.clock.install();
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    const nav = page.getByRole('navigation', { name: 'Main' });
    await nav.getByRole('link', { name: 'Dashboard', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await page.clock.pauseAt(Date.now() + 60_000);
    await nav.getByRole('link', { name: 'Stats', exact: true }).click();
    await expect(metricValue(page, 'Total Movies')).toHaveText('12');
    await expect(metricValue(page, 'Longest Runtime')).toHaveText('102 mins');

    await page.getByRole('slider').last().focus();
    await page.keyboard.press('ArrowLeft');
    await expect(metricValue(page, 'Total Movies')).toHaveText('11');
    await expect(metricValue(page, 'Longest Runtime')).toHaveText('101 mins');
  });

  test('with no known runtime the runtime values show "—"', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Runtime: '0' }), makeMovie(2, { Runtime: '' })]);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    for (const label of ['Average Runtime', 'Longest Runtime', 'Shortest Runtime', 'Minutes', 'Hours', 'Days', 'Years']) {
      await expect(metricValue(page, label), label).toHaveText('—');
    }
    await expect(activeTabPane(page).getByRole('button', { name: /^Longest Runtime,/ })).toHaveCount(0);
  });

  test('Longest Runtime opens its film; a shared Shortest Runtime opens Movies with those films', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Short A', Runtime: '80' }),
      makeMovie(2, { Name: 'Epic', Runtime: '238' }),
      makeMovie(3, { Name: 'Short B', Runtime: '80' }),
      makeMovie(4, { Name: 'Middle', Runtime: '120' }),
    ]);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    await activeTabPane(page).getByRole('button', { name: 'Longest Runtime, 238 mins' }).click();
    await expect(page.getByRole('dialog')).toContainText('Epic');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    await activeTabPane(page).getByRole('button', { name: 'Shortest Runtime, 80 mins' }).click();
    await expectMoviesPage(page);
    await waitForTable(page);
    await expectTotal(page, 2);
    await expect(page.locator('.ant-table-row', { hasText: 'Short A' })).toBeVisible();
    await expect(page.locator('.ant-table-row', { hasText: 'Short B' })).toBeVisible();
  });

  test('Earliest Release opens Movies for that year, within the Stats scope', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Genres: 'Drama', 'Release Year': '1954', 'Release Date': '1954-03-01' }),
      makeMovie(2, { Genres: 'Comedy', 'Release Year': '1954', 'Release Date': '1954-04-01' }),
      makeMovie(3, { Genres: 'Drama', 'Release Year': '1960', 'Release Date': '1960-03-01' }),
    ]);
    await page.goto('/stats?tab=overview&genre=Drama');
    await waitForStats(page);
    await activeTabPane(page).getByRole('button', { name: 'Earliest Release, 1954' }).click();
    await expectMoviesPage(page);
    await waitForTable(page);
    await expect(filterChip(page, 'Year: 1954–1954')).toBeVisible();
    await expect(filterChip(page, 'Genre: Drama')).toBeVisible();
    await expectTotal(page, 1);
  });
});

test.describe('Stats Explore tab', () => {
  const topTen = (page: Page) => activeTabPane(page).getByRole('list', { name: /^Top 10: / });
  const topNames = (page: Page) => topTen(page).getByRole('listitem').getByRole('button').allTextContents();

  test('a Top 10 name opens the movie drawer on Stats', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Best One', 'Vote Average': '9.0' }),
      makeMovie(2, { Name: 'Second', 'Vote Average': '7.0' }),
    ]);
    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    await expect(topTen(page).getByRole('listitem')).toHaveCount(2);
    await topTen(page).getByRole('button', { name: 'Best One' }).click();
    await expect(page.getByRole('dialog')).toContainText('Best One');
    await expect(page).toHaveURL(/\/stats\?tab=explore/);
  });

  test('a drawer drill-down from a scoped Stats page is not limited by the scope', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Early Work', Director: 'Shared Director', 'Vote Average': '9.0' }),
      makeMovie(6, { Name: 'Late Work', Director: 'Shared Director' }),
      makeMovie(2, { Director: 'Someone Else' }),
    ]);
    await page.goto('/stats?tab=explore&year=2001-2003');
    await waitForStats(page);
    await topTen(page).getByRole('button', { name: 'Early Work' }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByRole('button', { name: 'Shared Director', exact: true }).click();
    await expectMoviesPage(page);
    await waitForTable(page);
    await expect(filterChip(page, 'Director: Shared Director')).toBeVisible();
    await expect(filterChip(page, 'Year:')).toHaveCount(0);
    await expectTotal(page, 2);
  });

  test('Lowest Rated and Most Voted rank like with like, with formatted values', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Low', 'Vote Average': '3.25', 'Vote Count': '36110' }),
      makeMovie(2, { Name: 'Mid', 'Vote Average': '6.0', 'Vote Count': '200' }),
      makeMovie(3, { Name: 'Unrated', 'Vote Average': '0', 'Vote Count': '0' }),
      makeMovie(4, { Name: 'High', 'Vote Average': '8.0', 'Vote Count': '5000' }),
    ]);
    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    await chooseOption(page, 'Top 10 metric', 'Lowest Rated');
    await expect.poll(() => topNames(page)).toEqual(['Low', 'Mid', 'High']);
    await expect(topTen(page).getByText('3.3 / 10')).toBeVisible();

    await chooseOption(page, 'Top 10 metric', 'Most Voted');
    await expect.poll(() => topNames(page)).toEqual(['Low', 'High', 'Mid']);
    await expect(topTen(page).getByText('36,110 votes')).toBeVisible();
  });

  test('Most Recent leaves out a future-dated film', async ({ page }) => {
    const next = new Date().getFullYear() + 2;
    await mockMovies(page, [
      makeMovie(1, { Name: 'Announced', 'Release Year': String(next), 'Release Date': `${next}-05-01` }),
      makeMovie(2, { Name: 'Released' }),
    ]);
    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    await chooseOption(page, 'Top 10 metric', 'Most Recent');
    await expect.poll(() => topNames(page)).toEqual(['Released']);
  });

  test('the chosen ranking is kept after leaving Stats', async ({ page }) => {
    await mockMovies(page, [makeMovie(1), makeMovie(2)]);
    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    await chooseOption(page, 'Top 10 metric', 'Shortest Runtime');
    await page.getByRole('link', { name: 'Movies', exact: true }).click();
    await expectMoviesPage(page);
    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await waitForStats(page);
    await page.getByRole('tab', { name: /Explore/ }).click();
    await expect(topTen(page)).toHaveAccessibleName('Top 10: Shortest Runtime');
  });

  test('the heatmap: share tooltips, empty cells not clickable, a cell drills down to genre + decade', async ({ page }) => {
    test.slow(); // pointer sweeps over the canvas (two here) take most of the default 30 s
    // 1990s: Drama 2 (no Comedy); 2000s: Drama 1, Comedy 1.
    const rows = [
      makeMovie(1, { Genres: 'Drama', 'Release Year': '1995', 'Release Date': '1995-03-01' }),
      makeMovie(2, { Genres: 'Drama', 'Release Year': '1996', 'Release Date': '1996-03-01' }),
      makeMovie(3, { Genres: 'Drama', 'Release Year': '2005', 'Release Date': '2005-03-01' }),
      makeMovie(4, { Genres: 'Comedy', 'Release Year': '2006', 'Release Date': '2006-03-01' }),
    ];
    await mockMovies(page, rows);
    await recordCanvasText(page);
    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Decade × Genre');
    await expect.poll(() => canvasTexts(canvas)).toContain('1990s');
    const box = (await canvas.boundingBox())!;
    const column = async (label: string) => (await canvasTextX(canvas, label))! / box.width;

    // The 1990s Comedy cell is empty: one clickable cell in that column, two in the 2000s.
    expect(await pointerRuns(page, canvas, 'y', await column('1990s'))).toHaveLength(1);
    const cells = await pointerRuns(page, canvas, 'y', await column('2000s'));
    expect(cells).toHaveLength(2);

    // Tooltips follow the shown values.
    await page.mouse.move(cells[0].x, cells[0].y);
    await expect.poll(async () => (await canvasTexts(canvas)).some((t) => /^1 movie$/.test(t))).toBe(true);
    await activeTabPane(page).getByText('% of decade').click();
    await page.mouse.move(cells[1].x, cells[1].y);
    await page.mouse.move(cells[0].x, cells[0].y);
    await expect.poll(async () => (await canvasTexts(canvas)).some((t) => t.startsWith('50% of the 2000s'))).toBe(true);

    await page.mouse.click(cells[0].x, cells[0].y);
    await expectMoviesPage(page);
    await waitForTable(page);
    // Movies clamps the decade to the data (the latest release is 2006), like any drill-down range.
    await expect(filterChip(page, 'Year: 2000–2006')).toBeVisible();
    await expect(filterChip(page, 'Genre:')).toHaveCount(1);
    await expectTotal(page, 1);
  });
});

test.describe('Stats scope', () => {
  /**
   * Years 2001–2008. Genres: Drama 4 (two also Comedy), Horror 3, one Comedy-only film, so within
   * "Drama or Horror" the Explore genre bars are Drama 4, Horror 3, Comedy 2, top to bottom.
   */
  const rows = [
    makeMovie(1, { Genres: 'Drama, Comedy' }),
    makeMovie(2, { Genres: 'Drama, Comedy' }),
    makeMovie(3, { Genres: 'Drama' }),
    makeMovie(4, { Genres: 'Drama' }),
    makeMovie(5, { Genres: 'Horror' }),
    makeMovie(6, { Genres: 'Horror' }),
    makeMovie(7, { Genres: 'Horror' }),
    makeMovie(8, { Genres: 'Comedy' }),
  ];
  const historyLength = (page: Page) => page.evaluate(() => history.length);
  const genreBars = (page: Page) => pointerRuns(page, chartCanvas(page, 'Genre Distribution (Top 20)'), 'y', 0.3);

  test.beforeEach(async ({ page }) => {
    await mockMovies(page, rows);
  });

  test('committing the year range writes year= without a history entry', async ({ page }) => {
    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    const before = await historyLength(page);
    await page.getByRole('slider').first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveURL('/stats?tab=ratings&year=2002-2008');
    await expect(page.getByText('2002 – 2008 · 7 movies')).toBeVisible();
    expect(await historyLength(page)).toBe(before);
  });

  test('Back after a drill-down restores the scope', async ({ page }) => {
    // 2001–2007: Drama 4, Horror 3, Comedy 2, so the top bar is Drama.
    await page.goto('/stats?tab=explore&year=2001-2007');
    await waitForStats(page);
    await expect(page.getByText('2001 – 2007 · 7 movies')).toBeVisible();
    const [drama] = await genreBars(page);
    await page.mouse.click(drama.x, drama.y);
    await expectMoviesPage(page);
    await waitForTable(page);
    await expect(filterChip(page, 'Year: 2001–2007')).toBeVisible();
    await expectTotal(page, 4);

    await page.goBack();
    await expect(page).toHaveURL('/stats?tab=explore&year=2001-2007');
    await expect(page.getByText('2001 – 2007 · 7 movies')).toBeVisible();
    await expect(page.getByRole('tab', { name: /Explore/, selected: true })).toBeVisible();
  });

  test('a scoped address survives a reload', async ({ page }) => {
    await page.goto('/stats?tab=people&year=2002-2005&genre=Drama');
    await waitForStats(page);
    await expect(page.getByText('2002 – 2005 · 3 movies')).toBeVisible();
    await expect(filterChip(page, 'Genre: Drama')).toBeVisible();
    await page.reload();
    await waitForStats(page);
    await expect(page).toHaveURL('/stats?tab=people&genre=Drama&year=2002-2005');
    await expect(page.getByText('2002 – 2005 · 3 movies')).toBeVisible();
  });

  test('an invalid year is ignored and the rest of the scope applies', async ({ page }) => {
    await page.goto('/stats?tab=overview&year=banana&genre=Drama&sort=vote-desc&movie=900001');
    await waitForStats(page);
    await expect(page).toHaveURL('/stats?tab=overview&genre=Drama');
    await expect(page.getByText('2001 – 2008 · 4 movies')).toBeVisible();
    await expect(filterChip(page, 'Genre: Drama')).toBeVisible();
  });

  test('a range outside the data is dropped from the address', async ({ page }) => {
    await page.goto('/stats?tab=overview&year=1800-1850');
    await waitForStats(page);
    await expect(page).toHaveURL('/stats?tab=overview');
    await expect(page.getByText('2001 – 2008 · 8 movies')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reset', exact: true })).toHaveCount(0);
  });

  test('Movies opens Stats for exactly its filtered movies', async ({ page }) => {
    await page.goto('/movies');
    await waitForTable(page);
    await expect(page.getByRole('button', { name: /^Stats for these/ })).toHaveCount(0);

    await page.goto('/movies?genre=Horror');
    await waitForTable(page);
    await page.getByRole('button', { name: 'Stats for these 3 movies' }).click();
    await expect(page).toHaveURL('/stats?tab=overview&genre=Horror');
    await waitForStats(page);
    await expect(page.getByText('2001 – 2008 · 3 movies')).toBeVisible();
    await expect(filterChip(page, 'Genre: Horror')).toBeVisible();
    await page.goBack();
    await expectMoviesPage(page);
  });

  test('removing a chip updates the charts and the address', async ({ page }) => {
    await page.goto('/stats?tab=overview&genre=Drama&genre=Comedy&all=genre');
    await waitForStats(page);
    await expect(page.getByText('2001 – 2008 · 2 movies')).toBeVisible();
    await page.getByRole('button', { name: 'Remove Genre (all of): Comedy' }).click();
    // One value left: its "all" mode stays (as on Movies) and matches the same movies as "any".
    await expect(page).toHaveURL('/stats?tab=overview&genre=Drama&all=genre');
    await expect(page.getByText('2001 – 2008 · 4 movies')).toBeVisible();

    await page.getByRole('button', { name: 'Clear all' }).click();
    await expect(page).toHaveURL('/stats?tab=overview');
    await expect(page.getByRole('list', { name: 'Active filters' })).toHaveCount(0);
  });

  test('the count opens Movies with the same scope', async ({ page }) => {
    await page.goto('/stats?tab=overview&year=2002-2005&genre=Drama');
    await waitForStats(page);
    await page.getByRole('link', { name: '3 movies', exact: true }).click();
    await expectMoviesPage(page);
    await waitForTable(page);
    await expectTotal(page, 3);
    await expect(filterChip(page, 'Genre: Drama')).toBeVisible();
    await expect(filterChip(page, 'Year: 2002–2005')).toBeVisible();
  });

  test('a drill-down Movies filters cannot express shows an alert and stays', async ({ page }) => {
    test.slow(); // pointer sweeps over the canvas (two here) take most of the default 30 s
    await page.goto('/stats?tab=explore&genre=Drama&genre=Horror');
    await waitForStats(page);
    await expect(page.getByText('2001 – 2008 · 7 movies')).toBeVisible();
    const bars = await genreBars(page);
    expect(bars).toHaveLength(3);
    await page.mouse.click(bars[2].x, bars[2].y);
    await expect(page.getByRole('alert')).toContainText("Comedy within Drama or Horror can't be opened as Movies filters");
    await expect(page).toHaveURL('/stats?tab=explore&genre=Drama&genre=Horror');

    // A value inside the scope opens Movies with that value only. The alert may have moved the
    // chart, so find the bars again. The sweep's first sample can still read the pointer cursor left
    // by the last click (a phantom run), so take the last three runs (Drama, Horror, Comedy), and click
    // inside the bar rather than on its edge pixel.
    const [drama] = (await genreBars(page)).slice(-3);
    await page.mouse.click(drama.x, drama.y + 8);
    await expectMoviesPage(page);
    await waitForTable(page);
    await expect(filterChip(page, 'Genre: Drama')).toBeVisible();
    await expect(filterChip(page, 'Genre: Horror')).toHaveCount(0);
    await expectTotal(page, 4);
  });

  test('a scope with no movies shows an empty state, and its chip can still be removed', async ({ page }) => {
    await page.goto('/stats?tab=explore&genre=Western');
    await expect(page.getByText('No movies match this scope')).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(0);
    await expect(page.getByRole('slider')).toHaveCount(2);
    await page.getByRole('button', { name: 'Remove Genre: Western' }).click();
    await expect(page.getByRole('tab', { name: /Explore/, selected: true })).toBeVisible();
    await expect(page).toHaveURL('/stats?tab=explore');
  });
});
