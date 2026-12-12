// Canvas helpers for chart tests: Chart.js draws on a <canvas>, so its text and elements aren't in
// the DOM. recordCanvasText/canvasTexts/canvasTextX read drawn text back; the pointer helpers probe
// the cursor the chart wrappers set over a clickable element.
import type { Page, Locator } from '@playwright/test';
import { test, type ApiMovie } from './helpers';
import { parseVote } from '../src/utils/statsHelpers';
import { countIntoBuckets, type Bucket } from '../src/utils/chartBuckets';

/**
 * Chart.js draws tooltips and legends on the canvas, so they aren't in the DOM. This init script
 * records every `fillText` call with its canvas; `canvasTexts` reads them back for one canvas.
 */
export type CanvasTextWindow = Window & { __canvasTexts: { c: HTMLCanvasElement; t: string; x: number }[] };

export async function recordCanvasText(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as CanvasTextWindow;
    w.__canvasTexts = [];
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text: string, x: number, y: number, maxWidth?: number) {
      // Where the text's anchor lands in canvas pixels: Chart.js translates/rotates before drawing ticks.
      const at = this.getTransform().transformPoint(new DOMPoint(x, y));
      w.__canvasTexts.push({ c: this.canvas, t: String(text), x: at.x });
      return maxWidth === undefined ? orig.call(this, text, x, y) : orig.call(this, text, x, y, maxWidth);
    };
  });
}

export function canvasTexts(canvas: Locator): Promise<string[]> {
  return canvas.evaluate((c) => (window as unknown as CanvasTextWindow)
    .__canvasTexts.filter((e) => e.c === c).map((e) => e.t));
}

/**
 * The CSS x offset (from the canvas's left edge) where `text` was last drawn on `canvas`, or null.
 * For a category axis tick that is the category's centre, so a click there targets that category.
 */
export function canvasTextX(canvas: Locator, text: string): Promise<number | null> {
  return canvas.evaluate((c, t) => {
    const hits = (window as unknown as CanvasTextWindow).__canvasTexts.filter((e) => e.c === c && e.t === t);
    if (hits.length === 0) return null;
    return hits[hits.length - 1].x * (c.clientWidth / (c as HTMLCanvasElement).width);
  }, text);
}

// Bars live on a <canvas>, so there's no DOM element to click. The chart wrappers set
// cursor: pointer only over a clickable element, so we aim at the expected bar slot and
// confirm with the cursor before clicking.

/**
 * Per-bucket counts with the app's own bucket definitions and unrated rule, and the tallest bar
 * (easiest to hit). Skips the test when nothing is rated, since then there's no bar to click.
 */
export function tallestBucket(movies: ApiMovie[], buckets: readonly Bucket[]): { counts: number[]; index: number } {
  const votes = movies.map((m) => parseVote(m['Vote Average'])).filter((v): v is number => v !== null);
  const counts = countIntoBuckets(votes, buckets);
  const index = counts.indexOf(Math.max(...counts));
  test.skip(!(counts[index] > 0), 'no rated movies');
  return { counts, index };
}

export async function nextFrames(page: Page) {
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
}

/** Hovers (x, y) and reports whether Chart.js shows the pointer cursor there (a clickable element). */
export async function isPointerAt(page: Page, canvas: Locator, x: number, y: number): Promise<boolean> {
  await page.mouse.move(x, y);
  // Wait two frames for Chart.js's hover handling, then read the cursor in the same round trip.
  const cursor = await canvas.evaluate((el) => new Promise<string>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve((el as HTMLElement).style.cursor)))));
  return cursor === 'pointer';
}

/** Clicks the index-th of `slots` vertical bars on a Chart.js bar chart (aiming within its slot). */
export async function clickVerticalBar(page: Page, canvas: Locator, index: number, slots: number) {
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('chart canvas not visible');
  // Plot area ≈ canvas minus y-axis labels (left) and a little right padding.
  const plotLeft = box.x + 36;
  const slot = (box.x + box.width - 8 - plotLeft) / slots;
  const cx = plotLeft + slot * (index + 0.5);
  for (const fy of [0.6, 0.7, 0.5, 0.75, 0.4, 0.3]) {
    for (const dx of [0, -0.15, 0.15, -0.3, 0.3]) {
      const x = cx + dx * slot;
      const y = box.y + box.height * fy;
      if (await isPointerAt(page, canvas, x, y)) {
        await page.mouse.click(x, y);
        return;
      }
    }
  }
  throw new Error(`no clickable bar found at slot ${index}/${slots}`);
}

/**
 * The first page x in [fromX, toX) on row `y` where `canvas` has a drawn (non-transparent) pixel and
 * the next 8 px are drawn too (so a 1 px grid line doesn't count), or null. Read in one evaluate.
 */
export async function firstPaintedX(canvas: Locator, y: number, fromX: number, toX: number): Promise<number | null> {
  return canvas.evaluate((el, [y0, from, to]) => {
    const c = el as HTMLCanvasElement;
    const r = c.getBoundingClientRect();
    const sx = c.width / r.width;
    const row = Math.round((y0 - r.top) * (c.height / r.height)); // boundingBox and getBoundingClientRect are both viewport-relative
    const data = c.getContext('2d')!.getImageData(0, row, c.width, 1).data;
    const drawn = (px: number) => data[Math.round((px - r.left) * sx) * 4 + 3] > 0;
    for (let x = from; x < to - 8; x++) {
      if ([0, 2, 4, 6, 8].every((d) => drawn(x + d))) return x;
    }
    return null;
  }, [y, fromX, toX] as const);
}

/** Moves the mouse along a line across `canvas` until Chart.js shows the pointer cursor; returns that point. */
export async function findPointer(page: Page, canvas: Locator, along: 'x' | 'y', at: number): Promise<{ x: number; y: number }> {
  const [first] = await pointerRuns(page, canvas, along, at, { limit: 1 });
  if (!first) throw new Error('no clickable element found');
  return first;
}

/**
 * Sweeps a line across `canvas` (`along` the x or y axis, at fraction `at` of the other) and returns
 * the first point of each stretch where Chart.js shows the pointer cursor, i.e. one point per
 * clickable element the line crosses, in order. `limit` stops after that many; `step` is the probe
 * spacing in px (4 by default; large targets such as doughnut slices can use a coarser one).
 */
export async function pointerRuns(
  page: Page, canvas: Locator, along: 'x' | 'y', at: number,
  { limit = Infinity, step = 4 }: { limit?: number; step?: number } = {},
): Promise<{ x: number; y: number }[]> {
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas not visible');
  const len = along === 'x' ? box.width : box.height;
  const runs: { x: number; y: number }[] = [];
  let inRun = false;
  for (let d = 4; d < len - 4 && runs.length < limit; d += step) {
    const pt = along === 'x' ? { x: box.x + d, y: box.y + box.height * at } : { x: box.x + box.width * at, y: box.y + d };
    const hit = await isPointerAt(page, canvas, pt.x, pt.y);
    if (hit && !inRun) runs.push(pt);
    inRun = hit;
  }
  return runs;
}
