// Playwright globalTeardown: removes the e2e catalogue copy (B232). Runs after every run, passed
// or failed; with E2E_CSV=src/movies.csv the copy is the user's whole catalogue.
import fs from 'node:fs';
import { E2E_CATALOGUE_DIR } from './e2eCatalogueDir';

export default function globalTeardown() {
  // maxRetries: on Windows the API process may still be closing the file when this runs.
  fs.rmSync(E2E_CATALOGUE_DIR, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
