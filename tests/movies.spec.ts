import type { Page, Locator } from '@playwright/test';
import {
  test,
  expect,
  type ApiMovie,
  searchBox,
  columnCells,
  filterChip,
  exportCsv,
  waitForTable,
  openFiltersDrawer,
  closeFiltersDrawer,
  codesByLanguageName,
  selectInDrawer,
  chooseOption,
  fetchMovies,
  movieTotal,
  expectTotal,
  makeMovie,
  mockMovies,
  searchMatchCount,
  paginationTotal,
  setPageSize,
  movieCards,
  expectFirstTwoOrdered,
} from './helpers';
import { splitNames } from '../src/utils/statsHelpers';

test.describe('Movies', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/movies');
    await waitForTable(page);
  });

  test('layout renders — header, sidebar, table', async ({ page }) => {
    await expect(page.locator('.ant-layout-sider')).toBeVisible();
    await expect(page.locator('.ant-layout-header')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Movies', exact: true })).toBeVisible();
    await expect(page.locator('.ant-table')).toBeVisible();
  });

  test('table/grid toggle switches view', async ({ page }) => {
    await expect(page.locator('.ant-table')).toBeVisible();
    await page.getByText('Grid', { exact: true }).click();
    await expect(page.locator('.ant-table')).not.toBeVisible();
    await expect(page.locator('.ant-card').first()).toBeVisible();
    await page.getByText('Table', { exact: true }).click();
    await expect(page.locator('.ant-table')).toBeVisible();
  });

  test('grid card click opens drawer with movie details', async ({ page }) => {
    await page.getByText('Grid', { exact: true }).click();
    await page.locator('.ant-card').first().click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('Movie ID')).toBeVisible();
  });

  test('movie count badge matches the catalogue size', async ({ page }) => {
    const movies = await fetchMovies(page);
    expect(movies.length).toBeGreaterThan(0);
    const badge = page.getByTitle(/movies in catalogue$/);
    await expect(badge).toBeVisible();
    const count = parseInt(((await badge.textContent()) ?? '').replace(/,/g, ''), 10);
    expect(count).toBe(movies.length);
  });

  test('search and filters button visible by default', async ({ page }) => {
    await expect(searchBox(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filters', exact: true })).toBeVisible();
  });

  test('filters button opens drawer with all filter groups', async ({ page }) => {
    await openFiltersDrawer(page);
    await expect(page.getByRole('combobox', { name: 'Language' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Genre' })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Director' })).toBeVisible();
  });

  test('search narrows table results', async ({ page }) => {
    const movies = await fetchMovies(page);
    // The movie whose name matches the fewest rows (among the first 100) — it lands on page 1.
    let target = movies[0];
    let expected = searchMatchCount(movies, target.Name);
    for (const m of movies.slice(1, 100)) {
      const n = searchMatchCount(movies, m.Name);
      if (n < expected) { target = m; expected = n; }
    }
    expect(expected, 'precondition: some movie name must not match every row').toBeLessThan(movies.length);

    await searchBox(page).fill(target.Name);
    await expectTotal(page, expected);
    await expect(page.locator('.ant-table-row .movie-name-button', { hasText: target.Name }).first()).toBeVisible();
  });

  test('a multi-word search matches each word in any field; quotes keep a phrase together', async ({ page }) => {
    const rows = [
      makeMovie(1, { Name: 'Inception', Director: 'Christopher Nolan', 'Release Year': '2010', Genres: 'Science Fiction' }),
      makeMovie(2, { Name: 'The Dark Knight', Director: 'Christopher Nolan', 'Release Year': '2008' }),
      makeMovie(3, { Name: 'Star Wars', 'Release Year': '1977' }),
      makeMovie(4, { Name: 'A Star Is Born', Genres: 'Wars, Drama', 'Release Year': '2018' }),
    ];
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);

    await searchBox(page).fill('nolan 2010');
    await expectTotal(page, searchMatchCount(rows, 'nolan 2010'));
    await expect(page.locator('.ant-table-row .movie-name-button', { hasText: 'Inception' })).toBeVisible();
    await expectTotal(page, 1);

    await searchBox(page).fill('star wars');
    await expectTotal(page, 2);
    await searchBox(page).fill('"star wars"');
    await expectTotal(page, 1);
    await expect(page.locator('.ant-table-row .movie-name-button', { hasText: 'Star Wars' })).toBeVisible();
  });

  test('the result count follows the search and filters, and the drawer button names it', async ({ page }) => {
    const rows = [
      makeMovie(1, { Genres: 'Drama' }),
      makeMovie(2, { Genres: 'Drama' }),
      makeMovie(3, { Genres: 'Comedy' }),
    ];
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);
    const count = page.getByRole('status').filter({ hasText: /movies?$/ });
    await expect(count).toHaveText('3 movies');

    await openFiltersDrawer(page);
    await expect(page.getByRole('button', { name: 'Show 3 movies' })).toBeVisible();
    await selectInDrawer(page, 'Genre', 'Comedy');
    await expect(page.getByRole('button', { name: 'Show 1 movie' })).toBeVisible();
    await page.getByRole('button', { name: 'Show 1 movie' }).click();
    await expect(page.locator('.ant-drawer-open')).toHaveCount(0);
    await expect(count).toHaveText('1 of 3 movies');

    await page.getByRole('button', { name: 'Remove Genre: Comedy' }).click();
    await searchBox(page).fill('Mock Movie 0');
    await expect(count).toHaveText('3 of 3 movies');
  });

  test('search with no match shows empty state', async ({ page }) => {
    await searchBox(page).fill('ZZZNOMATCH999QQQ');
    await expect(page.getByText('No movies match your filters')).toBeVisible();
    await expect(page.locator('.ant-table-row')).toHaveCount(0);
  });

  test('clear button appears when filtered and resets', async ({ page }) => {
    await searchBox(page).fill('action');

    const clearBtn = page.locator('button[title="Clear all filters"]');
    await expect(clearBtn).toBeVisible();

    await clearBtn.click();
    await expect(searchBox(page)).toHaveValue('');
    await expect(clearBtn).not.toBeVisible();
  });

  test('a filter chip is removed from the keyboard by its named button', async ({ page }) => {
    await searchBox(page).fill('action');
    const chip = filterChip(page, 'Search: action');
    await expect(chip).toBeVisible();
    const remove = page.getByRole('button', { name: 'Remove Search: action', exact: true });
    await remove.focus();
    await page.keyboard.press('Enter');
    await expect(chip).toHaveCount(0);
    await expect(searchBox(page)).toHaveValue('');
  });

  test('active filter shows dot indicator', async ({ page }) => {
    await searchBox(page).fill('a');
    await expect(page.locator('.ant-badge-dot')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Filters, active' })).toBeVisible();
  });

  test('language filter narrows to matching rows', async ({ page }) => {
    const movies = await fetchMovies(page);
    await openFiltersDrawer(page);
    const language = await selectInDrawer(page, 'Language');
    await closeFiltersDrawer(page);

    // The filter matches the code; the option shows the name. Count by code, and skip when the
    // name stands for several codes (B146), since the test can't tell which one was picked.
    const codes = codesByLanguageName(movies).get(language) ?? new Set<string>();
    test.skip(codes.size !== 1, `several language codes share the name "${language}" (B146)`);
    const [code] = codes;
    const expected = movies.filter((m) => m.Language === code).length;
    expect(expected, `precondition: "${language}" must not cover every movie`).toBeLessThan(movies.length);
    expect(expected).toBeGreaterThan(0);
    await expectTotal(page, expected);

    const cells = await (await columnCells(page, 'Language')).allInnerTexts();
    expect(cells.length).toBe(Math.min(expected, 10));
    for (const cell of cells) expect(cell).toBe(language);
  });

  test('genre filter narrows to matching rows', async ({ page }) => {
    const movies = await fetchMovies(page);
    await openFiltersDrawer(page);
    const genre = await selectInDrawer(page, 'Genre');
    await closeFiltersDrawer(page);

    const expected = movies.filter((m) => splitNames(m.Genres).includes(genre)).length;
    expect(expected, `precondition: "${genre}" must not cover every movie`).toBeLessThan(movies.length);
    expect(expected).toBeGreaterThan(0);
    await expectTotal(page, expected);

    // Genres is shown from the md breakpoint up — the desktop viewport.
    const cells = await (await columnCells(page, 'Genres')).allInnerTexts();
    expect(cells.length).toBe(Math.min(expected, 10));
    for (const cell of cells) expect(splitNames(cell)).toContain(genre);
  });

  test('row click opens drawer with movie details', async ({ page }) => {
    await page.locator('.ant-table-row').first().click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('🎬')).toBeVisible();
    await expect(drawer.getByText('Movie ID')).toBeVisible();
    await expect(drawer.getByText('Language')).toBeVisible();
    await expect(drawer.getByText('Director')).toBeVisible();
  });

  test('drawer closes on X button', async ({ page }) => {
    await page.locator('.ant-table-row').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.locator('.ant-drawer-close').click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
  });

  test('CSV export triggers download', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Export CSV/i }).click();
    const dl = await downloadPromise;
    expect(dl.suggestedFilename()).toMatch(/^movies-\d+\.csv$/); // no search/filter active
  });

  test('Export CSV button disabled when no results', async ({ page }) => {
    await searchBox(page).fill('ZZZNOMATCH999QQQ');
    await expect(page.getByRole('button', { name: /Export CSV/i })).toBeDisabled();
  });

  test('column sorting on Name column', async ({ page }) => {
    expect(await movieTotal(page), 'precondition: need two rows to compare').toBeGreaterThan(1);
    const nameHeader = page.locator('th.ant-table-cell').filter({ hasText: /^Name$/ });
    const names = page.locator('.ant-table-row .movie-name-button');

    await nameHeader.click();
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
    await expectFirstTwoOrdered(page, names, 1);
    const firstAsc = await names.first().textContent();

    // Second click reverses the sort
    await nameHeader.click();
    await expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
    await expectFirstTwoOrdered(page, names, -1);
    await expect(names.first()).not.toHaveText(firstAsc ?? '');
  });

  test('page size changer works', async ({ page }) => {
    const total = await movieTotal(page);
    await setPageSize(page, 5);
    const shown = Math.min(5, total);
    await expect(page.locator('.ant-table-row')).toHaveCount(shown);
    await expect(paginationTotal(page)).toHaveText(`1–${shown} of ${total} movies`);
  });

  test('filters drawer opens and closes', async ({ page }) => {
    await openFiltersDrawer(page);
    await closeFiltersDrawer(page);
    await expect(page.getByRole('combobox', { name: 'Language' })).not.toBeVisible();
  });
});

