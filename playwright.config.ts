import { defineConfig, devices } from '@playwright/test';
import { E2E_CATALOGUE_DIR } from './tests/e2eCatalogueDir';

// The e2e run's own servers, on ports npm run dev doesn't use, so a running (or orphaned) dev
// server is never what gets tested and the user's src/movies.csv is never served:
// scripts/e2e-api.mjs serves a temp copy of the template (or of E2E_CSV).
const API_PORT = 5100;
const WEB_PORT = 3100;
const WEB_ORIGIN = `http://localhost:${WEB_PORT}`;
const MOBILE_SMOKE = /smoke\.mobile\.spec\.ts$/;
const PROD_SMOKE = /prod\.smoke\.spec\.ts$/;

export default defineConfig({
  testDir: './tests',
  // Only *.spec.ts: tests/unit/*.test.ts are node:test unit tests (npm run test:unit).
  testMatch: '**/*.spec.ts',
  // Deletes the catalogue copy: Playwright force-kills the webServer, so e2e-api.mjs can't (B232).
  globalTeardown: './tests/e2eTeardown.ts',
  timeout: 30000,
  expect: { timeout: 10000 },
  // Tests share only the read-only API: every mutation is page.route-mocked and each test has its
  // own browser context (and so its own sessionStorage/localStorage).
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  // A committed test.only would otherwise shrink the CI run to that one (passing) test.
  forbidOnly: !!process.env.CI,
  // No retries locally so flakiness surfaces; CI keeps one and traces that retry.
  retries: process.env.CI ? 1 : 0,
  // flakyReporter lists tests that passed only on retry (log + CI job summary); it never fails the run.
  reporter: [['html', { open: 'never' }], ['list'], ['./tests/flakyReporter.ts']],
  use: {
    baseURL: WEB_ORIGIN,
    // With no local retries, 'on-first-retry' would never record a local trace.
    trace: process.env.CI ? 'on-first-retry' : 'retain-on-failure',
    screenshot: 'only-on-failure',
    // First-visit theme follows the OS colour scheme (ThemeContext); Playwright emulates 'light'
    // by default, so pin 'dark' to keep the suite's dark-default assumptions deterministic.
    colorScheme: 'dark',
  },
  projects: [
    // The full suite runs on Chromium; the phone smoke spec runs on WebKit only.
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, testIgnore: [MOBILE_SMOKE, PROD_SMOKE] },
    // The built app (dist/) as the e2e API serves it in production mode, with its CSP and static
    // hosting (e2e-production-smoke). 127.0.0.1, not localhost: the API binds IPv4 loopback only.
    {
      name: 'chromium-prod',
      use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${API_PORT}` },
      testMatch: PROD_SMOKE,
    },
    // Headed on Linux CI (under xvfb-run, see ci.yml): headless WebKit on Linux (the WPE backend)
    // can stop firing requestAnimationFrame, so every action hangs in Playwright's "stable" check
    // (B250, microsoft/playwright#33057). Headed Linux WebKit uses the GTK backend instead.
    {
      name: 'webkit-mobile',
      use: { ...devices['iPhone 13'], headless: !(process.env.CI && process.platform === 'linux') },
      testMatch: MOBILE_SMOKE,
    },
  ],
  // Never reuse a server this run didn't start: a busy port fails the run before any test.
  // Started in order, Vite first: a busy web port then fails the run before the API has copied
  // the catalogue. globalTeardown never runs when a webServer fails to start, and with E2E_CSV the
  // copy is the user's catalogue. If the API's own port is busy, e2e-api.mjs removes the copy itself
  // when its server exits.
  webServer: [
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      // Vite's own page: /api can't answer until the API below is up. The proxy is exercised by every
      // test that reads the catalogue.
      url: WEB_ORIGIN,
      env: { API_PORT: String(API_PORT) },
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      command: 'node scripts/e2e-api.mjs',
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { E2E_API_PORT: String(API_PORT), E2E_WEB_ORIGIN: WEB_ORIGIN, E2E_DIR: E2E_CATALOGUE_DIR },
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
});
