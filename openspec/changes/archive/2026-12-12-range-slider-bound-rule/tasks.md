## 1. Pure rule

- [x] 1.1 `src/utils/filterSpans.ts`: `SliderTrack` (`min`, `max`, `step`, optional `toSlider`/`fromSlider`), `keepUntouchedBounds(value, next, track)` and `boundAt(value, position, track)`, moved unchanged from `RangeSlider.tsx` (comments kept: match by index first, then the other bound, each committed bound used once; positions on a scaled track)
- [x] 1.2 `src/components/RangeSlider.tsx`: build the track once per render and call the two functions; no other change

## 2. Tests

- [x] 2.1 `tests/unit/filterSpans.test.ts`: one handle moved; crossed handles (untouched bound at the other index); both moved; off-step bound (3.999 on a 0.1 track) kept; same value at both ends; log track from `logScale` (positions compared, a moved end converted back, an untouched exact dollar bound kept); `boundAt` returns the exact committed bound for a handle on it and the position's value otherwise
- [x] 2.2 Mutation check: temporarily drop the "then the other bound" branch and confirm the crossed-handles case fails; revert

## 3. Doc and records

- [x] 3.1 `src/hooks/useLatest.ts`: one sentence on why it isn't `useEffectEvent` (callable only from effects; Chart.js callbacks and DOM handlers read these values)
- [x] 3.2 CLAUDE.md (range sliders paragraph: the rule's home and its unit tests), CHANGELOG, IDEAS.md Batch N P2.1 and P3.2 ✅ Done
- [x] 3.3 Tag the two new scenarios with `// spec: movie-browsing | <Scenario>` in `tests/unit/filterSpans.test.ts`

## 4. Verify

- [x] 4.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/filterSpans.test.ts`, `npx eslint` on the changed files, `npm run type-check`, `npm run check:spec-tests`, and the e2e range tests: `npx playwright test --project=chromium --grep "slider|range|Revenue"`
