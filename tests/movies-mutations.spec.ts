import type { Page } from '@playwright/test';
import {
  test,
  expect,
  searchBox,
  searchResult,
  waitForTable,
  confirmDrawerDelete,
  expectTotal,
  makeMovie,
  mockDelete,
  mockMovies,
  tabTo,
} from './helpers';

test.describe('Movies Add & Delete', () => {
  const tmdbResult = (id: number, title: string) =>
    ({ id, title, year: '2024', language: 'en', posterUrl: '', alreadyImported: false });

  async function openAddMovie(page: Page) {
    await page.getByRole('button', { name: 'Add Movie' }).click();
    const modal = page.getByRole('dialog', { name: 'Add Movie from TMDB' });
    await expect(modal).toBeVisible();
    return modal;
  }

  test('Add Movie credits TMDB with a safe link', async ({ page }) => {
    await page.goto('/movies');
    const modal = await openAddMovie(page);
    await expect(modal.getByText('API but is not endorsed or certified by TMDB.', { exact: false })).toBeVisible();
    const link = modal.getByRole('link', { name: 'TMDB', exact: true });
    await expect(link).toHaveAttribute('href', 'https://www.themoviedb.org');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  });

  test('Add Movie: results tell films apart, and the outcome is announced', async ({ page }) => {
    const base = [makeMovie(1)];
    const imported = makeMovie(3, { 'Movie ID': '999001', Name: 'Dune' });
    const setMovies = await mockMovies(page, base);
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => route.fulfill({
      json: { results: [
        { ...tmdbResult(999001, 'Dune'), year: '2021', overview: 'Paul Atreides travels to Arrakis.', voteAverage: 7.8 },
        { ...tmdbResult(999002, 'Amélie'), originalTitle: "Le Fabuleux Destin d'Amélie Poulain" },
      ] },
    }));
    await page.route('**/api/tmdb/import', (route) => {
      setMovies([...base, imported]);
      return route.fulfill({ status: 201, json: { movie: imported } });
    });
    await page.goto('/movies');
    const modal = await openAddMovie(page);
    await expect(modal.getByRole('textbox', { name: 'Movie name or TMDB/IMDb link' })).toBeVisible();
    await modal.getByPlaceholder('Movie name').fill('Dune');
    await modal.getByRole('button', { name: 'Search' }).click();
    const dune = searchResult(modal, 'Dune');
    await expect(dune).toContainText('Paul Atreides travels to Arrakis.');
    await expect(dune).toContainText('⭐ 7.8');
    await expect(searchResult(modal, 'Amélie')).toContainText("Le Fabuleux Destin d'Amélie Poulain");
    const status = modal.getByRole('status');
    await expect(status).toContainText('2 results');

    await dune.getByRole('button', { name: 'Import' }).click();
    await expect(status).toContainText('Imported Dune');

    // View: the dialog closes and the film's details open, with its own address.
    await dune.getByRole('button', { name: 'View Dune' }).click();
    await expect(modal).not.toBeVisible();
    await expect(page.getByRole('dialog')).toContainText('Dune');
    await expect(page).toHaveURL(/[?&]movie=999001$/);
  });

  test('Add Movie: a pasted TMDB link looks the film up by id; a number is still a title', async ({ page }) => {
    const urls: URL[] = [];
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => {
      const url = new URL(route.request().url());
      urls.push(url);
      return route.fulfill({ json: url.searchParams.has('tmdbId')
        ? { lookup: 'tmdb', results: [tmdbResult(603, 'The Matrix')] }
        : { results: [tmdbResult(530915, '1917')] } });
    });
    await page.goto('/movies');
    const modal = await openAddMovie(page);
    const name = modal.getByPlaceholder('Movie name');
    await name.fill('https://www.themoviedb.org/movie/603-the-matrix');
    await modal.getByPlaceholder(/Actor/).fill('ignored person');
    await modal.getByRole('button', { name: 'Search' }).click();
    await expect(searchResult(modal, 'The Matrix')).toBeVisible();
    await expect(modal.getByRole('status')).toContainText('Looked up by link');
    expect(urls[0].searchParams.get('tmdbId')).toBe('603');
    expect(urls[0].searchParams.has('query')).toBe(false);
    expect(urls[0].searchParams.has('person')).toBe(false);

    await modal.getByPlaceholder(/Actor/).fill('');
    await name.fill('1917');
    await modal.getByRole('button', { name: 'Search' }).click();
    await expect(searchResult(modal, '1917')).toBeVisible();
    expect(urls[1].searchParams.get('query')).toBe('1917');
    expect(urls[1].searchParams.has('tmdbId')).toBe(false);
    await expect(modal.getByRole('status')).not.toContainText('Looked up by link');
  });

  test('Add Movie: search, import, Added state and refetch', async ({ page }) => {
    // 'Added' comes from the catalogue, so the already-imported result is one of its rows.
    const base = [makeMovie(1), makeMovie(2, { 'Movie ID': '999002', Name: 'Mock Already There' })];
    const imported = makeMovie(3, { 'Movie ID': '999001', Name: 'Mock Import One' });
    const setMovies = await mockMovies(page, base);

    const seen: { searchUrl?: URL; importBody?: unknown } = {};
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => {
      seen.searchUrl = new URL(route.request().url());
      return route.fulfill({
        json: {
          results: [
            tmdbResult(999001, 'Mock Import One'),
            { id: 999002, title: 'Mock Already There', year: '2019', language: 'fr', posterUrl: '', alreadyImported: true },
          ],
        },
      });
    });
    await page.route('**/api/tmdb/import', (route) => {
      seen.importBody = route.request().postDataJSON();
      setMovies([...base, imported]);
      return route.fulfill({ status: 201, json: { movie: imported } });
    });

    await page.goto('/movies');
    await waitForTable(page);
    await expectTotal(page, 2);
    const modal = await openAddMovie(page);

    await modal.getByPlaceholder('Movie name').fill('Mock');
    await modal.getByRole('button', { name: 'Search' }).click();
    const fresh = searchResult(modal, 'Mock Import One');
    const existing = searchResult(modal, 'Mock Already There');
    await expect(fresh).toBeVisible();
    await expect(existing).toBeVisible();
    expect(seen.searchUrl?.searchParams.get('query')).toBe('Mock');
    await expect(existing.getByText('Added')).toBeVisible();
    await expect(fresh.getByText('Added')).toHaveCount(0);

    await fresh.getByRole('button', { name: 'Import' }).click();
    await expect(fresh.getByText('Added')).toBeVisible();
    // exact: "View Mock Import One" also contains "Import".
    await expect(fresh.getByRole('button', { name: 'Import', exact: true })).toHaveCount(0);
    expect(seen.importBody).toEqual({ movieId: 999001 });

    // refetch() picks up the new row without a reload; the modal keeps its results meanwhile.
    await expect(page.getByTitle('3 movies in catalogue')).toBeVisible();
    await expect(fresh).toBeVisible();
    await modal.locator('.ant-modal-footer').getByRole('button', { name: 'Close' }).click();
    await expect(modal).not.toBeVisible();
    await expectTotal(page, 3);
    await expect(page.locator('.ant-table-row', { hasText: 'Mock Import One' })).toBeVisible();
  });

  test('Add Movie: picking another matching person re-runs the search for them', async ({ page }) => {
    await mockMovies(page, [makeMovie(1)]);
    const people = [
      { id: 7, name: 'Chris Evans', knownFor: ['A'], department: 'Acting', profileUrl: '' },
      { id: 8, name: 'Chris Pratt', knownFor: ['B'], department: 'Acting', profileUrl: '' },
    ];
    const searches: URL[] = [];
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => {
      const url = new URL(route.request().url());
      searches.push(url);
      const personId = Number(url.searchParams.get('personId') ?? 7);
      return route.fulfill({
        json: { people, personId, results: [tmdbResult(900000 + personId, personId === 8 ? 'Pratt Film' : 'Evans Film')] },
      });
    });

    await page.goto('/movies');
    await waitForTable(page);
    const modal = await openAddMovie(page);
    await modal.getByRole('textbox', { name: 'Actor (optional)' }).fill('Chris');
    await modal.getByRole('button', { name: 'Search' }).click();
    const status = modal.getByRole('status');
    await expect(status).toContainText('Showing films for Chris Evans');
    await expect(searchResult(modal, 'Evans Film')).toBeVisible();

    await modal.getByRole('list', { name: 'Other matching people' }).getByRole('button', { name: 'Chris Pratt' }).click();
    await expect(status).toContainText('Showing films for Chris Pratt');
    await expect(searchResult(modal, 'Pratt Film')).toBeVisible();
    expect(searches.at(-1)?.searchParams.get('personId')).toBe('8');
    expect(searches.at(-1)?.searchParams.get('person')).toBe('Chris');
    await expect(status.getByRole('button', { name: 'Chris Evans' })).toBeVisible();
  });

  test('Add Movie: the Director toggle searches by director', async ({ page }) => {
    await mockMovies(page, [makeMovie(1)]);
    let searchUrl: URL | undefined;
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => {
      searchUrl = new URL(route.request().url());
      return route.fulfill({
        json: { people: [{ id: 5, name: 'Some Director', knownFor: [], department: 'Directing', profileUrl: '' }], personId: 5, results: [] },
      });
    });
    await page.goto('/movies');
    await waitForTable(page);
    const modal = await openAddMovie(page);
    await modal.getByText('Director', { exact: true }).click();
    await modal.getByRole('textbox', { name: 'Director (optional)' }).fill('Some Director');
    await modal.getByRole('button', { name: 'Search' }).click();
    await expect(modal.getByRole('status')).toContainText('Showing films directed by Some Director');
    expect(searchUrl?.searchParams.get('role')).toBe('director');
    expect(searchUrl?.searchParams.get('person')).toBe('Some Director');
  });

  test('Add Movie: result posters load a small TMDB size, not w500', async ({ page }) => {
    await mockMovies(page, [makeMovie(1)]);
    // A real (1x1 GIF) image, so the onError fallback never replaces the src under test.
    const gif = Buffer.from('R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', 'base64');
    await page.route('https://image.tmdb.org/**', (route) => route.fulfill({ contentType: 'image/gif', body: gif }));
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => route.fulfill({
      json: { results: [{ ...tmdbResult(999001, 'Sized Poster'), posterUrl: 'https://image.tmdb.org/t/p/w500/x.jpg' }] },
    }));
    await page.goto('/movies');
    await waitForTable(page);
    const modal = await openAddMovie(page);
    await modal.getByPlaceholder('Movie name').fill('Sized');
    await modal.getByRole('button', { name: 'Search' }).click();
    const img = searchResult(modal, 'Sized Poster').locator('img').first();
    await expect(img).toHaveAttribute('src', 'https://image.tmdb.org/t/p/w92/x.jpg');
    await expect(img).toHaveAttribute('srcset', /\/w154\/x\.jpg 2x/);
  });

  test('background refresh after an import is announced as a status', async ({ page }) => {
    const base = [makeMovie(1), makeMovie(2)];
    const imported = makeMovie(3, { 'Movie ID': '999001', Name: 'Mock Import One' });
    let importDone = false;
    let release: () => void = () => {};
    const held = new Promise<void>((r) => { release = r; });
    await page.route('**/api/movies', async (route) => {
      if (route.request().method() !== 'GET') return route.fallback();
      if (!importDone) return route.fulfill({ json: base });
      await held; // hold the refetch so the refresh state stays visible
      return route.fulfill({ json: [...base, imported] });
    });
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => route.fulfill({
      json: { results: [tmdbResult(999001, 'Mock Import One')] },
    }));
    await page.route('**/api/tmdb/import', (route) => {
      importDone = true;
      return route.fulfill({ status: 201, json: { movie: imported } });
    });

    await page.goto('/movies');
    await waitForTable(page);
    const status = page.getByRole('status').filter({ hasText: 'Refreshing catalogue' });
    await expect(status).toHaveCount(0);

    const modal = await openAddMovie(page);
    await modal.getByPlaceholder('Movie name').fill('Mock');
    await modal.getByRole('button', { name: 'Search' }).click();
    await modal.getByRole('button', { name: 'Import' }).click();

    await expect(status).toHaveCount(1);
    release();
    await expect(page.getByTitle('3 movies in catalogue')).toBeVisible();
    await expect(status).toHaveCount(0);
  });

  test('Delete: a movie already deleted elsewhere (404) closes the drawer and refreshes', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2)];
    const victim = rows[1];
    const setMovies = await mockMovies(page, rows);
    await mockDelete(page, () => {
      setMovies([rows[0]]); // another tab already removed it
      return { status: 404, json: { error: 'Movie not found' } };
    });
    await page.goto('/movies');
    await waitForTable(page);
    await page.locator('.ant-table-row', { hasText: victim.Name }).click();
    await confirmDrawerDelete(page);
    await expect(page.locator('.ant-drawer-open')).toHaveCount(0);
    await expectTotal(page, 1);
    await expect(page.getByText('Movie not found')).toHaveCount(0);
  });

  test('Delete: Popconfirm, refetch, drawer closes and the row is gone', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2), makeMovie(3)];
    const victim = rows[1];
    const setMovies = await mockMovies(page, rows);
    const deleted: string[] = [];
    await mockDelete(page, (id) => {
      deleted.push(id);
      setMovies(rows.filter((m) => m !== victim));
    });

    await page.goto('/movies');
    await waitForTable(page);
    await expectTotal(page, 3);
    await page.locator('.ant-table-row', { hasText: victim.Name }).click();
    const drawer = page.locator('.ant-drawer-open');
    await expect(drawer.getByText(`🎬 ${victim.Name}`)).toBeVisible();

    await drawer.getByRole('button', { name: 'Delete' }).click();
    const confirm = page.locator('.ant-popconfirm');
    await expect(confirm.getByText('Delete this movie?')).toBeVisible();
    expect(deleted).toEqual([]); // nothing is sent until confirmed
    await confirm.getByRole('button', { name: 'Delete' }).click();

    await expect(page.locator('.ant-drawer-open')).toHaveCount(0);
    expect(deleted).toEqual([victim['Movie ID']]);
    await expectTotal(page, 2);
    await expect(page.locator('.ant-table-row', { hasText: victim.Name })).toHaveCount(0);
    await expect(page.getByTitle('2 movies in catalogue')).toBeVisible();
  });

  test('Delete: Undo in the notice restores the movie', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2), makeMovie(3)];
    const victim = rows[1];
    const setMovies = await mockMovies(page, rows);
    await mockDelete(page, () => setMovies(rows.filter((m) => m !== victim)));
    const restored: string[] = [];
    await page.route('**/api/movies/*/restore', async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      restored.push(decodeURIComponent(new URL(route.request().url()).pathname.split('/').at(-2) ?? ''));
      setMovies(rows);
      return route.fulfill({ status: 201, json: victim });
    });

    await page.goto('/movies');
    await waitForTable(page);
    await page.locator('.ant-table-row', { hasText: victim.Name }).click();
    await confirmDrawerDelete(page);
    await expectTotal(page, 2);

    const notice = page.locator('.ant-notification-notice', { hasText: `Deleted “${victim.Name}”` });
    await notice.getByRole('button', { name: 'Undo' }).click();
    await expect(notice).toHaveCount(0);
    expect(restored).toEqual([victim['Movie ID']]);
    await expectTotal(page, 3);
    await expect(page.locator('.ant-table-row', { hasText: victim.Name })).toHaveCount(1);
  });

  test('Bulk delete: ticked rows go in one request, the selection clears and a summary shows', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2), makeMovie(3)];
    const setMovies = await mockMovies(page, rows);
    let sent: unknown;
    await page.route('**/api/movies/bulk-delete', (route) => {
      sent = route.request().postDataJSON();
      setMovies([rows[0]]);
      return route.fulfill({ json: { deleted: [rows[1]['Movie ID'], rows[2]['Movie ID']], missing: [] } });
    });
    await page.goto('/movies');
    await waitForTable(page);
    await page.getByRole('checkbox', { name: `Select ${rows[1].Name}` }).check();
    await page.getByRole('checkbox', { name: `Select ${rows[2].Name}` }).check();
    await expect(page.locator('.ant-drawer-open')).toHaveCount(0); // ticking doesn't open the drawer

    await page.getByRole('button', { name: 'Delete (2)' }).click();
    await page.locator('.ant-popconfirm').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Deleted 2 movies.' })).toBeVisible();
    expect(sent).toEqual({ ids: [rows[1]['Movie ID'], rows[2]['Movie ID']] });
    await expectTotal(page, 1);
    await expect(page.getByRole('button', { name: /^Delete \(/ })).toHaveCount(0);
  });

  test('Bulk refresh: sends the ticked ids and summarises per-movie failures', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2)];
    await mockMovies(page, rows);
    let sent: unknown;
    await page.route('**/api/movies/refresh', (route) => {
      sent = route.request().postDataJSON();
      return route.fulfill({ json: { results: [
        { id: rows[0]['Movie ID'], status: 'refreshed' },
        { id: rows[1]['Movie ID'], status: 'failed' },
      ] } });
    });
    await page.goto('/movies');
    await waitForTable(page);
    await page.getByRole('checkbox', { name: `Select ${rows[0].Name}` }).check();
    await page.getByRole('checkbox', { name: `Select ${rows[1].Name}` }).check();
    await page.getByRole('button', { name: 'Refresh from TMDB (2)' }).click();
    const summary = page.getByRole('alert').filter({ hasText: 'Refreshed 1 of 2 from TMDB.' });
    await expect(summary).toBeVisible();
    await expect(summary).toContainText(`TMDB failed for ${rows[1].Name}`);
    expect(sent).toEqual({ ids: [rows[0]['Movie ID'], rows[1]['Movie ID']] });
  });

  test('a new search clears the selection', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2)];
    await mockMovies(page, rows);
    await page.goto('/movies');
    await waitForTable(page);
    await page.getByRole('checkbox', { name: `Select ${rows[0].Name}` }).check();
    await expect(page.getByRole('button', { name: 'Delete (1)' })).toBeVisible();
    await searchBox(page).fill(rows[0].Name);
    await expect(page.getByRole('button', { name: 'Delete (1)' })).toHaveCount(0);
  });

  test('Drawer: Refresh from TMDB shows the updated values', async ({ page }) => {
    const before = makeMovie(1, { 'Vote Average': '6.5' });
    const setMovies = await mockMovies(page, [before]);
    let sent: unknown;
    await page.route('**/api/movies/refresh', (route) => {
      sent = route.request().postDataJSON();
      setMovies([{ ...before, 'Vote Average': '9.1' }]);
      return route.fulfill({ json: { results: [{ id: before['Movie ID'], status: 'refreshed' }] } });
    });
    await page.goto('/movies');
    await waitForTable(page);
    await page.locator('.ant-table-row', { hasText: before.Name }).click();
    const drawer = page.locator('.ant-drawer-open');
    await expect(drawer.getByText('⭐ 6.5')).toBeVisible();
    await drawer.getByRole('button', { name: 'Refresh from TMDB' }).click();
    await expect(drawer.getByText('⭐ 9.1')).toBeVisible();
    expect(sent).toEqual({ ids: [before['Movie ID']] });
  });

  test('Delete from page 3 keeps the rating sort and page 3', async ({ page }) => {
    const rows = Array.from({ length: 30 }, (_, i) => makeMovie(i + 1, { 'Vote Average': (1 + i * 0.25).toFixed(2) }));
    const setMovies = await mockMovies(page, rows);
    const victim = rows[20]; // first row of page 3, sorted by rating ascending
    await mockDelete(page, () => setMovies(rows.filter((m) => m !== victim)));
    await page.goto('/movies');
    await waitForTable(page);
    const voteHeader = page.getByRole('columnheader', { name: /Vote Avg/ });
    await voteHeader.click();
    await expect(voteHeader).toHaveAttribute('aria-sort', 'ascending');
    await page.locator('.ant-pagination-item-3').click();
    const firstRow = page.locator('.ant-table-row').first();
    await expect(firstRow).toContainText(victim.Name);

    await firstRow.getByRole('link', { name: `View details for ${victim.Name}`, exact: true }).click();
    await confirmDrawerDelete(page);
    await expect(page.locator('.ant-drawer-open')).toHaveCount(0);
    await expectTotal(page, 29);
    await expect(page.locator('.ant-pagination-item-active')).toHaveText('3');
    await expect(voteHeader).toHaveAttribute('aria-sort', 'ascending');
    await expect(firstRow).toContainText(rows[21].Name);
  });

  test('Add Movie: two imports in flight each show their own progress', async ({ page }) => {
    const catalogue = [makeMovie(1)];
    const setMovies = await mockMovies(page, catalogue);
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => route.fulfill({
      json: { results: [tmdbResult(999101, 'Mock Import A'), tmdbResult(999102, 'Mock Import B')] },
    }));
    const release: Record<number, () => void> = {};
    await page.route('**/api/tmdb/import', async (route) => {
      const { movieId } = route.request().postDataJSON() as { movieId: number };
      await new Promise<void>((resolve) => { release[movieId] = resolve; });
      const movie = makeMovie(movieId - 999000, { 'Movie ID': String(movieId) });
      catalogue.push(movie); // the refetch after the import includes it, so "Added" stays
      setMovies([...catalogue]);
      return route.fulfill({ status: 201, json: { movie } });
    });
    await page.goto('/movies');
    await waitForTable(page);
    const modal = await openAddMovie(page);
    await modal.getByPlaceholder('Movie name').fill('Mock');
    await modal.getByRole('button', { name: 'Search' }).click();
    const rowA = searchResult(modal, 'Mock Import A');
    const rowB = searchResult(modal, 'Mock Import B');
    const importA = rowA.getByRole('button', { name: 'Import' });
    const importB = rowB.getByRole('button', { name: 'Import' });

    await importA.click();
    await importB.click();
    await expect.poll(() => Object.keys(release).length).toBe(2);
    await expect(importA).toHaveClass(/ant-btn-loading/);
    await expect(importB).toHaveClass(/ant-btn-loading/);

    release[999102]();
    await expect(rowB.getByText('Added')).toBeVisible();
    await expect(importA).toHaveClass(/ant-btn-loading/);
    release[999101]();
    await expect(rowA.getByText('Added')).toBeVisible();
  });

  test('Add Movie: a new search replaces one still running', async ({ page }) => {
    await mockMovies(page, [makeMovie(1)]);
    let releaseAlien: () => void = () => {};
    const alienHeld = new Promise<void>((r) => { releaseAlien = r; });
    const state = { alienRequested: false, alienReplied: false };
    await page.route(/\/api\/tmdb\/search(\?|$)/, async (route) => {
      const query = new URL(route.request().url()).searchParams.get('query');
      if (query === 'Alien') {
        state.alienRequested = true;
        await alienHeld;
        state.alienReplied = true;
        // The client aborted this request, so fulfilling it may fail; that's the point.
        return route.fulfill({ json: { results: [tmdbResult(1, 'Alien Result')] } }).catch(() => {});
      }
      return route.fulfill({ json: { results: [tmdbResult(2, 'Aliens Result')] } });
    });

    await page.goto('/movies');
    await waitForTable(page);
    const modal = await openAddMovie(page);
    const name = modal.getByPlaceholder('Movie name');
    await name.fill('Alien');
    await name.press('Enter');
    await expect.poll(() => state.alienRequested).toBe(true);
    await name.fill('Aliens');
    await name.press('Enter');

    const items = searchResult(modal);
    await expect(items.filter({ hasText: 'Aliens Result' })).toBeVisible();
    releaseAlien();
    await expect.poll(() => state.alienReplied).toBe(true);
    await expect(items.filter({ hasText: 'Aliens Result' })).toBeVisible();
    await expect(items.filter({ hasText: 'Alien Result' })).toHaveCount(0);
    await expect(modal.getByRole('button', { name: 'Search' })).not.toHaveClass(/ant-btn-loading/);
  });

  test('Add Movie: a 409 "already in catalogue" shows Added, not an error', async ({ page }) => {
    const base = [makeMovie(1)];
    const setMovies = await mockMovies(page, base);
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) =>
      route.fulfill({ json: { results: [tmdbResult(999001, 'Added Elsewhere')] } }));
    await page.route('**/api/tmdb/import', (route) => {
      // Another tab added it: the server already has it, so the refetch includes it.
      setMovies([...base, makeMovie(2, { 'Movie ID': '999001', Name: 'Added Elsewhere' })]);
      return route.fulfill({ status: 409, json: { error: 'Movie already in catalogue' } });
    });

    await page.goto('/movies');
    await waitForTable(page);
    const modal = await openAddMovie(page);
    await modal.getByPlaceholder('Movie name').fill('Added');
    await modal.getByRole('button', { name: 'Search' }).click();
    const row = searchResult(modal, 'Added Elsewhere');
    await row.getByRole('button', { name: 'Import' }).click();

    await expect(row.getByText('Added', { exact: true })).toBeVisible();
    await expect(page.getByTitle('2 movies in catalogue')).toBeVisible();
    await expect(row.getByText('Added', { exact: true })).toBeVisible();
    await expect(modal.getByRole('alert')).toHaveCount(0);
  });

  test('Add Movie: a movie deleted after importing offers Import again', async ({ page }) => {
    const base = [makeMovie(1), makeMovie(2)];
    const imported = makeMovie(3, { 'Movie ID': '999001', Name: 'Short Lived' });
    const setMovies = await mockMovies(page, base);
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) =>
      route.fulfill({ json: { results: [tmdbResult(999001, 'Short Lived')] } }));
    await page.route('**/api/tmdb/import', (route) => {
      setMovies([...base, imported]);
      return route.fulfill({ status: 201, json: { movie: imported } });
    });
    await mockDelete(page, () => setMovies(base));

    await page.goto('/movies');
    await waitForTable(page);
    const modal = await openAddMovie(page);
    await modal.getByPlaceholder('Movie name').fill('Short');
    await modal.getByRole('button', { name: 'Search' }).click();
    const row = searchResult(modal, 'Short Lived');
    await row.getByRole('button', { name: 'Import' }).click();
    await expect(row.getByText('Added', { exact: true })).toBeVisible();
    await expect(page.getByTitle('3 movies in catalogue')).toBeVisible();
    await modal.locator('.ant-modal-footer').getByRole('button', { name: 'Close' }).click();
    await expect(modal).not.toBeVisible();

    await page.locator('.ant-table-row', { hasText: 'Short Lived' }).click();
    await confirmDrawerDelete(page);
    await expect(page.getByTitle('2 movies in catalogue')).toBeVisible();

    await page.getByRole('button', { name: 'Add Movie' }).click();
    await expect(row.getByRole('button', { name: 'Import' })).toBeVisible();
    await expect(row.getByText('Added', { exact: true })).toHaveCount(0);
  });

  test('Add Movie: starting another import keeps an earlier import error visible', async ({ page }) => {
    await mockMovies(page, [makeMovie(1)]);
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) =>
      route.fulfill({ json: { results: [tmdbResult(999001, 'Movie A'), tmdbResult(999002, 'Movie B')] } }));
    let releaseB: () => void = () => {};
    const bHeld = new Promise<void>((r) => { releaseB = r; });
    await page.route('**/api/tmdb/import', async (route) => {
      const { movieId } = route.request().postDataJSON() as { movieId: number };
      if (movieId === 999001) return route.fulfill({ status: 500, json: { error: 'Failed to save movie' } });
      await bHeld;
      return route.fulfill({ status: 500, json: { error: 'B failed too' } });
    });

    await page.goto('/movies');
    await waitForTable(page);
    const modal = await openAddMovie(page);
    await modal.getByPlaceholder('Movie name').fill('Movie');
    await modal.getByRole('button', { name: 'Search' }).click();
    const items = searchResult(modal);
    await items.filter({ hasText: 'Movie A' }).getByRole('button', { name: 'Import' }).click();
    const alert = modal.getByRole('alert');
    await expect(alert).toContainText('Failed to save movie');

    const importB = items.filter({ hasText: 'Movie B' }).getByRole('button', { name: 'Import' });
    await importB.click();
    await expect(importB).toHaveClass(/ant-btn-loading/);
    await expect(alert).toContainText('Failed to save movie');
    releaseB();
    await expect(alert).toContainText('B failed too');
  });

  test('Delete: a delete for movie A finishing after switching to B leaves B alone', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2), makeMovie(3)];
    const [a, b] = rows;
    const setMovies = await mockMovies(page, rows);
    let releaseDelete: () => void = () => {};
    const deleteHeld = new Promise<void>((r) => { releaseDelete = r; });
    await mockDelete(page, async () => {
      await deleteHeld;
      setMovies(rows.filter((m) => m !== a));
    });

    await page.goto('/movies');
    await waitForTable(page);
    await page.locator('.ant-table-row', { hasText: a.Name }).click();
    const drawer = page.locator('.ant-drawer-open');
    await expect(drawer.getByRole('heading', { name: a.Name })).toBeVisible();
    await confirmDrawerDelete(page);
    await expect(drawer.getByRole('button', { name: 'Delete' })).toHaveClass(/ant-btn-loading/);

    await drawer.locator('.ant-drawer-close').click();
    await expect(page.locator('.ant-drawer-open')).toHaveCount(0);
    await page.locator('.ant-table-row', { hasText: b.Name }).click();
    await expect(drawer.getByRole('heading', { name: b.Name })).toBeVisible();
    await expect(drawer.getByRole('button', { name: 'Delete' })).not.toHaveClass(/ant-btn-loading/);

    releaseDelete();
    await expectTotal(page, 2);
    await expect(drawer.getByRole('heading', { name: b.Name })).toBeVisible();
    await expect(drawer.getByRole('alert')).toHaveCount(0);
  });

  test('a blank server error still shows a message (search and delete)', async ({ page }) => {
    const rows = [makeMovie(1), makeMovie(2)];
    await mockMovies(page, rows);
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => route.fulfill({ status: 500, json: { error: '' } }));
    await mockDelete(page, () => ({ status: 500, json: { error: '  ' } }));

    await page.goto('/movies');
    await waitForTable(page);
    const modal = await openAddMovie(page);
    await modal.getByPlaceholder('Movie name').fill('Mock');
    await modal.getByRole('button', { name: 'Search' }).click();
    await expect(modal.getByRole('alert')).toContainText('Request failed');
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();

    await page.locator('.ant-table-row', { hasText: rows[0].Name }).click();
    const drawer = page.locator('.ant-drawer-open');
    await confirmDrawerDelete(page);
    await expect(drawer.getByRole('alert')).toContainText('Delete failed');
  });

  test('drawer shows unknown runtime, rating and date as unknown', async ({ page }) => {
    const odd = makeMovie(1, { Name: 'Unknowns', 'Vote Average': '0', 'Vote Count': '0', Runtime: '0', 'Release Date': '' });
    await mockMovies(page, [odd, makeMovie(2)]);
    await page.goto('/movies');
    await waitForTable(page);
    await page.locator('.ant-table-row', { hasText: 'Unknowns' }).click();
    const drawer = page.locator('.ant-drawer-open');
    await expect(drawer.getByText('Not rated')).toBeVisible();
    await expect(drawer).not.toContainText('0 mins');
    await expect(drawer).not.toContainText('⭐');
    await expect(drawer).not.toContainText('()');
    await expect(drawer).toContainText(`(${odd['Release Year']})`);
  });
});

