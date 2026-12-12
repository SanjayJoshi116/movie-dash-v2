import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import csv from 'csv-parser';
import type { Movie } from '../src/types/movie';
import { escapeCsvField, sanitizeCsvValue, unsanitizeCsvValue } from '../src/utils/csvEscape';
import { describeError } from './bootstrap';

export type Logger = Pick<Console, 'log' | 'error'>;

export interface FsHooks {
  rename: (from: string, to: string) => Promise<void>;
  stat: (p: string) => Promise<{ mtimeMs: number; size: number }>;
  /** The rename-retry backoff wait; tests pass a no-op so lock-retry cases don't sleep ~750ms. */
  sleep: (ms: number) => Promise<void>;
  /** The import's CSV append; tests make it throw to simulate a failed write without chmod. */
  appendFile: (p: string, data: string) => Promise<void>;
  /** The pre-rewrite backup copy; tests make it throw to check that a failed backup blocks the rewrite. */
  copyFile: (from: string, to: string) => Promise<void>;
  readdir: (dir: string) => Promise<string[]>;
  unlink: (p: string) => Promise<void>;
}

interface FileFingerprint { mtimeMs: number; size: number }

/** How the catalogue file on disk is encoded, so writes can keep it that way. */
export interface FileFormat { bom: boolean; eol: '\n' | '\r\n' }
/** A file the app creates: no BOM, LF line endings. */
const DEFAULT_FILE_FORMAT: FileFormat = { bom: false, eol: '\n' };
// Built from its code point rather than written as an escape: editing tools have repeatedly turned
// that escape into a literal invisible character (see CLAUDE.md "Known gotchas").
const UTF8_BOM = String.fromCharCode(0xfeff);
const UTF8_BOM_BYTES = Buffer.from(UTF8_BOM, 'utf8');

// Excel's "CSV UTF-8" writes a BOM and many tools write CRLF: rewrites and appends
// reproduce whatever the file had, so saving from the app never changes how other tools read it.
export function detectFileFormat(head: Buffer): FileFormat {
  const nl = head.indexOf(0x0a);
  return {
    bom: head.subarray(0, UTF8_BOM_BYTES.length).equals(UTF8_BOM_BYTES),
    eol: nl > 0 && head[nl - 1] === 0x0d ? '\r\n' : '\n',
  };
}

/** The row as it is stored: exactly the header's columns, absent values empty, extra fields dropped. */
export function projectRow(row: Movie, headers: readonly string[]): Movie {
  const source = row as unknown as Record<string, string | undefined>;
  return Object.fromEntries(headers.map((h) => [h, source[h] ?? ''])) as unknown as Movie;
}

function sameFingerprint(a: FileFingerprint | null, b: FileFingerprint | null): boolean {
  if (a === null || b === null) return a === b;
  return a.mtimeMs === b.mtimeMs && a.size === b.size;
}

// Values written with sanitizeCsvValue() carry a leading `'` so
// spreadsheets don't evaluate them; unsanitizeCsvValue() strips it on read.

// Older tools (a Tk search script, since retired) wrote the literal placeholder "N/A" for missing values; read it
// as empty so it never shows up as a director/year/etc. in charts, filters, or drill-downs.
const LEGACY_MISSING = 'N/A';

export function normalizeStoredValue(value: string, header: string): string {
  if (value === LEGACY_MISSING) return '';
  const text = unsanitizeCsvValue(value);
  // An ISO code: a hand-edited 'EN' / ' en' is the same language as TMDB's 'en' everywhere (B146).
  // A later rewrite stores the normalised code.
  return header === 'Language' ? text.trim().toLowerCase() : text;
}

/** A header that names a column twice can't be read or rewritten without losing one column's data. */
export class DuplicateHeaderError extends Error {
  constructor(column: string) {
    super(`CSV header repeats column "${column}"; refusing to read or rewrite the catalogue until it is fixed`);
    this.name = 'DuplicateHeaderError';
  }
}

function findDuplicateHeader(headers: string[]): string | undefined {
  const seen = new Set<string>();
  for (const h of headers) {
    if (seen.has(h)) return h;
    seen.add(h);
  }
  return undefined;
}

