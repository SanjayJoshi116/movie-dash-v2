/**
 * `fn` over every item with at most `limit` calls in flight; results in input order. A rejected
 * call rejects the whole map, so callers that want per-item outcomes catch inside `fn`.
 */
export async function mapWithConcurrency<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  // One iterator shared by every worker: each takes the next unclaimed item.
  const entries = items.entries();
  const worker = async () => {
    for (const [i, item] of entries) results[i] = await fn(item);
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
