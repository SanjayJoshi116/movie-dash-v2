// Lists source files with no row in BUG_BACKLOG.md §6, and rows whose file is gone
// (`npm run check:review-tracker`; openspec dev-quality-gates, `review-tracker-check`). A warning
// only: it always exits 0, since a new file may wait for the next review batch. Under GitHub Actions
// the report also goes to the job summary. The logic is scripts/reviewTracker.ts (unit-tested).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { findTrackerGaps, trackerSummaryMarkdown } from './reviewTracker';

const backlog = fs.readFileSync('BUG_BACKLOG.md', 'utf8');
// Tracked files plus new files that aren't ignored, so a file is reported before its first commit.
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .map((f) => f.trim())
  .filter(Boolean);
// A deleted-but-unstaged file is still listed by --cached: drop what isn't on disk.
const present = files.filter((f) => fs.existsSync(f));

const gaps = findTrackerGaps(backlog, present);
if (gaps.untracked.length === 0 && gaps.gone.length === 0) {
  console.log('Review tracker OK: every source file has a row in BUG_BACKLOG.md §6.');
} else {
  console.warn('Review tracker (warning only; add the rows with the next review batch):');
  for (const f of gaps.untracked) console.warn(`  no §6 row: ${f}`);
  for (const g of gaps.gone) console.warn(`  row ${g.num} names a missing file: ${g.path}`);
}
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${trackerSummaryMarkdown(gaps)}\n`);