/** The file changed on disk while a rewrite was being prepared; the caller reloads and retries. */
export class CatalogueChangedError extends Error {
  constructor() {
    super('Catalogue file changed during rewrite');
    this.name = 'CatalogueChangedError';
  }
}

/** How many ordinary pre-rewrite copies `.backups/` keeps. */
export const BACKUPS_KEPT = 5;
/** How many pinned copies (the file before a multi-request operation) `.backups/` keeps, apart from BACKUPS_KEPT. */
export const PINNED_BACKUPS_KEPT = 3;
export const BACKUP_DIR = '.backups';
/**
 * What follows `<base>.` in a backup's name: the stamp, then for a pinned copy the operation it was
 * taken before (`<stamp>.<operation>.pinned.csv`). The name is the only record of which operations
 * are already pinned, so it survives a restart.
 */
const BACKUP_TAIL = /^\d{8}-\d{6}-\d{3}(?:\.([A-Za-z0-9_-]{1,64})\.pinned)?\.csv$/;

/** `20261208-041817-123` (UTC): sorts by name in time order. */
function backupStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace('T', '-').replace('.', '-').slice(0, 19);
}

/** Error codes Windows gives a rename while another process holds the file (antivirus, indexer, Excel). */
export const RENAME_RETRY_CODES: ReadonlySet<string> = new Set(['EPERM', 'EBUSY', 'EACCES']);
const RENAME_BACKOFF_MS = [50, 100, 200, 400];

// Windows reports a file briefly held by antivirus/indexer/Excel as EPERM/EBUSY/EACCES on rename;
// retry those for a bounded ~750ms (graceful-fs does the same) and rethrow anything else at once.
export async function renameWithRetry({ rename, sleep }: Pick<FsHooks, 'rename' | 'sleep'>, from: string, to: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(from, to);
      return;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      const delay = RENAME_BACKOFF_MS[attempt]; // undefined once the retries are used up
      if (!code || !RENAME_RETRY_CODES.has(code) || delay === undefined) throw err;
      await sleep(delay);
    }
  }
}

// `headers` may hold null for a blank header cell: that position gets an empty cell, so the
// values after it stay under their own columns.
export function toCsvLine(row: Movie, headers: readonly (string | null)[]): string {
  const values = headers.map((h) => (h === null ? '' : (row as unknown as Record<string, string>)[h] ?? ''));
  return values.map((v) => escapeCsvField(sanitizeCsvValue(v))).join(',');
}

/**
 * The header of a catalogue file the app creates (`catalog-data-format`): every column the import
 * can fill, in the order of the catalogue the app grew up with. `CATALOGUE_COLUMNS` is only the
 * subset the UI reads. An existing file's header is never changed to match this.
 */
export const NEW_FILE_COLUMNS: readonly string[] = [
  'Movie ID', 'Name', 'Language', 'Runtime', 'Release Year', 'Genres', 'Director', 'Actors/Actresses',
  'Production Company', 'Production Country', 'Box Office Revenue', 'Budget', 'Popularity Score',
  'Vote Average', 'Vote Count', 'Keywords/Tags', 'Release Date', 'Date Added', 'IMDb ID', 'Original Title',
  'Overview', 'Collection', 'Music Director', 'Writer', 'Tagline', 'Spoken Languages', 'Poster URL',
  'Trailer URL', 'Certification', 'Streaming (IN)',
];

/** One name as a multi-valued cell stores it: trimmed, a comma (and the spaces around it) made one space. */
export function cleanName(name: string): string {
  return name.replace(/\s*,\s*/g, ' ').trim();
}

/**
 * A multi-valued catalogue cell (`catalog-data-format`): every name joined with ", ". The list has no
 * escaping, so a comma inside one name ("Example Films, Inc.") is replaced by a space first, or the
 * charts would split it into two fake categories (B147). Blank names are left out.
 */
export function joinNames(items: readonly { name?: string | null }[] | null | undefined): string {
  return (items ?? [])
    .map((item) => cleanName(item.name ?? ''))
    .filter((name) => name !== '')
    .join(', ');
}