test.describe('Movies view and page size are remembered', () => {
  test('a chosen grid view and a table page size survive a reload', async ({ page }) => {
    await mockMovies(page, Array.from({ length: 30 }, (_, i) => makeMovie(i + 1)));
    await page.goto('/movies');
    await waitForTable(page);
    await setPageSize(page, 20);
    await expect(page.locator('.ant-table-row')).toHaveCount(20);
    await page.reload();
    await waitForTable(page);
    await expect(page.locator('.ant-table-row')).toHaveCount(20);

    await page.getByText('Grid', { exact: true }).click();
    await expect(movieCards(page).first()).toBeVisible();
    await page.goto('/');
    await page.goto('/movies');
    await expect(movieCards(page).first()).toBeVisible();
    await expect(page.locator('.ant-table')).toHaveCount(0);
  });

  test('with storage blocked the view still switches', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
    });
    await page.goto('/movies');
    await waitForTable(page);
    await page.getByText('Grid', { exact: true }).click();
    await expect(movieCards(page).first()).toBeVisible();
  });
});

test.describe('Movies Grid View', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/movies');
    await waitForTable(page);
    await page.getByText('Grid', { exact: true }).click();
    await page.waitForSelector('.ant-card');
  });

  test('grid cards render a poster image (real or fallback)', async ({ page }) => {
    const img = page.locator('.ant-card').first().locator('img').first();
    await expect(img).toBeVisible();
    const src = await img.getAttribute('src');
    expect(src).toBeTruthy();
    await expect(img).toHaveAttribute('alt', /poster/);
  });

  test('grid card is keyboard-activatable with Enter', async ({ page }) => {
    const card = movieCards(page).first();
    await card.focus();
    await page.keyboard.press('Enter');
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText('Movie ID')).toBeVisible();
  });

  test('grid pagination page-size changer works', async ({ page }) => {
    const total = await movieTotal(page);
    await setPageSize(page, 24);
    const shown = Math.min(24, total);
    await expect(movieCards(page)).toHaveCount(shown);
    await expect(paginationTotal(page)).toHaveText(`1–${shown} of ${total} movies`);
  });
});

