// Playwright globalTeardown: removes the e2e catalogue copy (B232). Runs after every run, passed
// or failed; with E2E_CSV=src/movies.csv the copy is the user's whole catalogue. Before that it
// reads the browser-error guard's tally from the same folder and fails the run on a stale
// CONSOLE_ALLOWLIST entry (`e2e-silent-failures`): one that matched nothing although a file it
// applies to ran.
import fs from 'node:fs';
import { E2E_CATALOGUE_DIR } from './e2eCatalogueDir';
import { CONSOLE_ALLOWLIST, readTally, staleEntries } from './consoleGuard';

export default function globalTeardown() {
  const stale = staleEntries(readTally(E2E_CATALOGUE_DIR), CONSOLE_ALLOWLIST);
  // maxRetries: on Windows the API process may still be closing the file when this runs.
  fs.rmSync(E2E_CATALOGUE_DIR, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  if (stale.length > 0) {
    throw new Error(`Stale CONSOLE_ALLOWLIST entr${stale.length === 1 ? 'y' : 'ies'} (matched nothing although ${stale.length === 1 ? 'its' : 'their'} files ran; remove):\n`
      + stale.map((e) => `  ${e.ref}: ${e.pattern} (${e.files.join(', ')})`).join('\n'));
  }
}
