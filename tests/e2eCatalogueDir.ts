// The e2e run's catalogue folder (B232): one fixed name under the OS temp dir, so the run's
// globalTeardown can find and delete it even though Playwright force-kills scripts/e2e-api.mjs
// (taskkill /T /F on Windows) before that script's own cleanup can run. Two runs never share it:
// Playwright fails a run up front when the e2e ports are already in use.
import os from 'node:os';
import path from 'node:path';

export const E2E_CATALOGUE_DIR_NAME = 'movie-dash-e2e';
export const E2E_CATALOGUE_DIR = path.join(os.tmpdir(), E2E_CATALOGUE_DIR_NAME);
