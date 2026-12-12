import type { Page } from '@playwright/test';
import {
  PREF_KEYS,
  test,
  expect,
  type ApiMovie,
  filterChip,
  searchResult,
  expectMoviesPage,
  makeMovie,
  mockMovies,
  movieCards,
  movieNameLink,
  searchBox,
  tabTo,
  waitForTable,
} from './helpers';

test.describe('Movie details drawer', () => {
  const openDetails = async (page: Page, name: string) => {
    await page.goto('/movies');
    await movieNameLink(page, name).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    return drawer;
  };

  test('shows the imported columns, keyword tags and validated links', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, {
        'Movie ID': '603', Name: 'The Matrix', 'Box Office Revenue': '0',
        Overview: 'A hacker learns the truth about his reality.', Tagline: 'Welcome to the Real World.',
        Writer: 'Lana Wachowski', 'Music Director': 'Don Davis', 'Keywords/Tags': 'simulation, hacker',
        Certification: 'A (IN)', 'Original Title': 'The Matrix', 'IMDb ID': 'tt0133093',
        'Trailer URL': 'https://www.youtube.com/watch?v=vKQi3bBA1y8',
      }),
    ]);
    const drawer = await openDetails(page, 'The Matrix');
    await expect(drawer).toContainText('A hacker learns the truth about his reality.');
    await expect(drawer).toContainText('Welcome to the Real World.');
    await expect(drawer).toContainText('Lana Wachowski');
    await expect(drawer).toContainText('Don Davis');
    await expect(drawer).toContainText('A (IN)');
    await expect(drawer.locator('.ant-tag').filter({ hasText: /^simulation$/ })).toBeVisible();
    await expect(drawer.locator('.ant-tag').filter({ hasText: /^hacker$/ })).toBeVisible();
    // Same as the name: not repeated.
    await expect(drawer.getByText('Original Title')).toHaveCount(0);
    // Revenue 0 is unknown for a single movie, never "$0".
    await expect(drawer.getByRole('row').filter({ hasText: 'Box Office Revenue' })).toContainText('Unknown');

    const links = {
      TMDB: 'https://www.themoviedb.org/movie/603',
      IMDb: 'https://www.imdb.com/title/tt0133093/',
      Trailer: 'https://www.youtube.com/watch?v=vKQi3bBA1y8',
    };
    for (const [label, href] of Object.entries(links)) {
      const link = drawer.getByRole('link', { name: `${label} (opens in a new tab)` });
      await expect(link).toHaveAttribute('href', href);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  test('a row without extended columns shows no empty rows, and a bad trailer gives no link', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Name: 'Plain Row', 'Trailer URL': 'javascript:alert(1)' })]);
    const drawer = await openDetails(page, 'Plain Row');
    for (const label of ['Story', 'Overview', 'Keywords', 'Writer', 'Other fields']) {
      await expect(drawer.getByText(label, { exact: true })).toHaveCount(0);
    }
    await expect(drawer.getByRole('link', { name: /Trailer/ })).toHaveCount(0);
    await expect(drawer.getByRole('link', { name: /TMDB/ })).toBeVisible();
  });

  test('a column no view reads is listed under Other fields', async ({ page }) => {
    await mockMovies(page, [makeMovie(1, { Name: 'Noted', Notes: 'Watched twice' })]);
    const drawer = await openDetails(page, 'Noted');
    await expect(drawer.getByText('Other fields', { exact: true })).toBeVisible();
    await expect(drawer.getByRole('row').filter({ hasText: 'Notes' })).toContainText('Watched twice');
  });
});

