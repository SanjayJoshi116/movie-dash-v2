## 1. Drift tests

- [x] 1.1 Add `tests/unit/docsDrift.test.ts`: README `npm run` scripts exist; badge majors match `package.json`; Node line matches `engines.node`; README env table = server `process.env` reads = `.env.example` names, with a reasoned `EXCEPTIONS` map; failures name the item
- [x] 1.2 Add `tests/unit/changelog.test.ts`: `[Unreleased]` first, top version = `package.json` `version`, strictly decreasing versions
- [x] 1.3 Mutation-check both (rename a script, add a fake `process.env.X`, swap two CHANGELOG entries in a temp copy) and confirm each fails with a clear message

## 2. Tags

- [x] 2.1 List the 23 "Release x.y.z" commits and create local lightweight tags `vX.Y.Z`
- [x] 2.2 Ask the user before `git push --tags` (asked 2026-12-12: not now — tags stay local; push later with `git push --tags`)

## 3. OpenSpec config

- [x] 3.1 Fill `openspec/config.yaml` `context:` and `rules:` (specs, tasks incl. the archive → CHANGELOG `[Unreleased]` rule); check `openspec instructions proposal --change <any> --json` shows them

## 4. Release skill

- [x] 4.1 Change `.gitignore` `.claude/` to `.claude/*` with re-includes for `.claude/skills/movie-dash-*/` only; verify OpenSpec skills stay ignored (`git check-ignore`)
- [x] 4.2 Write `.claude/skills/movie-dash-release/SKILL.md` (version bump, CHANGELOG move, Highlights counts, `npm run verify`, release commit, tag, ask before push)
- [x] 4.3 CLAUDE.md: one line pointing at the skill; add the two tests to the unit-test list

## 5. Tags and tracking

- [x] 5.1 Tag the new scenarios (`// spec: dev-quality-gates | …`) in the two test files; run `npm run check:spec-tests`
- [x] 5.2 Add §6 rows in `BUG_BACKLOG.md` for the new test files (archive convention); CHANGELOG `[Unreleased]` line
- [x] 5.3 List narrowed commands (`npx tsx --test tests/unit/docsDrift.test.ts tests/unit/changelog.test.ts`, `npx eslint` on them) and wait for the go-ahead
