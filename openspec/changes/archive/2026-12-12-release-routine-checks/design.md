## Context

`tests/unit/allowScripts.test.ts` and `ciConfig.test.ts` are the precedent for unit tests that guard non-code files. Server env reads (2026-12-12): `PORT`, `HOST`, `ALLOWED_HOSTS`, `NODE_ENV`, `MOVIES_CSV`, `TMDB_API_KEY`, `CLIENT_ORIGIN`, `TRUST_PROXY`, `API_RATE_LIMIT`; scripts and tests also read `E2E_CSV`, `API_PORT`, `MOVIE_DASH_SEED`, `SPEC_BASELINE_BASE`, `CI`, `GITHUB_STEP_SUMMARY`. `.claude/` is gitignored and holds OpenSpec's generated skills and commands. 23 commits are titled "Release x.y.z".

## Goals / Non-Goals

**Goals:** catch the drift an agent most often causes (a version bumped once, a renamed script, an undocumented variable); give the CLI project context; one loadable release procedure.

**Non-Goals:** checking test counts or the Project Structure tree (both trimmed by `docs-truth-pass`); Keep a Changelog compare links (optional, later); tagging text-only versions without a release commit; a CI step that creates tags.

## Decisions

- **Env set comparison scoped to the server.** README documents runtime config; dev/test variables (`E2E_CSV`, `API_PORT`, `MOVIE_DASH_SEED`, `SPEC_BASELINE_BASE`) are documented in CLAUDE.md, so the test reads only `server/**` (not `__tests__`) and an `EXCEPTIONS` map (`NODE_ENV`: set by `--production`, deliberately absent from `.env.example` as a value) with reasons. README's variables are taken from its env table (backticked UPPER_SNAKE names in that section), not the whole file.
- **Badge check reads shields.io badges** (`/badge/React-19-…`) and compares the number with the major of the matching dependency; unknown badge names are ignored, not failed.
- **CHANGELOG parse**: `^## \[(\d+\.\d+\.\d+)\]` headings, semver compare; `[Unreleased]` must be the first `## [` heading.
- **Tags lightweight** (`git tag v0.26.0 b8a04c1`), pushed with `git push --tags` only when the user approves; the release skill ends with "ask before pushing the tag".
- **Skill re-include**: `.claude/*` + `!.claude/skills/` + `.claude/skills/*` + `!.claude/skills/movie-dash-*/` (git can't re-include under an ignored directory, so `.claude/` becomes `.claude/*`). Name prefix keeps OpenSpec's `openspec-*` skills ignored.
- **config.yaml rules stay short**, pointing at CLAUDE.md for the long form; no `operations:` block.

## Risks / Trade-offs

- [The README env-table parse is brittle] → the test fails with "could not find the environment table" rather than passing empty.
- [A badge for a package not in `package.json`] → ignored by design.
- [Backfilled tags point at commits whose content predates their CHANGELOG text] → tag only "Release x.y.z" commits, which carry their own entry.
