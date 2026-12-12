import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

// README screenshots (screenshot-script): `npm run screenshots` writes docs/screenshots/*.png. Same
// hermetic servers and teardown as the e2e run (so it fails up front if 3100/5100 are busy), but its
// own folder and file pattern, so `npm run test:e2e` never runs it. One worker, no retries: a bad
// capture should be looked at, not retried.
export default defineConfig({
  ...base,
  testDir: './scripts/screenshots',
  testMatch: '*.shots.ts',
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: { ...base.use, ...devices['Desktop Chrome'], trace: 'off', screenshot: 'off' },
  projects: [{ name: 'screenshots' }],
});
