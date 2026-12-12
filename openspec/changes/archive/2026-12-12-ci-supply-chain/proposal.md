## Why

CI references `actions/checkout`, `actions/setup-node` and `actions/upload-artifact` by the moving tag `@v4` (three majors behind: v7 is current), so a re-pointed tag would run new code with the repository token. Nothing proposes dependency or action updates, CI jobs have no time limit (a hung WebKit run, B250-style, can burn six hours), and Node is pinned nowhere: CI runs 22, the developer's machine 24.20.0, `engines` says `>=22.22.0` (IDEAS.md Batch O P1.3, P2.3).

## What Changes

- Every action is pinned to the full commit SHA of its latest release (checkout v7.0.1, setup-node v7.2.0, upload-artifact v7.0.2; settled with the user 2026-12-12), the tag kept in a comment.
- `.github/dependabot.yml`: weekly npm and GitHub Actions updates, minor and patch grouped, with the esbuild-dependent build tools in one group (an esbuild move must also update `package.json` `allowScripts`).
- Each CI job gets a `timeout-minutes`; a `concurrency` group per ref cancels a superseded pull-request run but never a `main` run.
- `.nvmrc` pins Node 24.20.0 (settled with the user 2026-12-12); both CI jobs read it (`node-version-file`); `engines` becomes `>=24.20.0` with `engine-strict=true` in a new `.npmrc`, so an older Node fails at install; `@types/node` follows to 24.
- A unit test reads the workflow, the Dependabot config, `.nvmrc` and `package.json` and fails when any of these rules breaks.

## Capabilities

### New Capabilities

### Modified Capabilities
- `dev-quality-gates`: CI runs pinned action code with updates proposed weekly; CI runs are time-limited and superseded pull-request runs cancelled; local and CI use one Node version.

## Impact

- `.github/workflows/ci.yml`, new `.github/dependabot.yml`, new `.nvmrc`, new `.npmrc`, `package.json` (`engines`, `@types/node`), `package-lock.json`.
- New `tests/unit/ciConfig.test.ts`.
- Contributors need Node 24.20.0 or later; README and CLAUDE.md say so.
