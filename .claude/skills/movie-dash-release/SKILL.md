---
name: movie-dash-release
description: Cut a MovieDash release - bump the version, move the CHANGELOG's [Unreleased] notes under it, refresh the README test counts, run the static checks, commit "Release x.y.z" and tag it. Use when the user asks to release, cut or tag a version.
---

# Releasing MovieDash

Ask the user for anything not given: the version (semver: a fix-only release bumps the patch, new
features the minor) and a one-line summary for the commit title.

## Steps

1. **Check the tree.** `git status`: everything meant for the release is in the working copy and no
   OpenSpec change that should ship is still unarchived (`openspec list`).
2. **Version.** Set `"version"` in `package.json`, then run `npm install --package-lock-only` so
   `package-lock.json` carries the same version (no dependency changes).
3. **CHANGELOG.** Rename `## [Unreleased]` to `## [x.y.z] - YYYY-MM-DD` (today) and add a fresh, empty
   `## [Unreleased]` above it. Its text stays as written by the changes; tidy wording only.
   `tests/unit/changelog.test.ts` fails if the newest version and `package.json` disagree.
4. **README counts.** Test counts live only in README's **Highlights** line. Update them from the
   runs the user has done (Playwright `--list` count for e2e, the `node:test` summaries for server and
   unit). Don't add counts anywhere else.
5. **Static checks.** `npm run verify` (lint, both type-checks, spec-scenario and review-tracker
   checks). Test suites run only if the user asks (narrowed-tests rule); CI runs them on push.
6. **Commit.** Stage the release's files and commit `Release x.y.z: <summary>` (the project's style:
   a short list of what's in it), ending with the attribution lines the session gives.
7. **Tag.** `git tag vX.Y.Z` on that commit (lightweight, like the existing tags).
8. **Push — ask first.** Pushing the commit and `git push origin vX.Y.Z` publish the release: ask the
   user before either, and never push other tags.

## Notes

- Tags exist for every "Release x.y.z" commit since 0.9.0; versions released without their own
  commit have none.
- `tests/unit/docsDrift.test.ts` checks the README's scripts, badges, Node line and environment
  variables; if it fails after a dependency or Node bump, fix the README in the same release.