test.describe('Movies Grid Sort', () => {
  // Five rows whose name/year/rating/runtime orders all differ, so each sort has a distinct top two;
  // Foxtrot is unrated, has no runtime and no year: it must come last whichever way those sort.
  const rows: ApiMovie[] = [
    makeMovie(1, { Name: 'Delta', 'Release Year': '1999', 'Vote Average': '6.0', Runtime: '120' }),
    makeMovie(2, { Name: 'Alpha', 'Release Year': '2015', 'Vote Average': '4.5', Runtime: '95' }),
    makeMovie(3, { Name: 'Echo', 'Release Year': '2010', 'Vote Average': '8.9', Runtime: '80' }),
    makeMovie(4, { Name: 'Bravo', 'Release Year': '1985', 'Vote Average': '5.1', Runtime: '150' }),
    makeMovie(5, { Name: 'Charlie', 'Release Year': '2023', 'Vote Average': '7.2', Runtime: '101' }),
    makeMovie(6, { Name: 'Foxtrot', 'Release Year': '', 'Release Date': '', 'Vote Average': '0', Runtime: '0' }),
  ];
  // Field label, then the first two and the last card after picking it (its first direction) and after
  // reversing it.
  const cases: [field: string, first: [string, string, string], reversed: [string, string, string]][] = [
    ['Name', ['Alpha', 'Bravo', 'Foxtrot'], ['Foxtrot', 'Echo', 'Alpha']],
    ['Year', ['Charlie', 'Alpha', 'Foxtrot'], ['Bravo', 'Delta', 'Foxtrot']],
    ['Rating', ['Echo', 'Charlie', 'Foxtrot'], ['Alpha', 'Bravo', 'Foxtrot']],
    ['Runtime', ['Bravo', 'Delta', 'Foxtrot'], ['Echo', 'Alpha', 'Foxtrot']],
  ];

  const openGrid = async (page: Page) => {
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);
    await page.getByText('Grid', { exact: true }).click();
    const cards = movieCards(page);
    await expect(cards).toHaveCount(rows.length);
    return cards;
  };
  const expectOrder = async (cards: Locator, [first, second, last]: string[], what: string) => {
    await expect(cards.nth(0), what).toHaveAttribute('aria-label', `View details for ${first}`);
    await expect(cards.nth(1), what).toHaveAttribute('aria-label', `View details for ${second}`);
    await expect(cards.last(), what).toHaveAttribute('aria-label', `View details for ${last}`);
  };

  test('each field orders the cards both ways, unknown values last', async ({ page }) => {
    const cards = await openGrid(page);
    for (const [field, first, reversed] of cases) {
      await chooseOption(page, 'Sort by', field);
      await expectOrder(cards, first, field);
      await page.getByRole('button', { name: /^(Ascending|Descending)\. Sort/ }).click();
      await expectOrder(cards, reversed, `${field} reversed`);
    }
    await chooseOption(page, 'Sort by', 'Default order');
    await expectOrder(cards, ['Delta', 'Alpha', 'Foxtrot'], 'default');
    await expect(page.getByRole('button', { name: /^(Ascending|Descending)\. Sort/ })).toBeDisabled();
  });

  test('the table and the grid share the sort, and unrated films sort last in the table too', async ({ page }) => {
    const cards = await openGrid(page);
    await page.getByText('Table', { exact: true }).click();
    const voteHeader = page.locator('th.ant-table-cell').filter({ hasText: /^Vote Avg$/ });
    await voteHeader.click();
    await expect(voteHeader).toHaveAttribute('aria-sort', 'ascending');
    const names = page.locator('.ant-table-row .movie-name-button');
    await expect(names.first()).toHaveText('Alpha');
    await expect(names.last()).toHaveText('Foxtrot');
    await expect(page).toHaveURL(/[?&]sort=vote-asc(&|$)/);

    await page.getByText('Grid', { exact: true }).click();
    await expectOrder(cards, ['Alpha', 'Bravo', 'Foxtrot'], 'grid after the table sort');
    await expect(page.locator('.ant-select').filter({ has: page.getByRole('combobox', { name: 'Sort by' }) })).toContainText('Rating');
  });

  test('the sort survives a Stats round trip and a reload, and adds no history', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/');
    await page.getByRole('link', { name: 'Movies', exact: true }).click();
    await waitForTable(page);
    const runtimeHeader = page.locator('th.ant-table-cell').filter({ hasText: /^Runtime \(mins\)$/ });
    await runtimeHeader.click();
    await runtimeHeader.click();
    await expect(runtimeHeader).toHaveAttribute('aria-sort', 'descending');
    await expect(page).toHaveURL(/[?&]sort=runtime-desc(&|$)/);

    await page.getByRole('link', { name: 'Stats', exact: true }).click();
    await expect(page).toHaveURL(/\/stats/);
    await page.getByRole('link', { name: 'Movies', exact: true }).click();
    await expect(runtimeHeader).toHaveAttribute('aria-sort', 'descending');
    await expect(page).toHaveURL(/[?&]sort=runtime-desc(&|$)/);

    await page.reload();
    await expect(runtimeHeader).toHaveAttribute('aria-sort', 'descending');
    await expect(page.locator('.ant-table-row .movie-name-button').first()).toHaveText('Bravo');

    // History: Dashboard, Movies (sorted twice), Stats, Movies — the two sort clicks pushed nothing.
    await page.goBack();
    await expect(page).toHaveURL(/\/stats/);
    await page.goBack();
    await expect(page).toHaveURL(/\/movies\?sort=runtime-desc$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test('an invalid sort in the address is ignored, the filters still apply', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?sort=banana&director=Director%202');
    await waitForTable(page);
    await expect(page.locator('.ant-table-row')).toHaveCount(1);
    await expect(page.locator('th.ant-table-cell[aria-sort]')).toHaveCount(0);
    await expect(page).not.toHaveURL(/sort=/);
  });

  test('export follows the shared sort', async ({ page }) => {
    await openGrid(page);
    await chooseOption(page, 'Sort by', 'Rating');
    const csv = await exportCsv(page);
    const lines = csv.split(/\r?\n/).filter(Boolean);
    expect(lines[1]).toContain('Echo');
    expect(lines.at(-1)).toContain('Foxtrot');
  });
});

test.describe('Poster images', () => {
  // spec: dev-quality-gates | Catalogue with TMDB poster URLs
  test('a TMDB poster URL is answered by the local stub, not the network', async ({ page }) => {
    const name = 'Stubbed Poster';
    await mockMovies(page, [makeMovie(1, { Name: name, 'Poster URL': 'https://image.tmdb.org/t/p/w500/e2e-stub.jpg' })]);
    const poster = page.waitForResponse((res) => res.url().startsWith('https://image.tmdb.org/'));
    await page.goto('/movies');
    await waitForTable(page);
    await page.getByText('Grid', { exact: true }).click();
    const response = await poster;
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/png');
    // The stub is 1×1; the placeholder (shown if the request failed) is 200×300.
    const img = page.getByAltText(`${name} poster`);
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(1);
  });
});
