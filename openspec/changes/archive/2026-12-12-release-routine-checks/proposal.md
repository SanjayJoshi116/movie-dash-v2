## Why

Releases are a hand routine with nothing checking it: README can name an `npm run` script, an env var or a Node version that no longer exists; `package.json` `version` and the top CHANGELOG entry can drift apart; there are no git tags, so "what changed since 0.24.0" can't be asked of git; `openspec/config.yaml` is still the commented template, so `/opsx:propose` gets no project context or rules from the CLI; and the release steps live as prose an agent has to reassemble each time (IDEAS "Release" group: README P1.2, CHANGELOG P1.1, P1.4; plus openspec P1.4 and CLAUDE.md P2.3's release skill).

## What Changes

- New unit test (`tests/unit/docsDrift.test.ts`) over README, `package.json`, `.env.example` and `server/**`: every `` `npm run X` `` in README exists in `scripts`; badge major versions match `package.json`; the "Requires Node.js" line matches `engines.node`; the env vars README documents, the ones `server/**` reads through `process.env` and the ones `.env.example` lists are the same set (allowing `NODE_ENV` and the test-only ones by an explicit list).
- New unit test (`tests/unit/changelog.test.ts`): the top released CHANGELOG version equals `package.json` `version`; versions strictly decrease down the file; `[Unreleased]` is first.
- Git tags: tag each "Release x.y.z" commit (23 today) as `vX.Y.Z` and tag future releases; push tags only with the user's go-ahead.
- `openspec/config.yaml`: `context:` (stack, domain, local-first, catalogue is the user's only copy, British spelling, no `@media`) and `rules:` for specs (scenario tags or an `untested-scenarios.txt` line, requirement text ≤ 500 characters, "catalogue", behaviour not file names) and tasks (end with tagging scenarios and adding §6 rows; archiving appends a CHANGELOG `[Unreleased]` line).
- A project skill `.claude/skills/movie-dash-release/SKILL.md` with the release steps (bump version, move `[Unreleased]` to the version, README Highlights counts, `npm run verify`, commit "Release x.y.z", tag); `.gitignore` re-includes `.claude/skills/movie-dash-*/` only, so OpenSpec's generated skills stay ignored.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `dev-quality-gates`: adds "The README's mechanical facts are checked" and "The release version is consistent".

## Impact

- New `tests/unit/docsDrift.test.ts`, `tests/unit/changelog.test.ts`; `openspec/config.yaml`; `.gitignore`; new `.claude/skills/movie-dash-release/SKILL.md`; CLAUDE.md (one line per skill, the two tests in the unit-test list); git tags (local, pushed on request).
- After `docs-truth-pass` (README must be true before a test pins it; test counts are not checked).
