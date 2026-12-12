// Seeded random sequences of concurrent catalogue operations (catalogue-concurrency-model), checked
// against invariants after every step rather than one expected file: the server's queue order for
// concurrent requests isn't observable from the client, and every invariant below holds for any
// serial order. File-system hooks yield 0–3 turns before each call; external writers (a hand edit,
// an Excel save) run synchronously at a quiet point. No timers anywhere.
// A failure names its seed and step: `MOVIE_DASH_SEED=<n> npx tsx --test server/__tests__/concurrency-model.test.ts`.
// The same seed replays the same operations; the interleaving can differ with real I/O timing, so a
// seed that fails only sometimes is itself a finding (an invariant that depends on timing).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BACKUP_DIR, BACKUPS_KEPT, NEW_FILE_COLUMNS } from '../catalogueStore';
import type { TmdbClient } from '../tmdb';
import type { Movie } from '../../src/types/movie';
import {
  appendRowExternally, csvFile, csvLine, openStore, pausingFsHooks, postJson, request, rewriteExternally, row, serverPool,
  silentLogger, tmdbDetails, turns,
} from './helpers';
import { int, mulberry32, pick, seedLabel, seeds, type Rand } from './generate';

const SEED_COUNT = 10;
const STEPS = 25;
/** At most this many external writes per batch: each can make one rewrite retry, and a rewrite gets 3 attempts. */
const MAX_EXTERNAL_PER_BATCH = 2;
const SEED_ROWS = 8;
/** Imports draw from 1..IMPORT_RANGE, overlapping the seed rows, so 409s happen. External rows use 100+. */
const IMPORT_RANGE = 12;
const EXTERNAL_ID_BASE = 100;

/** The statuses each operation may answer with in this test (no faults are injected). */
const ALLOWED = {
  import: [201, 409],
  delete: [200, 404],
  bulkDelete: [200],
  restore: [201, 404, 409],
  refresh: [200],
  list: [200],
  // Not HTTP: another program's write.
  externalAppend: [0],
  externalRewrite: [0],
} as const satisfies Record<string, readonly number[]>;

type OpKind = keyof typeof ALLOWED;
interface Op { kind: OpKind; ids: string[] }
interface Outcome { op: Op; status: number; body: unknown }

const start = serverPool();

/** TMDB stub: every `/movie/:id` answers after a few turns, with an Overview that changes each call, so a lost refresh is visible. */
function changingTmdb(rand: Rand): TmdbClient {
  let calls = 0;
  return {
    async get<T>(p: string): Promise<T> {
      const m = p.match(/^\/movie\/(\d+)$/);
      if (!m) throw new Error(`no stub route for ${p}`);
      await turns(int(rand, 0, 3));
      return tmdbDetails(Number(m[1]), { overview: `Refreshed ${++calls}` }) as T;
    },
  };
}

/** Rows as the file holds them, read with the server's own loader (a fresh store). */
async function fileRows(csvPath: string): Promise<Movie[]> {
  return [...(await openStore(csvPath)).list()];
}

const hasTmp = (dir: string) => fs.readdirSync(dir).some((n) => n.endsWith('.tmp'));

/**
 * Wait (in turns) for a point where no server write is mid-way: no append running and no rewrite
 * between its temp file and its rename. A write landing inside that last window can't be detected by
 * any stat-based check (the rename replaces the file whatever happened to it), so external writers
 * stay out of it; everywhere else they are fair game.
 */
async function quietPoint(dir: string, appendsInFlight: () => number): Promise<void> {
  for (let i = 0; i < 10_000; i++) {
    if (appendsInFlight() === 0 && !hasTmp(dir)) return;
    await turns(1);
  }
  throw new Error('the server never reached a quiet point');
}