test.describe('Movie address and drawer browsing', () => {
  const rows: ApiMovie[] = [
    makeMovie(1, { Name: 'Low Rated', 'Vote Average': '5.0', Genres: 'Drama', Director: 'Christopher Nolan' }),
    makeMovie(2, { Name: 'Top Rated', 'Vote Average': '9.0', Genres: 'Drama' }),
    makeMovie(3, { Name: 'Mid Rated', 'Vote Average': '7.0', Genres: 'Comedy', Director: 'Christopher Nolan' }),
  ];
  const drawer = (page: Page) => page.getByRole('dialog');

  test('opening adds movie= to the address, Back closes the drawer and keeps the filters', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?genre=Drama');
    await movieNameLink(page, 'Top Rated').click();
    await expect(drawer(page)).toContainText('Top Rated');
    await expect(page).toHaveURL(new RegExp(`[?&]genre=Drama&movie=${rows[1]['Movie ID']}$`));
    await page.goBack();
    await expect(drawer(page)).toBeHidden();
    await expect(page).toHaveURL(/\/movies\?genre=Drama$/);
    await expect(filterChip(page, 'Drama')).toBeVisible();
  });

  test('a reload reopens the movie with its filters; closing it then removes the parameter', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?genre=Drama');
    await movieNameLink(page, 'Low Rated').click();
    await expect(drawer(page)).toContainText('Low Rated');
    await page.reload();
    await expect(drawer(page)).toContainText('Low Rated');
    await expect(filterChip(page, 'Drama')).toBeVisible();
    await page.locator('.ant-drawer-close').click();
    await expect(drawer(page)).toBeHidden();
    await expect(page).toHaveURL(/\/movies\?genre=Drama$/);
  });

  test('an id the catalogue lacks shows a notice and leaves the address', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?movie=999999999');
    await expect(page.getByRole('alert').filter({ hasText: 'Movie not found' })).toBeVisible();
    await expect(page).not.toHaveURL(/movie=/);
    await expect(drawer(page)).toHaveCount(0);
  });

  test('movie= alone restores the session filters', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?genre=Comedy');
    await expect(filterChip(page, 'Comedy')).toBeVisible();
    await page.goto(`/movies?movie=${rows[2]['Movie ID']}`);
    await expect(drawer(page)).toContainText('Mid Rated');
    await expect(filterChip(page, 'Comedy')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`genre=Comedy&movie=${rows[2]['Movie ID']}$`));
  });

  test('Ctrl-click on a name opens the movie in a new tab, not here', async ({ page, context }) => {
    await mockMovies(page, rows);
    await page.goto('/movies');
    const link = movieNameLink(page, 'Mid Rated');
    await expect(link).toHaveAttribute('href', `/movies?movie=${rows[2]['Movie ID']}`);
    const opened = context.waitForEvent('page');
    await link.click({ modifiers: ['ControlOrMeta'] });
    const tab = await opened;
    await tab.waitForLoadState();
    expect(tab.url()).toContain(`movie=${rows[2]['Movie ID']}`);
    await expect(drawer(page)).toHaveCount(0);
    await tab.close();
  });

  test('Previous/Next and the arrow keys step through the sorted list; one Back closes', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies?sort=vote-desc');
    await movieNameLink(page, 'Top Rated').click();
    const d = drawer(page);
    await expect(d).toContainText('1 of 3');
    await expect(d.getByRole('button', { name: 'Previous movie' })).toBeDisabled();
    await d.getByRole('button', { name: 'Next movie' }).click();
    await expect(d).toContainText('Mid Rated');
    await expect(d).toContainText('2 of 3');
    await page.keyboard.press('ArrowRight');
    await expect(d).toContainText('Low Rated');
    await expect(d).toContainText('3 of 3');
    await expect(d.getByRole('button', { name: 'Next movie' })).toBeDisabled();
    await page.keyboard.press('ArrowLeft');
    await expect(d).toContainText('Mid Rated');
    await page.goBack();
    await expect(d).toBeHidden();
    await expect(page).toHaveURL(/\/movies\?sort=vote-desc$/);
  });

  test('a director in the drawer opens that director\'s films', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies');
    await movieNameLink(page, 'Low Rated').click();
    await drawer(page).getByRole('button', { name: 'Christopher Nolan', exact: true }).click();
    await expect(drawer(page)).toBeHidden();
    await expect(filterChip(page, 'Christopher Nolan')).toBeVisible();
    await expect(page.locator('.ant-table-row')).toHaveCount(2);
    await expect(page).not.toHaveURL(/movie=/);
  });

  test('a genre in the Dashboard drawer opens Movies filtered, and Back returns', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/');
    await page.getByRole('list', { name: 'Recent releases' }).getByRole('button').first().click();
    const d = drawer(page);
    await expect(d).toBeVisible();
    // The Dashboard drawer has no list to step through.
    await expect(d.getByRole('button', { name: 'Next movie' })).toHaveCount(0);
    const genre = (await d.locator('.tag-drill-button').filter({ hasText: /^(Drama|Comedy)$/ }).first().textContent()) ?? '';
    await d.getByRole('button', { name: genre, exact: true }).click();
    await expectMoviesPage(page);
    await expect(filterChip(page, genre)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test('a row whose id the address cannot hold still opens, and a duplicate id opens its own row', async ({ page }) => {
    await mockMovies(page, [
      makeMovie(1, { Name: 'Spaced Id', 'Movie ID': 'a b' }),
      makeMovie(2, { Name: 'Dup First', 'Movie ID': '77' }),
      makeMovie(3, { Name: 'Dup Second', 'Movie ID': '77' }),
    ]);
    await page.goto('/movies');
    await movieNameLink(page, 'Spaced Id').click();
    await expect(drawer(page)).toContainText('Spaced Id');
    await expect(page).not.toHaveURL(/movie=/);
    await page.locator('.ant-drawer-close').click();
    await expect(drawer(page)).toBeHidden();
    await movieNameLink(page, 'Dup Second').click();
    await expect(drawer(page)).toContainText('Dup Second');
    await expect(page).not.toHaveURL(/movie=/);
  });

  test('closing after the search settled goes back to the list entry', async ({ page }) => {
    await mockMovies(page, rows);
    await page.goto('/movies');
    // Click a row inside the 300 ms debounce: the search lands while the drawer is open.
    await page.getByPlaceholder(/Search/).fill('Rated');
    await movieNameLink(page, 'Top Rated').click();
    await expect(page).toHaveURL(/q=Rated&.*movie=/);
    await page.locator('.ant-drawer-close').click();
    await expect(drawer(page)).toBeHidden();
    await expect(page).toHaveURL(/q=Rated$/);
    // Closing went back (no REPLACE), so the drawer's entry is still ahead.
    await page.goForward();
    await expect(drawer(page)).toContainText('Top Rated');
  });

  test('on a phone without a saved view, a link sorted by a table-hidden column keeps its sort', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await mockMovies(page, rows);
    await page.goto('/movies?sort=genres-asc');
    await expect(movieCards(page)).toHaveCount(rows.length);
    await expect(page).toHaveURL(/sort=genres-asc/);
  });

  test('"View" right after an import waits for the catalogue refresh', async ({ page }) => {
    const imported = makeMovie(9, { 'Movie ID': '999009', Name: 'Fresh Import' });
    const setMovies = await mockMovies(page, rows);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => { release = resolve; });
    await page.goto('/movies');
    await expect(movieNameLink(page, 'Top Rated')).toBeVisible();
    // From now on the catalogue refresh waits until "View" has been clicked.
    await page.route('**/api/movies', async (route) => {
      if (route.request().method() === 'GET') await gate;
      return route.fallback();
    });
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => route.fulfill({
      json: { results: [{ id: 999009, title: 'Fresh Import', year: '2024', language: 'en', posterUrl: '', alreadyImported: false }] },
    }));
    await page.route('**/api/tmdb/import', (route) => {
      setMovies([...rows, imported]);
      return route.fulfill({ status: 201, json: { movie: imported } });
    });
    await page.getByRole('button', { name: 'Add Movie' }).click();
    const modal = page.getByRole('dialog', { name: 'Add Movie from TMDB' });
    await modal.getByPlaceholder('Movie name').fill('Fresh');
    await modal.getByRole('button', { name: 'Search' }).click();
    const result = searchResult(modal, 'Fresh Import');
    await result.getByRole('button', { name: 'Import' }).click();
    await result.getByRole('button', { name: 'View Fresh Import' }).click();
    await expect(page).toHaveURL(/movie=999009/);
    await expect(page.getByRole('alert').filter({ hasText: 'Movie not found' })).toHaveCount(0);
    release();
    await expect(drawer(page)).toContainText('Fresh Import');
    await expect(page).toHaveURL(/movie=999009/);
  });
});

