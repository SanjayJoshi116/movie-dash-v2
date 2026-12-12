// Playwright reporter (`e2e-silent-failures`): lists the tests that failed and then passed on retry
// (outcome "flaky"; CI runs with retries: 1) in the log and, in CI, in $GITHUB_STEP_SUMMARY, so a
// flaky test is seen although the run is green. It doesn't fail the run (`failOnFlakyTests` is a
// later decision). Not a spec file, so testMatch never picks it up.
import fs from 'node:fs';
import path from 'node:path';
import type { FullConfig, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

/** A flaky test as the summary names it. */
export interface FlakyTest { project: string; file: string; title: string; attempts: number }

/** The markdown summary: one line per flaky test, or a line saying there were none. */
export function flakySummary(flaky: readonly FlakyTest[]): string {
  if (flaky.length === 0) return '### Flaky e2e tests\n\nNo flaky tests: every test passed on its first attempt.\n';
  const lines = flaky.map((t) => `- \`${t.file}\` › ${t.title} (${t.project}, passed on attempt ${t.attempts})`);
  return `### Flaky e2e tests\n\n${flaky.length} test${flaky.length === 1 ? '' : 's'} failed and then passed on retry:\n\n${lines.join('\n')}\n`;
}

export default class FlakyReporter implements Reporter {
  private rootDir = process.cwd();
  private flaky = new Map<TestCase, FlakyTest>();
  private ran = 0;

  onBegin(config: FullConfig) {
    this.rootDir = config.rootDir;
  }

  onTestEnd(test: TestCase, result: TestResult) {
    this.ran += 1;
    // outcome() is final only after the last attempt; re-read it on each one, keeping the latest.
    if (test.outcome() !== 'flaky') return;
    this.flaky.set(test, {
      project: test.parent.project()?.name ?? '',
      file: path.relative(this.rootDir, test.location.file).split(path.sep).join('/'),
      title: test.titlePath().slice(3).join(' › '),
      attempts: result.retry + 1,
    });
  }

  onEnd() {
    // Nothing ran (`--list`, a run that failed to start): no summary to give.
    if (this.ran === 0) return;
    const summary = flakySummary([...this.flaky.values()]);
    console.log(`\n${summary}`);
    const out = process.env.GITHUB_STEP_SUMMARY;
    if (out) fs.appendFileSync(out, `\n${summary}`);
  }

  printsToStdio() {
    return false;
  }
}
