## Context

`ci.yml` has two jobs (`build-and-test`, `server-and-unit-windows`), `permissions: contents: read`, actions at `@v4`, `node-version: 22`. `package.json` has `engines.node >=22.22.0`, `@types/node ^22.13.10` and `allowScripts: { "esbuild@0.28.1": true }`, which `tests/unit/allowScripts.test.ts` ties to the lockfile's esbuild. No `.nvmrc`, `.npmrc` or `.github/dependabot.yml`. Latest action releases (git ls-remote, 2026-12-12): checkout v7.0.1 `3d3c42e5aac5ba805825da76410c181273ba90b1`, setup-node v7.2.0 `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`, upload-artifact v7.0.2 `cf430e030ddbb5b0abf93d22962f4752f3646cd9` (lightweight tags; re-check when applying).

## Goals / Non-Goals

**Goals:** pinned actions, weekly updates, bounded runs, one Node version, a unit test guarding all of it.

**Non-Goals:** splitting CI into parallel jobs (Batch O P3.2, not proposed: each job repeats `npm ci`, and push-to-red time isn't a problem today); auto-merging update PRs; changing what CI runs.

## Decisions

- **Pin to v7** (user's choice): one bump now, then Dependabot keeps SHAs current. v4 → v7 changes the actions' own Node runtime and upload-artifact's artifact handling; the first CI run after the change is the check (the artifact upload uses only `name`, `path`, `retention-days`, which v7 keeps).
- **Dependabot groups**: npm weekly with groups `build-tools` (vite, esbuild, tsx, @vitejs/*, rolldown*) and `minor-and-patch` (the rest); github-actions weekly, all grouped. The `allowScripts` entry can't be updated by Dependabot: an esbuild move fails `allowScripts.test.ts` in that PR, which is the intended signal (CLAUDE.md says to bump both together).
- **Concurrency**: `group: ci-${{ github.ref }}`, `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}` — CLAUDE.md records "CI green on <commit>" for main pushes, so main runs must finish.
- **Time limits**: `build-and-test` 45 min (a full run takes about 20), `server-and-unit-windows` 20 min.
- **Node 24.20.0 in `.nvmrc`** (user's choice): the developer's version and the current LTS. `engines: ">=24.20.0"`, `.npmrc` `engine-strict=true`; `@types/node` `^24`. CI `actions/setup-node` with `node-version-file: .nvmrc`.
- **The check is a unit test** (`tests/unit/ciConfig.test.ts`, no YAML dependency: line-based reading is enough for these files): every `uses:` is `owner/repo@<40 hex>` followed by `# vX.Y.Z`; every job has `timeout-minutes`; `concurrency` as above; every `setup-node` step has `node-version-file: .nvmrc` and no `node-version`; `dependabot.yml` lists `npm` and `github-actions` with `interval: weekly` and groups; `.nvmrc`'s version satisfies `engines` and `.npmrc` sets `engine-strict=true`.

## Risks / Trade-offs

- `@types/node` 24 may type a Node API differently: `npm run type-check` and `type-check:server` decide; fix call sites if needed. Found when applying: it no longer adds `Array.prototype.at` to ES2020 targets, which `server/__tests__/persistence.test.ts` uses once; `typescript-tighten` raises the server target to ES2023, which types it, so the two changes land together.
- Contributors on Node 22 must upgrade before `npm install` works; intended, and README states it.
- Dependabot PRs need a human to merge; `npm audit` in CI still catches high-severity issues between them.
