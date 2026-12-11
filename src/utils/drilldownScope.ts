import type { FilterState, ListFilterKey } from '../types/movie';
import { LIST_FACETS, RANGE_FACETS, isMatchAll } from './filterFacets';

// A Stats drill-down merges the clicked element (`preset`, e.g. `{ genres: ['Comedy'] }`) with the
// page's scope (`stats-scope-in-address`), so the Movies page lists exactly the movies behind it.
// Pure, so every branch is unit-tested (`tests/unit/drilldownScope.test.ts`).

export type DrilldownResult =
  | { kind: 'ok'; filters: FilterState }
  /** The element can't be inside the scope (e.g. a decade outside the year range): do nothing. */
  | { kind: 'empty' }
  /** Movies filters can't express "this value, within the scope's other values": explain instead. */
  | { kind: 'inexpressible'; facet: ListFilterKey; value: string };

function intersect(a: [number, number] | null, b: [number, number] | null): [number, number] | null | 'none' {
  if (!a) return b;
  if (!b) return a;
  const lo = Math.max(a[0], b[0]);
  const hi = Math.min(a[1], b[1]);
  return lo <= hi ? [lo, hi] : 'none';
}

/**
 * `scope` ∩ `preset`. Ranges intersect (no overlap → `empty`); the scope's search is kept. For each
 * list filter the preset sets, with scope values S and preset values P:
 * - S empty → P, "any";
 * - S in "all" mode → S ∪ P, "all";
 * - S "any" with one value: P = S → S; else a multi-valued filter → S ∪ P, "all"; a single-valued
 *   one (language, director) → `empty` (no movie holds two, so the chart couldn't show it);
 * - S "any" with two or more values: P ⊆ S → P, "any"; else `inexpressible`.
 * Outside Stats there is no scope: callers pass `DEFAULT_FILTERS`, which gives the preset as is.
 */
export function mergeDrilldown(scope: FilterState, preset: Partial<FilterState>): DrilldownResult {
  const filters: FilterState = { ...scope, matchAll: [...scope.matchAll] };
  const setMode = (key: ListFilterKey, all: boolean) => {
    filters.matchAll = filters.matchAll.filter((k) => k !== key);
    if (all) filters.matchAll.push(key);
  };

  for (const range of RANGE_FACETS) {
    if (!(range.key in preset)) continue;
    const merged = intersect(preset[range.key] ?? null, scope[range.key]);
    if (merged === 'none') return { kind: 'empty' };
    filters[range.key] = merged;
  }

  for (const facet of LIST_FACETS) {
    const picked = preset[facet.key];
    if (!picked || picked.length === 0) continue;
    const s = scope[facet.key];
    const inScope = picked.every((v) => s.includes(v));
    const union = [...s, ...picked.filter((v) => !s.includes(v))];
    if (s.length === 0) {
      filters[facet.key] = [...picked];
      setMode(facet.key, false);
    } else if (isMatchAll(scope, facet)) {
      filters[facet.key] = union;
    } else if (s.length === 1) {
      if (inScope) continue;
      if (!facet.multi) return { kind: 'empty' };
      filters[facet.key] = union;
      setMode(facet.key, true);
    } else {
      if (!inScope) return { kind: 'inexpressible', facet: facet.key, value: picked.find((v) => !s.includes(v))! };
      filters[facet.key] = [...picked];
      setMode(facet.key, false);
    }
  }
  return { kind: 'ok', filters };
}
