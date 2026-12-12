## Why

The repo's guard files leave real gaps: only the exact name `src/movies.csv` is ignored, so `src/movies.csv.bak`, `src/movies (1).csv`, `src/movies.xlsx` and Excel's `src/~$movies.csv` lock file are committable (verified with `git check-ignore`); `.env.bak`/`.env.old`/`.env.prod` are committable; there is no `.gitattributes` while `core.autocrlf=true` and CI runs on Linux and Windows — and `src/main.tsx` is already committed with CRLF and stray lone CRs, so git treats it as binary (`git ls-files --eol`: `i/-text`). Separately, `cp .env.example .env` leaves `TMDB_API_KEY=your_tmdb_api_key_here`, which the server treats as configured, so Add Movie shows a TMDB `401` failure instead of "not configured" (IDEAS `.gitignore` P1.2, P1.3, P1.4, P3.1; `.env.example` P1.1).

## What Changes

- `.gitignore`: ignore `src/*.csv*` (also `movies.csv.bak`), `src/*.xlsx` and `src/~$*` (the template lives in `public/`); replace the exact `.env` names with `.env*` + `!.env.example`; drop the dead `.vscode/*` / `!.vscode/extensions.json` lines.
- New `.gitattributes`: `* text=auto eol=lf`, explicit `text eol=lf` for source/doc types (so a file with stray CRs is still treated as text), `*.csv text eol=lf`, `*.png binary`.
- `src/main.tsx`: strip the CRLFs and lone CRs (LF only); then `git add --renormalize .` (expected to change only that file).
- `.env.example`: ship `TMDB_API_KEY=` blank with the instructions in a comment above it (the v3 API Key, 32 hex characters, from TMDB Settings → API — not the v4 Read Access Token `eyJ…`); add a commented `# API_RATE_LIMIT=300` block with a one-line explanation.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none: repository configuration and a config template; no app behaviour changes (`skip_specs: true`) -->

## Impact

- `.gitignore`, new `.gitattributes`, `.env.example`, `src/main.tsx` (line endings only).
- README's `.env.example` paragraph and CLAUDE.md's server-fixture comment ("because `core.autocrlf` would rewrite…") get a short note that `.gitattributes` now pins LF; the in-code fixtures stay (they also control BOM/trailing newline).
- Existing clones: after pulling, files are re-checked-out with LF on Windows (`git add --renormalize` happens once in the commit).