/** The write side of the store; it only exists inside a queued op, so writes can't skip the queue. */
export interface CatalogueTx {
  /** Re-read the file if another writer changed it since the last load/write. */
  reloadIfChanged(): Promise<void>;
  /** Re-read the file unconditionally (a rewrite lost a race and must be redone on new contents). */
  reload(): Promise<void>;
  /**
   * Append one row, mapped onto the header on disk by position, and add it to memory. Returns the
   * row as stored (the file's columns only). Call right after reloadIfChanged().
   */
  append(row: Movie): Promise<Movie>;
  /**
   * Regenerate the whole file from `rows` (temp file + rename) and swap memory on success. Throws
   * CatalogueChangedError, leaving file and memory untouched, if another writer got there first.
   */
  rewrite(rows: Movie[], options?: RewriteOptions): Promise<void>;
}

export interface RewriteOptions {
  /**
   * The multi-request operation this rewrite belongs to (one bulk refresh or bulk delete sent in
   * chunks). The first backup made for an id the store hasn't backed up before is pinned.
   */
  operation?: string;
}

export interface CatalogueStatus {
  /** The boot load has finished, successfully or not. */
  ready: boolean;
  /** Set while the last load failed for any reason but a missing file; cleared by the next good load. */
  loadError: Error | null;
  count: number;
}

export interface CatalogueStore {
  /** Resolves once the boot load has finished (successfully or not). */
  ready: Promise<void>;
  /** Absolute path of the catalogue file (the raw download serves it). */
  filePath: string;
  status(): CatalogueStatus;
  /** Weak ETag for the current catalogue version; never repeats across restarts. */
  etag(): string;
  /** The current rows. A snapshot: writes replace the array, they never mutate it. */
  list(): readonly Movie[];
  /** First row with this `Movie ID`, via the index. */
  get(id: string): Movie | undefined;
  has(id: string): boolean;
  /** Reconcile with the file for a read; a failed reload is logged and the last copy kept. */
  reloadForRead(): Promise<void>;
  /** Run `fn` alone: every catalogue op that reads-then-writes or swaps memory goes through here. */
  enqueue<T>(fn: (tx: CatalogueTx) => Promise<T>): Promise<T>;
  /** Resolves once every op queued before the call has settled (graceful shutdown). */
  drain(): Promise<void>;
}

export interface CatalogueStoreOptions {
  csvPath: string;
  fsHooks?: Partial<FsHooks>;
  logger?: Logger;
  /** Test seam: awaited before the initial CSV load, so requests can be made while not ready. */
  onBeforeLoad?: () => Promise<void>;
}

