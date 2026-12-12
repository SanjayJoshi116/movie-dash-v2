## Context

See proposal.md for the bug. Three helpers in `src/utils/statsHelpers.ts` build plain `{}`
accumulators keyed by catalogue names:

```
groupByField  acc[name] = (acc[name] ?? 0) + 1        'constructor' → Object fn → "function…1"
averagesBy    (sums[key] ??= { sum, count })          'constructor' → Object fn, sum on a function
medianBy      (values[key] ??= []).push(v)            '__proto__'   → sets the prototype, key gone
```

Every caller reads the result through `Object.entries`/`Object.keys`/`topN`/`topNWithOther`
(checked 2026-12-11: no `record[name]` reads or `in` checks on these results), so the fix can stay
inside the three functions. `topNWithOther` already rebuilds with `Object.fromEntries`, which
defines own properties, so it is safe.

## Goals / Non-Goals

**Goals:** correct numbers for any name; unchanged return types and key order.

**Non-Goals:** changing the result type to `Map` for callers; the "Other"/"Unknown" sentinel labels
(IDEAS.md K P3.2, removed); tie-breaking (ties keep catalogue order, the app-wide rule).

## Decisions

- **`Map` inside, `Object.fromEntries` out.** A `Map` has no inherited keys and keeps insertion
  order, so the returned record's key order (first appearance in catalogue order) is the same as
  today and `topN`'s "ties keep insertion order" still holds. *Alternative:* `Object.create(null)`
  — fixes `constructor`/`toString`, but `__proto__` assigned with `[]` on a null-prototype object is
  an ordinary key only because there is no setter; it works, yet it relies on a subtlety a later
  edit could undo, and the type is still a plain record. `Map` makes the intent obvious.
- **Return type unchanged** (`Record<string, …>`). Turning every caller onto `Map` touches ~20
  call sites for no behaviour gain.

## Risks / Trade-offs

- [A future helper reintroduces the pattern] → the unit tests cover these three; the
  `stats-helpers-tidy` change moves nothing that accumulates. A lint rule for "computed write on an
  object literal accumulator" would be too noisy; not added.
- [`Object.fromEntries` with a `__proto__` key] → it defines an own data property (CreateDataProperty),
  verified in the tests by reading the entry back through `Object.entries`.
