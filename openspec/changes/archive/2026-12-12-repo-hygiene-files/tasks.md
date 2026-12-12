## 1. Ignore rules

- [x] 1.1 In `.gitignore`, replace `src/movies.csv` with `src/*.csv*` (also `movies.csv.bak`), `src/*.xlsx`, `src/~$*` (keep the temp/backups lines and their comments)
- [x] 1.2 Replace the exact `.env` names with `.env*` and `!.env.example`
- [x] 1.3 Drop `.vscode/*` and `!.vscode/extensions.json`
- [x] 1.4 Verify with `git check-ignore -v` on `src/movies.csv.bak`, `src/movies (1).csv`, `src/movies.xlsx`, `src/~$movies.csv`, `.env.bak`, `.env.prod`, and that `.env.example` and `public/movies.template.csv` are not ignored

## 2. Line endings

- [x] 2.1 Add `.gitattributes`: `* text=auto eol=lf`, explicit `text eol=lf` source/doc types, `*.csv text eol=lf`, `*.png binary`
- [x] 2.2 Strip every CR from `src/main.tsx`; confirm `git diff --ignore-all-space src/main.tsx` is empty and `npx eslint src/main.tsx` passes
- [x] 2.3 Run `git add --renormalize .`, check `git ls-files --eol` shows no `-text` source file and no CRLF in the index, and that only expected files changed

## 3. Env template

- [x] 3.1 In `.env.example`, set `TMDB_API_KEY=` blank with a comment above naming the v3 API Key (32 hex characters, TMDB Settings → API) and warning against the v4 Read Access Token
- [x] 3.2 Add a commented `# API_RATE_LIMIT=300` block with a one-line explanation (requests per minute on `/api`, read by `server/bootstrap.ts`)

## 4. Docs

- [x] 4.1 Note `.gitattributes` in README (setup) and adjust the fixture comment in CLAUDE.md / `server/__tests__/helpers.ts` (LF is now pinned; fixtures stay in code for BOM/trailing-newline control)
- [x] 4.2 Add a CHANGELOG `[Unreleased]` line (incl. the renormalise note for Windows clones)
- [x] 4.3 List narrowed checks (`npx eslint src/main.tsx`, `npm run type-check`) and wait for the go-ahead
