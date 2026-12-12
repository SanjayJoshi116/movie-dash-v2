## 1. Actions

- [x] 1.1 Re-check the latest release SHAs (`git ls-remote --tags https://github.com/actions/<name>.git`) and pin `checkout`, `setup-node`, `upload-artifact` in both jobs to `@<sha> # vX.Y.Z`
- [x] 1.2 `timeout-minutes` on both jobs (45 / 20); top-level `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: ${{ github.ref != 'refs/heads/main' }} }`
- [x] 1.3 `.github/dependabot.yml`: npm weekly (groups `build-tools` and `minor-and-patch`), github-actions weekly (one group)

## 2. Node

- [x] 2.1 `.nvmrc` = `24.20.0`; both `setup-node` steps use `node-version-file: .nvmrc`
- [x] 2.2 `package.json`: `engines.node` `>=24.20.0`, `@types/node` `^24`; new `.npmrc` with `engine-strict=true`; `npm install` to update the lockfile
- [x] 2.3 `npm run type-check` and `npm run type-check:server` clean with the new types

## 3. Check

- [x] 3.1 `tests/unit/ciConfig.test.ts`: pinned `uses:` with a tag comment, job time limits, the concurrency rule, `node-version-file` only, Dependabot ecosystems/interval/groups, `.nvmrc` within `engines`, `engine-strict`
- [x] 3.2 Mutation check: a step back at `@v7`, a job without `timeout-minutes`, `node-version: 24` in a step — each fails the test naming it; revert

## 4. Records

- [ ] 4.1 README (Node 24.20+ requirement, `.nvmrc`), CLAUDE.md (CI section: pins, Dependabot, concurrency, time limits, Node pin; the `allowScripts` note mentions Dependabot), CHANGELOG, features.txt, IDEAS.md Batch O P1.3/P2.3 ✅ Done, P3.2 marked not proposed
- [x] 4.2 Tag every scenario of this change's delta spec in `ciConfig.test.ts`
- [ ] 4.3 `BUG_BACKLOG.md` §6: a row for `tests/unit/ciConfig.test.ts` (the config files aren't source files for the tracker)

## 5. Verify

- [ ] 5.1 Narrowed runs (wait for the go-ahead): `npx tsx --test tests/unit/ciConfig.test.ts tests/unit/allowScripts.test.ts`, `npx eslint tests/unit/ciConfig.test.ts`, `npm run type-check`, `npm run type-check:server`, `npm run check:spec-tests`; after the push, the first CI run (both jobs) is green on v7