// ── Keyboard journeys (`keyboard-focus-journeys`): no click() or focus(), only keys ──────────────

test.describe('Movie drawer keyboard journey', () => {
  const ROWS = [
    makeMovie(1, { Name: 'Alpha Harbour' }),
    makeMovie(2, { Name: 'Bravo Station' }),
    makeMovie(3, { Name: 'Charlie Ridge' }),
  ];

  // spec: accessible-ui | Movie details from the table by keyboard
  test('keyboard: search, open a movie from the table, Escape returns focus to its name link', async ({ page }) => {
    await mockMovies(page, ROWS);
    await page.goto('/movies');
    await waitForTable(page);
    await tabTo(page, searchBox(page));
    await page.keyboard.type('Bravo');
    await expect(page.locator('.ant-table-row')).toHaveCount(1);
    const link = movieNameLink(page, 'Bravo Station');
    await tabTo(page, link);
    await page.keyboard.press('Enter');
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByRole('heading', { name: 'Bravo Station' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(link).toBeFocused();
  });

  // spec: accessible-ui | Movie details from the grid by keyboard
  test('keyboard: search, open a movie from the grid, Escape returns focus to its name link', async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, 'grid'), PREF_KEYS.moviesView);
    await mockMovies(page, ROWS);
    await page.goto('/movies');
    await expect(movieCards(page)).toHaveCount(3);
    await tabTo(page, searchBox(page));
    await page.keyboard.type('Charlie');
    await expect(movieCards(page)).toHaveCount(1);
    // The card's name link is its focus target: the card itself isn't focusable (B229).
    const link = movieCards(page).first();
    await expect(link).toHaveAccessibleName('View details for Charlie Ridge');
    await tabTo(page, link);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Charlie Ridge' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(link).toBeFocused();
  });
});
