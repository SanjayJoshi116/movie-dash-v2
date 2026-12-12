// Starts the API for an e2e run (playwright.config.ts webServer) on a throwaway catalogue: a fresh
// temp copy of public/movies.template.csv, or of the file E2E_CSV names, so the suite never serves
// the user's own src/movies.csv. The copy is made here rather than in Playwright's globalSetup,
// which runs only after the webServer has started, or at config top level, which every worker
// re-evaluates. The folder (E2E_DIR, tests/e2eCatalogueDir.ts) has a fixed name: it is wiped here at
// start and deleted by the run's globalTeardown (tests/e2eTeardown.ts), because Playwright
// force-kills this process tree, so the exit cleanup below rarely gets to run (B232).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// playwright.config.ts owns these values and passes them in: no second copy of the defaults here.
const API_PORT = process.env.E2E_API_PORT;
const WEB_ORIGIN = process.env.E2E_WEB_ORIGIN;
const DIR = process.env.E2E_DIR;
if (!API_PORT || !WEB_ORIGIN || !DIR) {
  console.error('e2e-api: E2E_API_PORT, E2E_WEB_ORIGIN and E2E_DIR must be set (playwright.config.ts sets them)');
  process.exit(1);
}
// The folder is wiped recursively: refuse anything but the expected temp folder.
if (path.dirname(path.resolve(DIR)) !== path.resolve(os.tmpdir()) || path.basename(DIR) !== 'movie-dash-e2e') {
  console.error(`e2e-api: refusing to use ${DIR} (expected movie-dash-e2e in the OS temp folder)`);
  process.exit(1);
}

const source = path.resolve(process.env.E2E_CSV?.trim() || path.join('public', 'movies.template.csv'));
if (!fs.statSync(source, { throwIfNoEntry: false })?.isFile()) {
  console.error(`e2e-api: catalogue source ${source} not found${process.env.E2E_CSV ? ' (E2E_CSV)' : ''}`);
  process.exit(1);
}

const dir = path.resolve(DIR);
// A previous run's copy, if its teardown didn't run (Ctrl+C twice, a crash).
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir);
const csvPath = path.join(dir, 'movies.csv');
fs.copyFileSync(source, csvPath);
console.log(`e2e-api: serving a copy of ${source} on port ${API_PORT}`);

const cleanup = () => {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    // Best effort; globalTeardown, or the next run's wipe above, removes it.
  }
};

// --production: the same process also serves the built app from dist/ (when dist/index.html exists),
// with its CSP and static hosting, for the chromium-prod smoke project (e2e-production-smoke). One
// process means one catalogue copy and one teardown; production mode changes only static hosting
// and NODE_ENV, and no route reads NODE_ENV, so the /api the dev-server tests reach through Vite's
// proxy behaves the same. Without a build the server logs a warning and serves the API only.
const child = spawn(process.execPath, ['--import', 'tsx', path.join('server', 'server.ts'), '--production'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    PORT: API_PORT,
    MOVIES_CSV: csvPath,
    CLIENT_ORIGIN: WEB_ORIGIN,
    // Set explicitly (even empty) so a value in the developer's .env can't change them:
    // process.loadEnvFile never overrides a variable that already exists.
    HOST: '127.0.0.1',
    ALLOWED_HOSTS: '',
    // Every Playwright worker reaches the API through Vite's proxy, so they share one rate-limit
    // bucket; a parallel run must not hit a 429 (B233).
    API_RATE_LIMIT: '100000',
  },
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}

child.on('exit', (code) => {
  cleanup();
  // code is null only when a signal ended the child.
  process.exit(code ?? 1);
});
