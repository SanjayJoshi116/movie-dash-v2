## 1. Server

- [x] 1.1 `server/bootstrap.ts`: add `resolveCsvPath(raw, cwd, statSync?)` per design decision 1 (blank → default; relative resolved against `cwd`; directory or missing parent folder → `ConfigError` naming the path)
- [x] 1.2 `server/server.ts`: `csvPath: resolveCsvPath(process.env.MOVIES_CSV, process.cwd())`; log `Catalogue file: <path>` when the variable is set; update the path comment

## 2. Tests

- [x] 2.1 Bootstrap unit tests: unset, blank, whitespace → default; relative; absolute; directory → `ConfigError`; missing parent → `ConfigError`; missing file in an existing folder → accepted; a non-ENOENT stat error → accepted; a `C:\` path on win32
- [x] 2.2 Server test: with a catalogue at an arbitrary temp path, a delete writes its backup under `.backups` beside that file and `GET /api/catalogue/file` returns that file (add only if `recovery.test.ts` doesn't already prove it for a non-default name)

## 3. Config and docs

- [x] 3.1 `.env.example`: commented `MOVIES_CSV` entry (default, relative-to-working-directory rule, use `data/` or a path outside the repo, backups follow the file)
- [x] 3.2 `.gitignore`: add `/data/` under the data block
- [x] 3.3 README (configuration table/section, "Where to get the data"), `CLAUDE.md` (Data, `server/server.ts`/`bootstrap.ts` notes, the `process.cwd()` paragraph), `features.txt`, `CHANGELOG.md`
- [x] 3.4 If `retire-python-tools` is not archived yet: README note that the Python tools always use `src/movies.csv`
- [x] 3.5 `IDEAS.md`: mark Batch B P3.5 done; note that Batch C P1.1, `.env.example` P3.1 and `.gitignore` P1.2 can now build on it

## 4. Verify

- [x] 4.1 `npm run lint`, `npm run type-check:server`, `npm run test:server`
- [x] 4.2 Manual: `MOVIES_CSV` set to a copy of the template in the scratch folder → `npm run dev` lists its rows and logs the path; set to a directory → one-line error, exit code 1; unset → `src/movies.csv` as before
- [x] 4.3 `openspec validate movies-csv-path --strict`