describe('catalogue concurrency model (seeded random sequences)', () => {
  for (const seed of seeds(SEED_COUNT)) {
    it(`seed ${seed}: invariants hold after every step`, async () => {
      const rand = mulberry32(seed);
      const seedRows = Array.from({ length: SEED_ROWS }, (_, i) =>
        row({ 'Movie ID': String(i + 1), Name: `Seed ${i + 1}` }));
      const fsPause = pausingFsHooks(() => int(rand, 0, 3));
      const { baseUrl, dir, csvPath } = await start({
        csv: csvFile({ header: NEW_FILE_COLUMNS, rows: seedRows }),
        tmdbApiKey: 'test-key',
        tmdb: changingTmdb(rand),
        fsHooks: fsPause.hooks,
        rateLimitPerMinute: 1_000_000,
        logger: silentLogger,
      });

      // What must be true of each id, from answers whose effect is certain: 'present' or 'absent'.
      // Absent from the map = no claim (never touched, or a batch held operations pulling both ways).
      const expected = new Map<string, 'present' | 'absent'>();
      for (const r of seedRows) expected.set(r['Movie ID'], 'present');
      const knownIds = new Set<string>(seedRows.map((r) => r['Movie ID']));
      let externalCount = 0;

      const randomIds = (min: number, max: number): string[] => {
        const pool = [...knownIds];
        return Array.from({ length: int(rand, min, max) }, () => pick(rand, pool));
      };

      const genOp = (externalsLeft: number): Op => {
        const r = rand();
        if (r < 0.2) return { kind: 'import', ids: [String(int(rand, 1, IMPORT_RANGE))] };
        if (r < 0.35) return { kind: 'delete', ids: randomIds(1, 1) };
        if (r < 0.45) return { kind: 'bulkDelete', ids: randomIds(1, 5) };
        if (r < 0.55) return { kind: 'restore', ids: randomIds(1, 1) };
        if (r < 0.65) return { kind: 'refresh', ids: randomIds(1, 3) };
        if (r < 0.8 && externalsLeft > 0) {
          if (rand() < 0.6) {
            const id = String(EXTERNAL_ID_BASE + ++externalCount);
            knownIds.add(id);
            return { kind: 'externalAppend', ids: [id] };
          }
          return { kind: 'externalRewrite', ids: randomIds(1, 1) };
        }
        return { kind: 'list', ids: [] };
      };

      const runOp = async (op: Op): Promise<Outcome> => {
        await turns(int(rand, 0, 3));
        const [id] = op.ids;
        if (op.kind === 'externalAppend') {
          await quietPoint(dir, fsPause.appendsInFlight);
          appendRowExternally(csvPath, csvLine(NEW_FILE_COLUMNS, row({ 'Movie ID': id, Name: `External ${id}` })));
          return { op, status: 0, body: null };
        }
        if (op.kind === 'externalRewrite') {
          // Ids and names never hold a comma or a quote here, so a line starts `<id>,<name>,`.
          const edit = (text: string) => text.split('\n')
            .map((line) => (line.startsWith(`${id},`) ? line.replace(/^([^,]*),([^,]*),/, '$1,$2 (edited),') : line))
            .join('\n');
          for (;;) {
            await quietPoint(dir, fsPause.appendsInFlight);
            if (rewriteExternally(csvPath, edit)) break;
            await turns(1);
          }
          return { op, status: 0, body: null };
        }
        const send = {
          import: () => postJson(baseUrl, '/api/tmdb/import', { movieId: Number(id) }),
          delete: () => request(baseUrl, `/api/movies/${encodeURIComponent(id)}`, { method: 'DELETE' }),
          bulkDelete: () => postJson(baseUrl, '/api/movies/bulk-delete', { ids: op.ids }),
          restore: () => postJson(baseUrl, `/api/movies/${encodeURIComponent(id)}/restore`, {}),
          refresh: () => postJson(baseUrl, '/api/movies/refresh', { ids: op.ids }),
          list: () => request(baseUrl, '/api/movies'),
        };
        const res = await send[op.kind]();
        if (op.kind === 'import' && res.status === 201) knownIds.add(id);
        return { op, status: res.status, body: op.kind === 'list' ? null : res.body };
      };

      for (let step = 1; step <= STEPS; step++) {
        let externalsLeft = MAX_EXTERNAL_PER_BATCH;
        const batch = Array.from({ length: int(rand, 2, 5) }, () => {
          const op = genOp(externalsLeft);
          if (op.kind === 'externalAppend' || op.kind === 'externalRewrite') externalsLeft--;
          return op;
        });
        const outcomes = await Promise.all(batch.map(runOp));
        const where = `${seedLabel(seed)}, step ${step}, batch ${JSON.stringify(batch)}`;

        // Every answer is one the route documents.
        for (const o of outcomes) {
          assert.ok((ALLOWED[o.op.kind] as readonly number[]).includes(o.status), `${o.op.kind} answered ${o.status} ${JSON.stringify(o.body)}: ${where}`);
        }

        // What this batch settled, per id. Pulls both ways in one batch (order unknown) → no claim.
        const pulls = new Map<string, Set<'present' | 'absent'>>();
        const pull = (id: string, to: 'present' | 'absent') => {
          if (!pulls.has(id)) pulls.set(id, new Set());
          pulls.get(id)?.add(to);
        };
        for (const { op, status, body } of outcomes) {
          if (op.kind === 'externalAppend') pull(op.ids[0], 'present');
          if (op.kind === 'import' && status === 201) pull(op.ids[0], 'present');
          if (op.kind === 'restore' && status === 201) pull(op.ids[0], 'present');
          if (op.kind === 'delete' && status === 200) pull(op.ids[0], 'absent');
          if (op.kind === 'bulkDelete' && status === 200) {
            for (const id of (body as { deleted: string[] }).deleted) pull(id, 'absent');
          }
        }
        for (const [id, ways] of pulls) {
          if (ways.size === 1) expected.set(id, [...ways][0]);
          else expected.delete(id);
        }

        // The file and the listed catalogue agree.
        const listed = await request<Movie[]>(baseUrl, '/api/movies');
        assert.equal(listed.status, 200, `GET /api/movies after the step: ${where}`);
        const onDisk = await fileRows(csvPath);
        assert.deepEqual(listed.body, onDisk, `the listed catalogue differs from the file: ${where}`);

        // No id twice.
        const ids = onDisk.map((m) => m['Movie ID']);
        const dup = ids.find((id, i) => ids.indexOf(id) !== i);
        assert.equal(dup, undefined, `id ${dup} is in the file twice: ${where}`);

        // Rows added (by the app or another program) stay; deleted rows stay deleted unless restored.
        const present = new Set(ids);
        for (const [id, state] of expected) {
          assert.equal(present.has(id), state === 'present', `id ${id} should be ${state}: ${where}`);
        }

        // No temp file left, no more backups than the limit.
        assert.equal(hasTmp(dir), false, `a temp file was left beside the catalogue: ${where}`);
        const backups = path.join(dir, BACKUP_DIR);
        const kept = fs.existsSync(backups) ? fs.readdirSync(backups).length : 0;
        assert.ok(kept <= BACKUPS_KEPT, `${kept} backups kept (limit ${BACKUPS_KEPT}): ${where}`);
      }
    });
  }
});