export function createCatalogueStore(options: CatalogueStoreOptions): CatalogueStore {
  const { csvPath, fsHooks = {}, logger = console, onBeforeLoad } = options;
  const fsOps: FsHooks = {
    rename: fsHooks.rename ?? ((from, to) => fs.promises.rename(from, to)),
    stat: fsHooks.stat ?? ((p) => fs.promises.stat(p)),
    sleep: fsHooks.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms))),
    appendFile: fsHooks.appendFile ?? ((p, data) => fs.promises.appendFile(p, data, 'utf-8')),
    copyFile: fsHooks.copyFile ?? ((from, to) => fs.promises.copyFile(from, to)),
    readdir: fsHooks.readdir ?? ((dir) => fs.promises.readdir(dir)),
    unlink: fsHooks.unlink ?? ((p) => fs.promises.unlink(p)),
  };
  const backupDir = path.join(path.dirname(csvPath), BACKUP_DIR);
  const backupBase = path.basename(csvPath, path.extname(csvPath));
  // Only names this store wrote, so pruning never touches a user's own file: `null` for any other
  // name, `''` for an ordinary backup, else the operation a pinned backup was taken before.
  const pinnedFor = (n: string): string | null => {
    const m = n.startsWith(`${backupBase}.`) ? BACKUP_TAIL.exec(n.slice(backupBase.length + 1)) : null;
    return m ? m[1] ?? '' : null;
  };
  // Backup stamps only move forward, so two backups in one millisecond never share a name (the copy
  // would overwrite the earlier one).
  let lastBackupMs = 0;

  let movies: Movie[] = [];
  // Movie ID → first row with it (matches the old find() when ids repeat). Rebuilt on every swap.
  let index = new Map<string, Movie>();
  let isReady = false;
  // Set when a load fails for any reason but a missing file (which loads as empty), and cleared by
  // the next successful load: while set, the catalogue routes return 500 instead of serving an
  // empty list that looks like the user's data is gone.
  let loadError: Error | null = null;
  let csvHeaders: string[] = [];
  // The header as laid out on disk: csvHeaders plus null for each blank cell, in file order.
  // Appends write by position, so a blank column in the middle doesn't shift later values.
  let csvLayout: (string | null)[] = [];
  // Bumped on every load/mutation; drives the /api/movies ETag so clients revalidate cheaply.
  let catalogueVersion = 0;
  // Per-process prefix for the ETag: catalogueVersion restarts at 0 in every process, so without it
  // a validator cached from an earlier process could match different data after a restart.
  const bootId = crypto.randomUUID().slice(0, 8);

  // The CSV can also be changed by a hand edit or another program (Excel) while the server is
  // running, so the in-memory copy is only trusted while the file's stat fingerprint is unchanged.
  let fingerprint: FileFingerprint | null = null;
  let fileFormat: FileFormat = DEFAULT_FILE_FORMAT;

  function setMovies(rows: Movie[]): void {
    movies = rows;
    index = new Map();
    for (const m of rows) if (!index.has(m['Movie ID'])) index.set(m['Movie ID'], m);
  }

  async function statFingerprint(): Promise<FileFingerprint | null> {
    try {
      const st = await fsOps.stat(csvPath);
      return { mtimeMs: st.mtimeMs, size: st.size };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw err;
    }
  }

  function loadCatalogue(): Promise<{ movies: Movie[]; headers: string[]; layout: (string | null)[]; format: FileFormat }> {
    return new Promise((resolve, reject) => {
      const rows: Movie[] = [];
      let headers: string[] = [];
      let layout: (string | null)[] = [];
      // The first chunk (64 KiB) holds the BOM and the header line's ending.
      let format = DEFAULT_FILE_FORMAT;
      const stream = fs.createReadStream(csvPath);
      stream.once('data', (chunk: string | Buffer) => { format = detectFileFormat(Buffer.from(chunk)); });
      stream
        .on('error', (err: NodeJS.ErrnoException) => {
          if (err.code === 'ENOENT') resolve({ movies: [], headers: [], layout: [], format: DEFAULT_FILE_FORMAT });
          else reject(err);
        })
        .pipe(csv({
          // A cell that is empty once trimmed (e.g. Excel's trailing `,,`) names no column:
          // null makes csv-parser skip it, so it is neither a duplicate nor part of the catalogue.
          mapHeaders: ({ header }) => header.replace(/^\uFEFF/, '').trim() || null,
          mapValues: ({ header, value }) => normalizeStoredValue(value, header),
        }))
        .on('headers', (h: (string | null)[]) => {
          const named = h.filter((x): x is string => x !== null);
          const dup = findDuplicateHeader(named);
          if (dup !== undefined) {
            stream.destroy();
            reject(new DuplicateHeaderError(dup));
            return;
          }
          if (named.length < h.length) {
            logger.log(`Ignoring ${h.length - named.length} blank CSV header column(s); a rewrite will drop them`);
          }
          headers = named;
          layout = h;
        })
        .on('data', (row: Movie) => rows.push(row))
        .on('error', reject)
        .on('end', () => resolve({ movies: rows, headers, layout, format }));
    });
  }

  // Stat first, then read: if the file changes mid-read, the next check sees a newer
  // fingerprint and reloads again rather than trusting a half-old snapshot.
  async function reloadCatalogue(): Promise<void> {
    const fp = await statFingerprint();
    const loaded = await loadCatalogue();
    setMovies(loaded.movies);
    csvHeaders = loaded.headers;
    csvLayout = loaded.layout;
    fileFormat = loaded.format;
    fingerprint = fp;
    catalogueVersion++;
    if (loadError) {
      loadError = null;
      logger.log(`CSV loaded after an earlier failure — ${movies.length} movies`);
    }
  }

  // While a load error is set, always reload: a failed load never recorded a fingerprint, so a
  // broken file deleted afterwards (null vs null) would otherwise look unchanged and never recover.
  async function reloadIfChanged(): Promise<void> {
    if (loadError || !sameFingerprint(await statFingerprint(), fingerprint)) await reloadCatalogue();
  }

  // A stat taken around a committed write: it must not fail the request, so a failure is logged and
  // gives null (no fingerprint), which makes the next reloadIfChanged() re-read the file.
  async function statAfterWrite(file: string): Promise<FileFingerprint | null> {
    try {
      const st = await fsOps.stat(file);
      return { mtimeMs: st.mtimeMs, size: st.size };
    } catch (err) {
      logger.error('Could not stat CSV after write; will reload on next operation:', describeError(err));
      return null;
    }
  }

  // Runs after a write and memory swap have both succeeded. `written` is the fingerprint of exactly
  // what this write left on disk, or null when that isn't certain (B298: another writer may have got
  // in around it), so the next operation reloads instead of trusting memory.
  function markWritten(written: FileFingerprint | null): void {
    catalogueVersion++;
    fingerprint = written;
  }

  // Caller holds the op queue and has just run reloadIfChanged(), so csvHeaders matches the header
  // currently on disk (including columns another tool may have added). Row fields with no matching
  // header column are dropped, header columns the row lacks are left empty, and blank header cells
  // get an empty cell (csvLayout) so later values keep their columns.
  async function appendRow(row: Movie): Promise<Movie> {
    const before = await statFingerprint();
    const size = before?.size ?? 0;
    if (size > 0 && csvHeaders.length === 0) {
      throw new Error('CSV file exists but its header could not be read; refusing to append');
    }
    // A new file: the full column set in order, then any other keys the row has.
    const newHeader = (): string[] => {
      const known = new Set<string>(NEW_FILE_COLUMNS);
      return [...NEW_FILE_COLUMNS, ...Object.keys(row).filter((k) => !known.has(k))];
    };
    const headers = size > 0 ? csvLayout : newHeader();
    // A missing or empty file probed as DEFAULT_FILE_FORMAT, so fileFormat is right for a new file too.
    const { eol } = fileFormat;
    let prefix = '';
    if (size > 0) {
      // Hand-edited / Excel-saved files may lack a trailing newline; without this the new row
      // would be glued onto the last existing row.
      const fh = await fs.promises.open(csvPath, 'r');
      try {
        const buf = Buffer.alloc(1);
        await fh.read(buf, 0, 1, size - 1);
        if (buf[0] !== 0x0a) prefix = eol;
      } finally {
        await fh.close();
      }
    }
    const lines: string[] = [];
    if (size === 0) lines.push(headers.map((h) => escapeCsvField(h ?? '')).join(','));
    lines.push(toCsvLine(row, headers));
    const text = prefix + lines.join(eol) + eol;
    await fsOps.appendFile(csvPath, text);
    if (size === 0) {
      csvHeaders = headers as string[];
      csvLayout = headers;
    }
    // Serve what was written (the file's columns), so memory matches what a reload gives.
    const stored = projectRow(row, csvHeaders);
    setMovies([...movies, stored]);
    // Memory is the file only if the file was still the one memory was loaded from when this append
    // began, and grew by exactly these bytes since; a write by another program before or after the
    // append shows up as a different starting stat or a different size, and leaves no fingerprint.
    const after = await statAfterWrite(csvPath);
    const onlyOurs = after !== null && sameFingerprint(before, fingerprint) && after.size === size + Buffer.byteLength(text, 'utf8');
    markWritten(onlyOurs ? after : null);
    return stored;
  }

  // A rewrite is lossy by design (blank columns, stray cells, legacy N/A are dropped), and the file
  // is the user's only copy: keep the file as it was before each rewrite. A failed copy throws, so
  // the rewrite doesn't happen; a failed prune only logs. A missing file (nothing to lose) is skipped.
  // The first backup of a multi-request operation (a bulk refresh or delete sent in chunks) is pinned:
  // kept apart from the BACKUPS_KEPT rotation, so the file as it was before the whole operation
  // survives however many chunks follow. "First" is read from the folder (no pinned name for this
  // operation yet), so a failed first copy pins on the retry and a restart mid-operation pins nothing new.
  async function backupBeforeRewrite(operation?: string): Promise<void> {
    if ((await statFingerprint()) === null) return;
    const pin = operation !== undefined
      && !(await fsOps.readdir(backupDir).catch((): string[] => [])).some((n) => pinnedFor(n) === operation);
    lastBackupMs = Math.max(Date.now(), lastBackupMs + 1);
    await fs.promises.mkdir(backupDir, { recursive: true });
    await fsOps.copyFile(csvPath, path.join(backupDir, `${backupBase}.${backupStamp(new Date(lastBackupMs))}${pin ? `.${operation}.pinned` : ''}.csv`));
    try {
      const names = (await fsOps.readdir(backupDir)).sort();
      const old = [
        ...names.filter((n) => pinnedFor(n) === '').slice(0, -BACKUPS_KEPT),
        ...names.filter((n) => pinnedFor(n)).slice(0, -PINNED_BACKUPS_KEPT),
      ];
      for (const name of old) await fsOps.unlink(path.join(backupDir, name));
    } catch (err) {
      logger.error('Could not prune old catalogue backups:', describeError(err));
    }
  }

  // The whole file is regenerated from `rows`, written to a uniquely named temp file first and
  // renamed into place so a crash mid-write can't leave the CSV truncated or half-written. Throws
  // CatalogueChangedError (temp file removed, target untouched) if another tool changed the file
  // since it was last read. Memory is swapped only after the rename succeeds.
  async function rewriteFile(rows: Movie[], { operation }: RewriteOptions = {}): Promise<void> {
    const headers = csvHeaders.length ? csvHeaders : [...NEW_FILE_COLUMNS];
    // No duplicate-header check here: loadCatalogue already rejects one, and NEW_FILE_COLUMNS can't repeat.
    const lines = [headers.map(escapeCsvField).join(',')];
    for (const movie of rows) lines.push(toCsvLine(movie, headers));
    const { bom, eol } = fileFormat;
    await backupBeforeRewrite(operation);
    const tmpPath = `${csvPath}.${process.pid}.${Date.now()}.tmp`;
    let written: FileFingerprint | null;
    try {
      await fs.promises.writeFile(tmpPath, (bom ? UTF8_BOM : '') + lines.join(eol) + eol, 'utf-8');
      if (!sameFingerprint(await statFingerprint(), fingerprint)) throw new CatalogueChangedError();
      // The fingerprint of what we wrote, taken from the temp file (a rename keeps size and mtime): a
      // stat after the rename could already include another program's write and hide it (B298).
      written = await statAfterWrite(tmpPath);
      await renameWithRetry(fsOps, tmpPath, csvPath);
    } catch (err) {
      await fs.promises.unlink(tmpPath).catch(() => undefined);
      throw err;
    }
    setMovies(rows);
    markWritten(written);
  }

  const tx: CatalogueTx = {
    reloadIfChanged,
    reload: reloadCatalogue,
    append: appendRow,
    rewrite: rewriteFile,
  };

  // Serializes every catalogue operation that reads-then-writes the file or swaps in-memory
  // state (imports, deletes, and the reload check on reads), so they can't interleave. A failed
  // op rejects only its own caller; the chain itself always continues.
  let opChain: Promise<unknown> = Promise.resolve();
  function enqueue<T>(fn: (tx: CatalogueTx) => Promise<T>): Promise<T> {
    const run = opChain.then(() => fn(tx));
    opChain = run.catch(() => undefined);
    return run;
  }

  const ready = enqueue(async () => {
    if (onBeforeLoad) await onBeforeLoad();
    await reloadCatalogue();
  })
    .then(() => logger.log(`CSV loaded — ${movies.length} movies`))
    .catch((err: unknown) => {
      loadError = err instanceof Error ? err : new Error(describeError(err));
      logger.error('Failed to load CSV:', describeError(err));
    })
    .finally(() => { isReady = true; });

  // Read-only routes reconcile with the file too, but a failed reload just serves the last copy.
  // An unchanged file needs no queue slot: only the stat runs outside the queue, never a reload.
  async function reloadForRead(): Promise<void> {
    try {
      if (!loadError && sameFingerprint(await statFingerprint(), fingerprint)) return;
      await enqueue(reloadIfChanged);
    } catch (err) {
      logger.error('Failed to reload CSV, serving last loaded copy:', describeError(err));
    }
  }

  return {
    ready,
    filePath: csvPath,
    status: () => ({ ready: isReady, loadError, count: movies.length }),
    etag: () => `W/"${bootId}-v${catalogueVersion}"`,
    list: () => movies,
    get: (id) => index.get(id),
    has: (id) => index.has(id),
    reloadForRead,
    enqueue,
    drain: () => enqueue(async () => undefined),
  };
}
