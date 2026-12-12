import {
  test,
  expect,
  searchBox,
  activeTabPane,
  filterChip,
  waitForTable,
  waitForStats,
  openFiltersDrawer,
  closeFiltersDrawer,
  chartCanvas,
  dashboardChartCanvas,
  chartElementPoint,
  clickChartElement,
  FILTERS_STORAGE_KEY,
  fetchMovies,
  expectMoviesPage,
  expectTotal,
  makeMovie,
  mockMovies,
  yearSpan,
  SINGLE_YEAR_SKIP,
  yearRows,
} from './helpers';
import { recordCanvasText, canvasTexts, isPointerAt, pointerRuns, clickVerticalBar, firstPaintedX, tallestBucket } from './canvas';
import { RATING_BUCKETS, VOTE_BUCKETS } from '../src/utils/chartBuckets';

test.describe('Chart readability', () => {
  test('Top 50 Longest Films names every film; a long name is shortened on the axis and whole in the tooltip', async ({ page }) => {
    const LONG = 'The Remarkably Long Title of a Small Film'.slice(0, 40);
    const shortened = `${Array.from(LONG).slice(0, 27).join('').trimEnd()}…`;
    // Runtimes 101…150: the long-named film is the longest, so it is bar 0.
    await mockMovies(page, Array.from({ length: 50 }, (_, k) => makeMovie(k + 1, {
      Name: k === 49 ? LONG : `Film ${k + 1}`, Runtime: String(101 + k),
    })));
    await recordCanvasText(page);
    await page.goto('/stats?tab=runtime');
    await waitForStats(page);
    const title = 'Top 50 Longest Films';
    const canvas = chartCanvas(page, title);
    await canvas.scrollIntoViewIfNeeded();
    await expect.poll(async () => {
      const texts = await canvasTexts(canvas);
      return Array.from({ length: 49 }, (_, k) => `Film ${k + 1}`).every((n) => texts.includes(n)) && texts.includes(shortened);
    }).toBe(true);
    expect(await canvasTexts(canvas)).not.toContain(LONG);

    // The card is taller than the viewport: bring its top (bar 0) below the sticky header.
    await canvas.evaluate((c) => { c.scrollIntoView({ block: 'start' }); window.scrollBy(0, -160); });
    const point = await chartElementPoint(page, title, 0);
    await page.mouse.move(point.x, point.y);
    await expect.poll(() => canvasTexts(canvas)).toContain(LONG);
  });

  // B319: one film a year used to tick 0.2 … 1.0, and a flat line started above zero.
  test('count axes start at zero and tick whole numbers only', async ({ page }) => {
    await mockMovies(page, Array.from({ length: 5 }, (_, k) => makeMovie(k + 1, { 'Release Year': String(2001 + k), Language: 'en' })));
    await recordCanvasText(page);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    for (const title of ['Movies Released per Year', 'Movies by Language']) {
      const canvas = chartCanvas(page, title);
      await canvas.scrollIntoViewIfNeeded();
      await expect.poll(() => canvasTexts(canvas), title).toContain('0');
      const texts = await canvasTexts(canvas);
      expect(texts.filter((t) => /^\d+\.\d+$/.test(t)), `${title}: fractional ticks`).toEqual([]);
    }
  });

  test('a doughnut tooltip and its data table give each segment\'s share', async ({ page }) => {
    // Drama 3 of 5 (60%), Comedy and Action 1 each (20%).
    await mockMovies(page, [
      makeMovie(1, { Genres: 'Drama' }), makeMovie(2, { Genres: 'Drama' }), makeMovie(3, { Genres: 'Drama' }),
      makeMovie(4, { Genres: 'Comedy' }), makeMovie(5, { Genres: 'Action' }),
    ]);
    await recordCanvasText(page);
    await page.goto('/');
    const title = 'Genre Breakdown (Top 7)';
    const canvas = page.getByRole('img', { name: title, exact: true });
    await canvas.scrollIntoViewIfNeeded();
    const point = await chartElementPoint(page, title, 0);
    await page.mouse.move(point.x, point.y);
    await expect.poll(() => canvasTexts(canvas)).toContain('Drama: 3 (60%)');

    const cardWithToggle = page.locator('div').filter({ has: canvas })
      .filter({ has: page.getByRole('button', { name: 'Show data' }) }).last();
    await cardWithToggle.getByRole('button', { name: 'Show data' }).click();
    const table = page.getByRole('table', { name: title });
    await expect(table.getByRole('columnheader', { name: 'Share' })).toBeVisible();
    await expect(table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Drama', exact: true }) })).toContainText('60%');
  });

  test('heatmap: an empty cell has no fill, and the key follows the mode', async ({ page }) => {
    // 1990s: Drama 3, Comedy 1; 2000s: Comedy 1. Points are decade-major, genres by count (Drama, Comedy).
    const at = (i: number, genre: string, year: number) =>
      makeMovie(i, { Genres: genre, 'Release Year': String(year), 'Release Date': `${year}-01-15` });
    await mockMovies(page, [at(1, 'Drama', 1991), at(2, 'Drama', 1992), at(3, 'Drama', 1993), at(4, 'Comedy', 1994), at(5, 'Comedy', 2001)]);
    await page.goto('/stats?tab=explore');
    await waitForStats(page);
    await expect(chartCanvas(page, 'Decade × Genre')).toBeVisible();
    const fills = () => page.evaluate(() => {
      const chart = (window as unknown as { __charts?: Record<string, Array<{ getDatasetMeta(i: number): { data: Array<{ options: { backgroundColor: unknown } }> } }>> })
        .__charts?.['Decade × Genre']?.[0];
      return chart ? chart.getDatasetMeta(0).data.map((e) => String(e.options.backgroundColor)) : [];
    });
    await expect.poll(fills).toHaveLength(4);
    const [drama90s, comedy90s, drama00s, comedy00s] = await fills();
    expect(drama90s).not.toBe('transparent');
    expect(comedy00s).not.toBe('transparent');
    expect(comedy90s).not.toBe('transparent');
    expect(drama00s).toBe('transparent');

    const key = activeTabPane(page).locator('.heatmap-key');
    await expect(key).toContainText('1 movie');
    await expect(key).toContainText('3 movies');
    await expect(key).toContainText('Empty: no movies');
    await activeTabPane(page).getByText('% of decade', { exact: true }).click();
    await expect(key).toContainText('25%');
    await expect(key).toContainText('100%');
    await expect(key).not.toContainText('3 movies');
  });
});

// ── Drill-down consistency ─────────────────────────────────────────────────
// Bars live on a <canvas>, so there's no DOM element to click. The chart wrappers set
// cursor: pointer only over a clickable element, so we aim at the expected bar slot and
// confirm with the cursor before clicking. Expected counts come from the API, so these
// tests hold for any dataset (the CI template or a real CSV).

test.describe('Drill-down consistency', () => {
  test('Dashboard rating bar opens exactly the movies it counted', async ({ page }) => {
    const movies = await fetchMovies(page);
    const { counts, index } = tallestBucket(movies, RATING_BUCKETS);
    await page.goto('/');
    const canvas = dashboardChartCanvas(page, 'Rating Distribution');
    await expect(canvas).toBeVisible();
    await clickVerticalBar(page, canvas, index, RATING_BUCKETS.length);
    await expectMoviesPage(page);
    await waitForTable(page);
    await expectTotal(page, counts[index]);
    const voteChip = filterChip(page, 'Vote:');
    await expect(voteChip).toBeVisible();
    // Opening the filters drawer must not rewrite the off-step range (e.g. 3.999 → 4.0).
    const chipText = await voteChip.innerText();
    await openFiltersDrawer(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('.ant-drawer-open')).toHaveCount(0);
    await expect(voteChip).toHaveText(chipText);
    await expectTotal(page, counts[index]);
  });

  test('moving one vote handle after a drill-down keeps the other bound exact', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { 'Vote Average': '2.5' }),
      makeMovie(2, { 'Vote Average': '3.0' }),
      makeMovie(3, { 'Vote Average': '3.5' }),
      makeMovie(4, { Name: 'Rated Four', 'Vote Average': '4.0' }),
      makeMovie(5, { 'Vote Average': '7.0' }),
    ]);
    await page.goto('/');
    await clickChartElement(page, 'Rating Distribution', 1); // "2–4"
    await expectMoviesPage(page);
    await waitForTable(page);
    await expectTotal(page, 3);

    await openFiltersDrawer(page);
    const lowerVote = page.locator('.ant-drawer-body .ant-slider').nth(1).locator('.ant-slider-handle').first();
    await lowerVote.focus();
    await page.keyboard.press('ArrowRight');
    await closeFiltersDrawer(page);
    // The untouched upper bound stays 3.999 (not the slider's 0.1-step 4.0), so 4.0 stays out.
    await expect(filterChip(page, 'Vote:')).toContainText('Vote: 2.1–3.999');
    await expectTotal(page, 3);
    await expect(page.locator('.ant-table-row', { hasText: 'Rated Four' })).toHaveCount(0);
  });

  test('chart registry: the pointer shows exactly on a bar, and its click drills down with its count', async ({ page }) => {
    // RATING_BUCKETS: "2–4" holds 3 films, "4–6" one, so bar 2 is a third of bar 1's height.
    await mockMovies(page, [
      makeMovie(1, { 'Vote Average': '2.5' }),
      makeMovie(2, { 'Vote Average': '3.0' }),
      makeMovie(3, { 'Vote Average': '3.5' }),
      makeMovie(4, { 'Vote Average': '4.0' }),
      makeMovie(5, { 'Vote Average': '7.0' }),
    ]);
    await page.goto('/');
    const canvas = dashboardChartCanvas(page, 'Rating Distribution');
    await expect(canvas).toBeVisible();
    await canvas.scrollIntoViewIfNeeded();
    const tall = await chartElementPoint(page, 'Rating Distribution', 1);
    const short = await chartElementPoint(page, 'Rating Distribution', 2);
    expect(await isPointerAt(page, canvas, short.x, short.y)).toBe(true);
    // Above the short bar (at the tall bar's mid-height): inside the plot, outside every bar.
    expect(await isPointerAt(page, canvas, short.x, tall.y)).toBe(false);
    await clickChartElement(page, 'Rating Distribution', 2); // "4–6"
    await expectMoviesPage(page);
    await waitForTable(page);
    await expectTotal(page, 1);
  });

  test('Stats drill-down carries the Release Year Range scope', async ({ page }) => {
    const movies = await fetchMovies(page);
    const span = yearSpan(movies);
    test.skip(!span || span.yearMin === span.yearMax, SINGLE_YEAR_SKIP);
    const { yearMin, yearMax } = span!;

    await page.goto('/stats?tab=ratings');
    await waitForStats(page);
    // Narrow the global year range by one year from the bottom.
    const lowerHandle = page.getByRole('slider').first();
    await lowerHandle.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText(new RegExp(`^${yearMin + 1} – ${yearMax} · `))).toBeVisible();

    const scoped = movies.filter((m) => {
      const y = parseInt(m['Release Year'], 10);
      return !isNaN(y) && y >= yearMin + 1 && y <= yearMax;
    });
    const { counts, index } = tallestBucket(scoped, VOTE_BUCKETS);
    const canvas = chartCanvas(page, 'Vote Average Distribution');
    await clickVerticalBar(page, canvas, index, VOTE_BUCKETS.length);

    await expectMoviesPage(page);
    await waitForTable(page);
    await expect(filterChip(page, `Year: ${yearMin + 1}–${yearMax}`)).toBeVisible();
    await expect(filterChip(page, 'Vote:')).toBeVisible();
    await expectTotal(page, counts[index]);
  });

  test('a drill-down never renders the filters saved earlier in the session', async ({ page }) => {
    const saved = 'zz-saved-search-no-match';
    await page.addInitScript(([key, text]) => {
      sessionStorage.setItem(key, JSON.stringify({ search: text }));
      const w = window as unknown as { __sawSaved: boolean };
      w.__sawSaved = false;
      // Read the mutation records, not the live DOM: the saved filters may be replaced within the
      // same task, before this callback runs, so only the records still show what was rendered.
      const has = (v: string | null | undefined) => !!v && v.includes(text);
      new MutationObserver((records) => {
        if (location.pathname !== '/movies') return;
        for (const r of records) {
          const added = [...r.addedNodes].some((n) => has(n.textContent)
            || (n instanceof Element && [...n.querySelectorAll('input')].some((i) => has(i.value) || has(i.getAttribute('value')))));
          if (added || has(r.oldValue) || (r.type === 'characterData' && has(r.target.textContent))) w.__sawSaved = true;
        }
      }).observe(document, {
        subtree: true, childList: true, characterData: true, characterDataOldValue: true,
        attributes: true, attributeFilter: ['value'], attributeOldValue: true,
      });
    }, [FILTERS_STORAGE_KEY, saved]);

    const movies = await fetchMovies(page);
    const { counts, index } = tallestBucket(movies, RATING_BUCKETS);
    await page.goto('/');
    const canvas = dashboardChartCanvas(page, 'Rating Distribution');
    await expect(canvas).toBeVisible();
    await clickVerticalBar(page, canvas, index, RATING_BUCKETS.length);
    await expectMoviesPage(page);
    await waitForTable(page);
    await expectTotal(page, counts[index]);
    await expect(searchBox(page)).toHaveValue('');
    expect(await page.evaluate(() => (window as unknown as { __sawSaved: boolean }).__sawSaved)).toBe(false);
  });

  test('a decade drill-down past the data is clamped like a restored range', async ({ page }) => {
    const rows = Array.from({ length: 10 }, (_, i) =>
      makeMovie(i + 1, { 'Release Year': String(2015 + i), 'Release Date': `${2015 + i}-01-15` }));
    await mockMovies(page, rows);
    await page.goto('/stats?tab=runtime');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Avg Runtime by Decade');
    await clickVerticalBar(page, canvas, 1, 2); // bars: 2010s, 2020s
    await expectMoviesPage(page);
    await waitForTable(page);
    await expect(filterChip(page, 'Year: 2020–2024')).toBeVisible();
    await expectTotal(page, 5);
  });

  /** Rated movies with these runtimes, so each runtime bucket that has one gets a bar. */
  const runtimeRows = (runtimes: number[]) => runtimes.map((r, i) => makeMovie(i + 1, { Runtime: String(r), 'Vote Average': '7.0' }));

  test('a 90-minute movie is in the 90–120 bar, not 60–90', async ({ page }) => {
    // A pointer sweep (one probe per 8 px, two frames each) plus two page visits: under a loaded
    // parallel run it overran the 30 s default.
    test.slow();
    await mockMovies(page, runtimeRows([75, 90, 100]));
    await page.goto('/stats?tab=runtime');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Avg Vote by Runtime Length');
    await expect(canvas).toBeVisible();
    // Bars top to bottom: 60–90 (75 min), 90–120 (90 and 100 min).
    const bars = await pointerRuns(page, canvas, 'y', 0.6, { step: 8 });
    expect(bars).toHaveLength(2);
    await page.mouse.click(bars[0].x, bars[0].y);
    await expectMoviesPage(page);
    // The lower bound is clamped to the data's shortest runtime (75); the upper bound shows 90 is out.
    await expect(filterChip(page, 'Runtime: 75–89m')).toBeVisible();
    await expectTotal(page, 1);

    await page.goBack();
    await waitForStats(page);
    await expect(canvas).toBeVisible();
    // Same data and layout, so the second bar comes back where the sweep found it. The chart is redrawn
    // on the way back (bars grow in from the axis while it animates), so poll that point until the bar
    // answers rather than checking once; a re-sweep is too slow to poll under a loaded run.
    await canvas.scrollIntoViewIfNeeded();
    await expect.poll(() => isPointerAt(page, canvas, bars[1].x, bars[1].y)).toBe(true);
    await page.mouse.click(bars[1].x, bars[1].y);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Runtime: 90–100m')).toBeVisible(); // upper bound clamped to the longest runtime
    await expectTotal(page, 2);
  });

  test('the "> 180 min" bar lists every longer movie with a range the slider can show', async ({ page }) => {
    await mockMovies(page, runtimeRows([100, 200, 240]));
    await page.goto('/stats?tab=runtime');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Avg Vote by Runtime Length');
    await expect(canvas).toBeVisible();
    const bars = await pointerRuns(page, canvas, 'y', 0.6, { step: 8 });
    expect(bars).toHaveLength(2); // 90–120, > 180
    await page.mouse.click(bars[1].x, bars[1].y);
    await expectMoviesPage(page);
    await expect(filterChip(page, 'Runtime: 180–240m')).toBeVisible();
    await expectTotal(page, 2);
    await openFiltersDrawer(page);
    const handles = page.getByRole('slider', { name: /^Runtime (minimum|maximum)$/ });
    expect(await handles.evaluateAll((els) => els.map((el) => el.getAttribute('aria-valuenow')))).toEqual(['180', '240']);
  });

  test('a decade partly outside the Release Year Range lists only the years inside it', async ({ page }) => {
    await mockMovies(page, yearRows(2003, 2012));
    await page.goto('/stats?tab=runtime');
    await waitForStats(page);
    const lower = page.getByRole('slider').first();
    await lower.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText(/^2005 – 2012 · /)).toBeVisible();
    const canvas = chartCanvas(page, 'Avg Runtime by Decade');
    await clickVerticalBar(page, canvas, 0, 2); // bars: 2000s, 2010s
    await expectMoviesPage(page);
    await waitForTable(page);
    await expect(filterChip(page, 'Year: 2005–2009')).toBeVisible();
    await expectTotal(page, 5);
  });

  test('an "Unknown" bar has no pointer and doesn\'t navigate', async ({ page }) => {
    // Three movies with no language (the "Unknown" bar, first) and one English (clickable, second).
    await mockMovies(page, [
      ...[1, 2, 3].map((i) => makeMovie(i, { Language: '' })),
      makeMovie(4, { Language: 'en' }),
    ]);
    await page.goto('/stats?tab=overview');
    await waitForStats(page);
    const canvas = chartCanvas(page, 'Movies by Language');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    if (!box) throw new Error('language canvas not visible');
    const runs = await pointerRuns(page, canvas, 'x', 0.85, { step: 8 });
    expect(runs, 'only the English bar is clickable').toHaveLength(1);
    expect(runs[0].x).toBeGreaterThan(box.x + box.width / 2);
    // Click where the tall Unknown bar is actually drawn in the left half: Stats stays put.
    const now = await canvas.boundingBox(); // the sweep scrolled the chart into view
    const y = now!.y + now!.height * 0.85;
    const x = await firstPaintedX(canvas, y, box.x + box.width * 0.2, box.x + box.width / 2);
    expect(x, 'the Unknown bar is drawn in the left half').not.toBeNull();
    expect(await isPointerAt(page, canvas, x! + 6, y)).toBe(false);
    await page.mouse.click(x! + 6, y);
    await expect(page).toHaveURL('/stats?tab=overview');
  });

  test('unknown ?tab= falls back to Overview and fixes the URL', async ({ page }) => {
    await page.goto('/stats?tab=bogus');
    await waitForStats(page);
    await expect(page.getByRole('tab', { name: /Overview/, selected: true })).toBeVisible();
    await expect(page).toHaveURL('/stats?tab=overview');
  });
});
