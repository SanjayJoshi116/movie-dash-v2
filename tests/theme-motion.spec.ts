import type { Page } from '@playwright/test';
import {
  test,
  expect,
  activeTabPane,
  waitForStats,
  fetchMovies,
  runningAnimations,
} from './helpers';

test.describe('Theme', () => {
  const html = (page: Page) => page.locator('html');

  test('default theme follows the OS preference (dark)', async ({ page }) => {
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  });

  test('the theme is painted before the app bundle runs', async ({ page }) => {
    // Without the bundle, only index.html's theme-init.js and inline style can set the theme.
    await page.route(/\/src\/main\.tsx/, (route) => route.abort());
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    const dark = await html(page).evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(dark).toBe('rgb(13, 13, 26)');
    await page.evaluate(() => localStorage.setItem('movieDash_theme', 'light'));
    await page.reload();
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    await expect(html(page)).toHaveCSS('color-scheme', 'light');
    await expect(html(page)).toHaveCSS('background-color', 'rgb(245, 247, 255)');
  });

  test('a first visit on a light-mode system opens in light theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    expect(await savedTheme(page)).toBeNull();
  });

  test('the selected Stats tab uses the darker accent on the light theme (B203)', async ({ page }) => {
    await page.goto('/stats');
    await waitForStats(page);
    const active = page.getByRole('tab', { selected: true });
    await expect(active).toHaveCSS('color', 'rgb(129, 140, 248)');
    await page.locator('button[title*="light mode"]').click();
    await expect(active).toHaveCSS('color', 'rgb(79, 70, 229)'); // #4f46e5, after the colour transition
  });

  // spec: design-system | Hovered tab on the dark theme
  test('an inactive Stats tab is muted on the dark theme and turns the accent on hover', async ({ page }) => {
    await page.goto('/stats');
    await waitForStats(page);
    const inactive = page.getByRole('tab', { name: /People/ });
    await expect(inactive).toHaveCSS('color', 'rgba(255, 255, 255, 0.55)'); // DARK_TABS.itemColor
    await inactive.hover();
    await expect(inactive).toHaveCSS('color', 'rgb(129, 140, 248)'); // accentText, as on the light theme
  });

  test('link buttons use the darker accent on the light theme (B265)', async ({ page }) => {
    await page.goto('/');
    const link = page.getByRole('button', { name: /Full analytics$/ });
    await expect(link).toBeVisible(); // dark keeps antd's derived link colour (B265 is light-only)
    await page.locator('button[title*="light mode"]').click();
    await expect(link).toHaveCSS('color', 'rgb(79, 70, 229)'); // #4f46e5 (6.2:1), not antd's link colour (~2.8:1)
  });

  test('toggle switches to light theme', async ({ page }) => {
    await page.goto('/');
    await page.locator('button[title*="light mode"]').click();
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
  });

  test('theme persists across reload', async ({ page }) => {
    await page.goto('/');
    await page.locator('button[title*="light mode"]').click();
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(html(page)).toHaveAttribute('data-theme', 'light');

    // Reset to dark
    await page.locator('button[title*="dark mode"]').click();
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  });

  const savedTheme = (page: Page) => page.evaluate(() => localStorage.getItem('movieDash_theme'));

  test('first visit saves nothing and follows OS changes live', async ({ page }) => {
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    expect(await savedTheme(page)).toBeNull();
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    expect(await savedTheme(page)).toBeNull();
  });

  test('a toggled choice wins over later OS changes, also after reload', async ({ page }) => {
    await page.goto('/');
    await page.locator('button[title*="light mode"]').click();
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    expect(await savedTheme(page)).toBe('light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
  });

  const themeButton = (page: Page) => page.locator('button[title^="Theme:"]');

  test('the theme control names its setting and its action', async ({ page }) => {
    await page.goto('/');
    await expect(themeButton(page)).toHaveAccessibleName('Theme: follows system (dark). Switch to light mode');
    await themeButton(page).click();
    await expect(themeButton(page)).toHaveAccessibleName('Theme: light. Switch to dark mode');
    await themeButton(page).click();
    await expect(themeButton(page)).toHaveAccessibleName('Theme: dark. Follow system theme');
  });

  test('the third click goes back to following the OS', async ({ page }) => {
    await page.goto('/');
    for (const expected of ['light', 'dark', 'dark']) {
      await themeButton(page).click();
      await expect(html(page)).toHaveAttribute('data-theme', expected);
    }
    await expect(themeButton(page)).toHaveAccessibleName(/^Theme: follows system/);
    expect(await savedTheme(page)).toBeNull();
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    expect(await savedTheme(page)).toBeNull();
  });

  test('a theme change reaches the other open tabs', async ({ page }) => {
    await page.goto('/');
    const other = await page.context().newPage();
    await other.goto('/movies');
    await expect(html(other)).toHaveAttribute('data-theme', 'dark');
    await themeButton(page).click();
    await expect(html(page)).toHaveAttribute('data-theme', 'light');
    await expect(html(other)).toHaveAttribute('data-theme', 'light');
    await expect(themeButton(other)).toHaveAccessibleName('Theme: light. Switch to dark mode');
    await other.close();
  });

  test('a bare "theme" key from another app on the same origin is ignored', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('theme', 'light'));
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
  });
});

test.describe('Reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the document is marked for reduced motion', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
  });

  test('Stats Overview shows its final numbers without counting up', async ({ page }) => {
    // The count-up's setInterval must never tick, so the clock is paused (install() alone keeps timers
    // running in real time) and a count-up would leave the value at 0. Paused from the start, the lazy
    // Stats route never shows (React's Suspense reveal waits on a timer), so Stats loads once first and
    // the check runs on a client-side return to it, which renders the already-loaded route at once.
    const total = (await fetchMovies(page)).length;
    await page.clock.install();
    await page.goto('/stats');
    await waitForStats(page);
    const nav = page.getByRole('navigation', { name: 'Main' });
    await nav.getByRole('link', { name: 'Dashboard', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await page.clock.pauseAt(Date.now() + 60_000);
    await nav.getByRole('link', { name: 'Stats', exact: true }).click();
    const label = activeTabPane(page).getByText('Total Movies', { exact: true });
    await expect(label.locator('xpath=preceding-sibling::div[1]')).toHaveText(total.toLocaleString('en-US'));
  });

  test('the movie drawer opens without a transition', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /^Top Rated\b/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await runningAnimations(page)).toBe(0);
  });

  test('hovering a card does not move it', async ({ page }) => {
    await page.goto('/');
    const card = page.locator('.ant-card.lift-on-hover').first();
    await card.hover();
    expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  });
});
