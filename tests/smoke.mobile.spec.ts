import {
  test,
  expect,
  expectMoviesPage,
  closeFiltersDrawer,
  filterChip,
  makeMovie,
  mockMovies,
  movieCards,
  openFiltersDrawer,
  searchBox,
  selectInDrawer,
  activeTabPane,
} from './helpers';

// Core flows on a phone-sized WebKit (the `webkit-mobile` project, iPhone 13; the Chromium project
// ignores this file). A smoke test for engine-level breakage, not device fidelity: mocked rows,
// one pass through Dashboard → Movies → Stats → theme.

const ROWS = [
  makeMovie(1, { Name: 'Alpha Harbour', Genres: 'Drama' }),
  makeMovie(2, { Name: 'Bravo Station', Genres: 'Comedy' }),
  makeMovie(3, { Name: 'Charlie Ridge', Genres: 'Comedy, Drama' }),
  makeMovie(4, { Name: 'Delta Crossing', Genres: 'Action' }),
  makeMovie(5, { Name: 'Echo Valley', Genres: 'Drama' }),
  makeMovie(6, { Name: 'Foxtrot Lane', Genres: 'Thriller' }),
];

test('core flows work on mobile WebKit', async ({ page }) => {
  await mockMovies(page, ROWS);
  const cards = movieCards(page);
  const nav = page.getByRole('navigation');

  await test.step('Dashboard renders', async () => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await expect(page.getByText('Total Movies', { exact: true })).toBeVisible();
    await expect(page.getByText('Average Rating', { exact: true })).toBeVisible();
    // Phone width: the bottom navigation replaces the sidebar.
    await expect(page.locator('.ant-layout-sider')).toHaveCount(0);
  });

  await test.step('bottom navigation reaches Movies', async () => {
    await nav.getByRole('link', { name: 'Movies', exact: true }).tap();
    await expectMoviesPage(page);
    await expect(page.getByRole('heading', { name: 'Movies', exact: true })).toBeVisible();
    // Below the sm breakpoint the Movies page shows the card grid.
    await expect(cards).toHaveCount(ROWS.length);
  });

  await test.step('search narrows the list', async () => {
    await searchBox(page).fill('Charlie');
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toHaveAccessibleName('View details for Charlie Ridge');
  });

  await test.step("a movie's details open", async () => {
    await cards.first().tap();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText('Charlie Ridge');
    await closeFiltersDrawer(page); // closes whichever drawer is open
    await searchBox(page).fill('');
    await expect(cards).toHaveCount(ROWS.length);
  });

  await test.step('the filters drawer applies a genre', async () => {
    await openFiltersDrawer(page);
    await selectInDrawer(page, 'Genre', 'Comedy');
    await closeFiltersDrawer(page);
    await expect(filterChip(page, 'Comedy')).toBeVisible();
    await expect(cards).toHaveCount(ROWS.filter((m) => m.Genres.includes('Comedy')).length);
  });

  await test.step('a Stats tab switch shows that tab', async () => {
    await nav.getByRole('link', { name: 'Stats', exact: true }).tap();
    await expect(page).toHaveURL(/\/stats/);
    await expect(page.getByRole('heading', { name: 'Statistics Dashboard', exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'People' }).tap();
    await expect(page.getByRole('tab', { name: 'People', selected: true })).toBeVisible();
    await expect(page).toHaveURL(/tab=people/);
    await expect(activeTabPane(page)).toBeVisible();
  });

  await test.step('the theme toggle switches theme', async () => {
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.locator('button[title*="light mode"]').tap();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('button[title*="dark mode"]')).toBeVisible();
  });
});