// ── Keyboard journeys (`keyboard-focus-journeys`): no click() or focus(), only keys ──────────────

test.describe('Add Movie keyboard journey', () => {
  // spec: accessible-ui | Add Movie by keyboard
  test('keyboard: search, import with Enter, Escape returns focus to Add Movie', async ({ page }) => {
    const base = [makeMovie(1)];
    const imported = makeMovie(2, { 'Movie ID': '999001', Name: 'Dune' });
    const setMovies = await mockMovies(page, base);
    await page.route(/\/api\/tmdb\/search(\?|$)/, (route) => route.fulfill({
      json: { results: [{ id: 999001, title: 'Dune', year: '2021', language: 'en', posterUrl: '', alreadyImported: false }] },
    }));
    await page.route('**/api/tmdb/import', (route) => {
      setMovies([...base, imported]);
      return route.fulfill({ status: 201, json: { movie: imported } });
    });
    await page.goto('/movies');
    await waitForTable(page);
    const addMovie = page.getByRole('button', { name: 'Add Movie' });
    await tabTo(page, addMovie);
    await page.keyboard.press('Enter');
    const modal = page.getByRole('dialog', { name: 'Add Movie from TMDB' });
    await expect(modal).toBeVisible();
    await tabTo(page, modal.getByRole('textbox', { name: 'Movie name or TMDB/IMDb link' }));
    await page.keyboard.type('Dune');
    await tabTo(page, modal.getByRole('button', { name: 'Search' }));
    await page.keyboard.press('Enter');
    const dune = searchResult(modal, 'Dune');
    await tabTo(page, dune.getByRole('button', { name: 'Import' }));
    await page.keyboard.press('Enter');
    await expect(modal.getByRole('status')).toContainText('Imported Dune');
    await page.keyboard.press('Escape');
    await expect(modal).not.toBeVisible();
    await expect(addMovie).toBeFocused();
  });
});
