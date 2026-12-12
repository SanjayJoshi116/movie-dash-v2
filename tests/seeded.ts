// Seeded randomness shared by the property tests: the server round-trip/concurrency generators
// (server/__tests__/generate.ts re-exports these) and the filter-pipeline unit test. One copy, so
// MOVIE_DASH_SEED means the same thing everywhere. No dependency, no server or app imports.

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

export const int = (rand: Rand, min: number, max: number): number => min + Math.floor(rand() * (max - min + 1));
export const pick = <T>(rand: Rand, items: readonly T[]): T => items[Math.floor(rand() * items.length)];
