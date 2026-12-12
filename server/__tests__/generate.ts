// Seeded generators for property tests (catalogue-roundtrip-properties). No dependency: mulberry32
// plus a value alphabet chosen from the bugs this layer has had (B147, B181, the BOM gotcha, blank
// header cells). The default seeds are fixed, so every run (and CI) tests the same cases;
// MOVIE_DASH_SEED=<n> replays one seed.
import { NEW_FILE_COLUMNS } from '../catalogueStore';
import { FORMULA_PREFIXES } from '../../src/utils/csvEscape';
import { csvLine, type CsvFileSpec } from './helpers';

export type Rand = () => number;

/** mulberry32: a tiny 32-bit PRNG, uniform in [0, 1). Good enough for test inputs. */
export function mulberry32(seed: number): Rand {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How many seeds a property runs by default (tuned so roundtrip.test.ts stays under ~5 s). */
export const DEFAULT_SEED_COUNT = 50;

/** `1..count`, or only `MOVIE_DASH_SEED` when it is set (a whole number; anything else throws). */
export function seeds(count = DEFAULT_SEED_COUNT, env: NodeJS.ProcessEnv = process.env): number[] {
  const raw = env.MOVIE_DASH_SEED?.trim();
  if (raw) {
    if (!/^\d+$/.test(raw)) throw new Error(`MOVIE_DASH_SEED must be a whole number, got ${JSON.stringify(raw)}`);
    return [Number(raw)];
  }
  return Array.from({ length: count }, (_, i) => i + 1);
}

/** A failure's seed, with how to replay it. */
export const seedLabel = (seed: number): string => `seed ${seed} (replay: MOVIE_DASH_SEED=${seed})`;

/** How a failing case names itself, so it can be replayed and pasted into a fixed regression test. */
export function caseLabel(seed: number, column: string, value: string): string {
  return `${seedLabel(seed)}, column ${JSON.stringify(column)}, value ${JSON.stringify(value)}`;
}

export const int = (rand: Rand, min: number, max: number): number => min + Math.floor(rand() * (max - min + 1));
export const pick = <T>(rand: Rand, items: readonly T[]): T => items[Math.floor(rand() * items.length)];

// Every special character is built from its code point, never typed as an escape (CLAUDE.md
// "Known gotchas": editing tools turn the BOM escape into a literal invisible character).
const ch = (...codes: number[]) => String.fromCodePoint(...codes);
const BOM_CHAR = ch(0xfeff);
const RTL_MARK = ch(0x200f);

/** The pieces a value is built from. */
export const PIECES: readonly string[] = [
  ',', '"', '""', '\n', '\r', '\r\n', '\t', ' ', '  ',
  '=', '+', '-', '@', "'", "''",
  BOM_CHAR,
  ch(0x1f3ac), // clapper board (a surrogate pair)
  ch(0x1f469, 0x200d, 0x1f469, 0x200d, 0x1f467), // a ZWJ family emoji
  ch(0x5e9, 0x5dc, 0x5d5, 0x5dd), // Hebrew, right-to-left
  RTL_MARK,
  ch(0xe9), // é
  'N/A', 'Drama', 'Example Films, Inc.', 'en', 'EN', '1999', '-1', '7.0',
];

/** One generated cell value (raw, as a user or TMDB would have it). */
export function genValue(rand: Rand): string {
  const r = rand();
  if (r < 0.1) return '';
  if (r < 0.15) return pick(rand, [' ', '  ', '\t', ' \t ']);
  if (r < 0.2) return 'N/A';
  if (r < 0.23) {
    // Whole pieces only: slicing could split a surrogate pair, which no real value contains.
    let long = '';
    while (long.length < 2000) long += pick(rand, PIECES);
    return long;
  }
  // Already escaped: a leading apostrophe before a formula character.
  if (r < 0.3) return "'".repeat(int(rand, 1, 2)) + pick(rand, FORMULA_PREFIXES) + pick(rand, PIECES);
  return Array.from({ length: int(rand, 1, 6) }, () => pick(rand, PIECES)).join('');
}

/** A row with a generated value for every named column. */
export function genRow(rand: Rand, header: readonly string[]): Record<string, string> {
  return Object.fromEntries(header.filter((h) => h !== '').map((h) => [h, genValue(rand)]));
}

/** A line quoting every cell, as some tools write: the app's reader must accept it, its writer needn't produce it. */
export function quoteAllLine(header: readonly string[], record: Record<string, string>): string {
  return csvLine(header, record, (v) => `"${v.replace(/"/g, '""')}"`);
}

export interface GeneratedFile {
  spec: Required<CsvFileSpec>;
  /** The raw values of each data row, in file order. */
  records: Record<string, string>[];
}

/** A whole catalogue file: BOM or not, LF or CRLF, a trailing newline or not, sometimes a blank header cell. */
export function genFile(rand: Rand, maxRows = 4): GeneratedFile {
  const header = [...NEW_FILE_COLUMNS];
  if (rand() < 0.2) header.splice(int(rand, 0, header.length), 0, '');
  const records = Array.from({ length: int(rand, 0, maxRows) }, () => genRow(rand, header));
  const rows = records.map((rec) => (rand() < 0.25 ? quoteAllLine(header, rec) : rec));
  return {
    spec: {
      header,
      rows,
      bom: rand() < 0.5,
      eol: rand() < 0.5 ? '\r\n' : '\n',
      trailingNewline: rand() < 0.8,
    },
    records,
  };
}
