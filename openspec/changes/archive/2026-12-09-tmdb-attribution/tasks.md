## 1. Notice

- [x] 1.1 `AddMovieModal.tsx`: footer = notice (secondary text colour, wraps on narrow screens) + the existing Close button; "TMDB" links to `https://www.themoviedb.org` with `target="_blank"` and `rel="noopener noreferrer"`
- [x] 1.2 Check the footer at 320 px wide and in both themes *(2026-12-09: no overflow; Close kept right-aligned when it wraps)* (the Add Movie dialog is already in the a11y scans)

## 2. Tests and docs

- [x] 2.1 e2e (Movies Add & Delete): the open dialog shows the notice and its link has the TMDB URL, `target="_blank"` and `rel` containing `noopener`
- [x] 2.2 CLAUDE.md (AddMovieModal paragraph), README TMDB section, IDEAS.md Batch D P3.6 status
- [x] 2.3 `npm run lint`, `npm run test:e2e` (when the user allows test runs)
