import { test as base, expect, type Page, type Locator, type APIRequestContext, type Route, type TestInfo, type BrowserContext, type ConsoleMessage, type WebError } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { matchesSearch } from '../src/utils/search';
import { getLanguageName } from '../src/utils/languages';
import { CONSOLE_ALLOWLIST, judgeBrowserErrors, recordTally, type BrowserError } from './consoleGuard';
import { E2E_CATALOGUE_DIR } from './e2eCatalogueDir';
export { CONSOLE_ALLOWLIST, type ConsoleException } from './consoleGuard';
export { STORAGE_KEY as FILTERS_STORAGE_KEY } from '../src/hooks/usePersistedFilters';
export { PREF_KEYS } from '../src/utils/preferences';

/** A movie row as `/api/movies` returns it (every CSV column is a string). */
export type ApiMovie = Record<string, string>;

/** Aborts anything that could mutate data or reach TMDB: any non-GET request and every `/api/tmdb/*` call. */
function writeGuard(route: Route) {
  const req = route.request();
  if (req.method() !== 'GET' || new URL(req.url()).pathname.startsWith('/api/tmdb/')) {
    return route.abort('blockedbyclient');
  }
  return route.fallback();
}

/** The TMDB image host, stubbed for every test (posters must never reach the network). */
export const TMDB_IMAGES = 'https://image.tmdb.org/**';
/** A 1×1 PNG served for every unmocked TMDB image request. */
const POSTER_STUB_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

/** Answers a TMDB image request locally, so rows with real or made-up poster URLs make no network call. */
function posterStub(route: Route) {
  return route.fulfill({ contentType: 'image/png', body: POSTER_STUB_PNG });
}

const NO_WRITES = 'e2e must not write the catalogue: mock the request with page.route instead';

/** The `request` fixture with every write method refused; `get`/`head` pass through. */
function getOnly(request: APIRequestContext): APIRequestContext {
  const blocked = new Set(['post', 'put', 'patch', 'delete', 'fetch']);
  return new Proxy(request, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && blocked.has(prop)) return () => { throw new Error(NO_WRITES); };
      const value = Reflect.get(target, prop, receiver);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

/**
 * Every spec imports `test` from here, not from '@playwright/test'. The guard is on the browser
 * *context*, so it covers `page` and any other page the test opens; a test's own `page.route`
 * mocks run first (page routes take precedence over context routes, and `route.fallback()` hands
 * unhandled requests on to it), so the guard only ever sees unmocked requests. The `request`
 * fixture is GET-only. `page.request` shares the context's API client but isn't routed, so lint
 * bans write calls on any `.request` and new browser contexts in tests/. The e2e API serves a temp
 * copy of the template (or of E2E_CSV, which may hold the developer's real data), so the guard is
 * defence in depth: nothing a test does may write the catalogue. Every TMDB image request is
 * answered with a local stub PNG (`posterStub`), so posters never reach the network, not even on an
 * `E2E_CSV` run; a test that routes the image host itself still wins (page routes run first).
 *
 * `consoleGuard` (automatic, `e2e-silent-failures`) collects every console error and uncaught page
 * error of the context and fails the test at teardown on any the test didn't declare with
 * `allowConsoleErrors` and `CONSOLE_ALLOWLIST` doesn't accept (`Failed to load resource` lines are
 * ignored: mocked error responses and guard aborts produce them). Rules: tests/consoleGuard.ts.
 */
export const test = base.extend<{ consoleGuard: void }>({
  context: async ({ context }, use) => {
    await context.route('**/api/**', writeGuard);
    await context.route(TMDB_IMAGES, posterStub);
    await use(context);
  },
  request: async ({ request }, use) => {
    await use(getOnly(request));
  },
  consoleGuard: [async ({ context }, use, testInfo) => {
    const errors: BrowserError[] = [];
    const onConsole = (msg: ConsoleMessage) => {
      if (msg.type() === 'error') errors.push({ kind: 'console.error', text: msg.text() });
    };
    const onError = (webError: WebError) => {
      const err = webError.error();
      errors.push({ kind: 'page error', text: err.stack ?? `${err.name}: ${err.message}` });
    };
    context.on('console', onConsole);
    context.on('weberror', onError);
    await use();
    context.off('console', onConsole);
    context.off('weberror', onError);

    const file = path.basename(testInfo.file);
    const { unexpected, hits } = judgeBrowserErrors(errors, expectedErrors.get(context) ?? [], CONSOLE_ALLOWLIST, file);
    if (CONSOLE_ALLOWLIST.some((e) => e.files.includes(file))) recordTally(E2E_CATALOGUE_DIR, { file, hits });
    if (unexpected.length === 0) return;
    await testInfo.attach('console-errors.json', { body: JSON.stringify(unexpected, null, 2), contentType: 'application/json' });
    // A test that already failed (or was skipped) keeps its own failure; the attachment still shows the messages.
    if (testInfo.status !== testInfo.expectedStatus || testInfo.status === 'skipped') return;
    throw new Error(`${unexpected.length} unexpected browser error(s) (declare an expected one with allowConsoleErrors, see console-errors.json):\n`
      + unexpected.map((e) => `  ${e.kind}: ${e.text.split('\n')[0]}`).join('\n'));
  }, { auto: true }],
});

/** Patterns of browser errors each test declared as expected, per browser context. */
const expectedErrors = new WeakMap<BrowserContext, RegExp[]>();

/**
 * Declares console errors / uncaught page errors this test provokes on purpose (a crashed route, a
 * failed chunk), so the browser-error guard (the `consoleGuard` fixture above, `e2e-silent-failures`)
 * doesn't fail it. Applies to every page of the test's context; matched against the message text
 * (a page error's stack included).
 */
export function allowConsoleErrors(page: Page, ...patterns: RegExp[]) {
  const context = page.context();
  expectedErrors.set(context, [...(expectedErrors.get(context) ?? []), ...patterns]);
}

export { expect };

// Resolve the Movies search box by its accessible name, not its placeholder copy,
// so wording tweaks to the placeholder can't break the suite.
export function searchBox(page: Page): Locator {
  return page.getByRole('textbox', { name: 'Search movies' });
}

/**
 * The visible pane of the Stats tabs. Ant keeps inactive panes mounted but `aria-hidden`, so the
 * role query (which skips hidden elements) matches only the active one — and, unlike a class
 * selector, survived antd 6 renaming `.ant-tabs-tabpane*` to `.ant-tabs-content*`.
 */
export function activeTabPane(page: Page): Locator {
  return page.getByRole('tabpanel');
}

/** A result row in the Add Movie modal's "Search results" list (all rows without `text`). */
export function searchResult(modal: Locator, text?: string): Locator {
  const items = modal.getByRole('list', { name: 'Search results' }).getByRole('listitem');
  return text === undefined ? items : items.filter({ hasText: text });
}

/** Clicks the Movies page's Export CSV and returns the downloaded file's text. */
export async function exportCsv(page: Page): Promise<string> {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Export CSV/i }).click();
  return readFileSync(await (await download).path(), 'utf8');
}

/**
 * An active-filter chip on the Movies page, found through ActiveFilters' named list rather than
 * antd's `.ant-tag` class (the drawer's vote tag is an `.ant-tag` too). `text` is a substring of the label.
 */
export function filterChip(page: Page, text: string): Locator {
  return page.getByRole('list', { name: 'Active filters' }).getByRole('listitem').filter({ hasText: text });
}

/**
 * The Movies grid's cards, one locator per card: its name link, named "View details for <Name>"
 * and described by the card's other details. Clicking it opens the movie, as a click anywhere on the
 * card does (the card itself isn't a button: B229).
 */
export function movieCards(page: Page): Locator {
  return page.locator('.ant-card .movie-name-button');
}

/** A movie's name link (table row or grid card), named "View details for <name>". */
export function movieNameLink(page: Page, name: string): Locator {
  return page.getByRole('link', { name: `View details for ${name}`, exact: true });
}

/** `text` with RegExp metacharacters escaped, for building a name pattern from data. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** On the Movies page, with whatever filters its address carries (`filters-in-url`: drill-downs and restored filters add a query). */
export async function expectMoviesPage(page: Page) {
  await expect(page).toHaveURL(/\/movies(\?|$)/);
}

export async function waitForTable(page: Page) {
  await page.waitForSelector('.ant-table-row', { timeout: 30000 });
}

export async function waitForStats(page: Page) {
  await activeTabPane(page).waitFor({ timeout: 30000 });
}

/** The Movies toolbar's Filters button (named "Filters" or "Filters, active"). */
export function filtersButton(page: Page) {
  return page.getByRole('button', { name: /^Filters/ });
}

export async function openFiltersDrawer(page: Page) {
  await filtersButton(page).click();
  await expect(page.getByRole('combobox', { name: 'Language' })).toBeVisible();
}

export async function closeFiltersDrawer(page: Page) {
  await page.locator('.ant-drawer-open .ant-drawer-close').click();
  await expect(page.locator('.ant-drawer-open')).toHaveCount(0);
}

/** The currently open Select dropdown (closed ones stay in the DOM, hidden). */
export function openDropdown(page: Page): Locator {
  return page.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden)');
}

/**
 * Opens the filters-drawer Select labelled `label` and picks `option` (by its label), or the first
 * option when omitted. Closes the dropdown again and returns the picked option's label.
 */
export async function selectInDrawer(page: Page, label: string, option?: string): Promise<string> {
  const combobox = page.getByRole('combobox', { name: label });
  await combobox.click();
  const dropdown = openDropdown(page);
  await expect(dropdown).toBeVisible();
  // Picked by keyboard, not a click: arrow until the active option is the wanted one (exact title, so
  // "Drama" can't pick "Docudrama"), then Enter. The list is virtual, so arrowing also scrolls the
  // option into existence. A click could land on a neighbouring row while the list scrolled, and on
  // touch-emulated WebKit it sometimes didn't register at all.
  const activeTitle = () => dropdown.evaluate((d) => d.querySelector('.ant-select-item-option-active')?.getAttribute('title') ?? null);
  for (let i = 0; i < 300; i++) {
    const title = await activeTitle();
    if (title !== null && (option === undefined || title === option)) break;
    await page.keyboard.press('ArrowDown');
  }
  if (option !== undefined) expect(await activeTitle(), `option "${option}" in the ${label} list`).toBe(option);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  // Wait out the close animation: a leaving dropdown still matches openDropdown, so the next
  // selectInDrawer would see two.
  await expect(dropdown).toHaveCount(0);
  // Report what the Select actually selected (its tag), not the option read before the click: the
  // virtual option list can scroll in between, so the click may land on a neighbouring row.
  // Not the responsive overflow tag ("+ 0 ..."): on a narrow Select antd shows it while measuring.
  // A multi Select may already hold earlier picks, so look for this option's own tag.
  const tags = page.locator('.ant-select').filter({ has: combobox })
    .locator('.ant-select-content-item:not(.ant-select-content-item-rest) .ant-select-selection-item[title]');
  const tag = option === undefined ? tags.first() : tags.and(page.getByTitle(option, { exact: true }));
  await expect(tag).toBeVisible();
  const picked = (await tag.getAttribute('title'))!;
  if (option) expect(picked).toBe(option);
  return picked;
}

/** Picks `option` in the (non-multiple) Select labelled `label`. */
export async function chooseOption(page: Page, label: string, option: string) {
  // A single Select's search input sits under its selection text, so click the Select itself.
  const select = page.locator('.ant-select').filter({ has: page.getByRole('combobox', { name: label }) });
  await select.click();
  const dropdown = openDropdown(page);
  await expect(dropdown).toBeVisible();
  // By keyboard, like selectInDrawer: the list is virtual, so an option past the first few isn't
  // rendered until arrowing scrolls it into existence.
  const activeTitle = () => dropdown.evaluate((d) => d.querySelector('.ant-select-item-option-active')?.getAttribute('title') ?? null);
  for (let i = 0; i < 300; i++) {
    if ((await activeTitle()) === option) break;
    await page.keyboard.press('ArrowDown');
  }
  expect(await activeTitle(), `option "${option}" in the ${label} list`).toBe(option);
  await page.keyboard.press('Enter');
  await expect(dropdown).toHaveCount(0);
  await expect(select).toContainText(option);
}

/** Clicks the open drawer's Delete and confirms it in the Popconfirm. */
export async function confirmDrawerDelete(page: Page) {
  await page.locator('.ant-drawer-open').getByRole('button', { name: 'Delete' }).click();
  await page.locator('.ant-popconfirm').getByRole('button', { name: 'Delete' }).click();
}

/** The canvas of a Stats chart, by its ChartBlock heading in the active tab. */
export function chartCanvas(page: Page, title: string): Locator {
  return activeTabPane(page).getByRole('heading', { name: title, exact: true }).locator('xpath=../..').locator('canvas');
}

/** A Stats chart card (the innermost element holding its title heading), in the active tab. */
export function statsChartCard(page: Page, title: string): Locator {
  return activeTabPane(page).locator('div').filter({ has: page.getByRole('heading', { name: title, exact: true }) }).last();
}

/** A Stats chart's "Show data" table, captioned by the chart title, in the active tab. */
export function chartDataTable(page: Page, title: string): Locator {
  return activeTabPane(page).getByRole('table', { name: title });
}

/** The canvas of a Dashboard mini chart, by its card title. */
export function dashboardChartCanvas(page: Page, title: string): Locator {
  return page.getByText(title, { exact: true }).locator('xpath=..').locator('canvas');
}

/**
 * The viewport coordinates (what `page.mouse` takes) of chart element `index` (bar, arc, point or matrix cell) of the chart in
 * the card titled `title`, read from the dev-only chart registry (`window.__charts`,
 * `chart-test-registry`): the element's centre (`getCenterPoint()`, else `tooltipPosition()` for points)
 * plus its canvas's viewport position. Waits
 * until the chart exists and the element has stopped moving for two frames (bars animate in).
 * Exact and layout-independent: use it for new chart clicks instead of sweeping for the cursor.
 */
export async function chartElementPoint(
  page: Page, title: string, index: number, datasetIndex = 0,
): Promise<{ x: number; y: number }> {
  type Probe = { x: number; y: number; settled: boolean } | { error: string };
  let point: { x: number; y: number } | undefined;
  await expect.poll(async () => {
    const probe = await page.evaluate(([t, i, d]) => new Promise<Probe>((resolve) => {
      type Element = {
        tooltipPosition: (final?: boolean) => { x: number; y: number };
        getCenterPoint?: (final?: boolean) => { x: number; y: number };
      };
      type Chart = { canvas: HTMLCanvasElement; getDatasetMeta: (n: number) => { data: Element[] } };
      const read = (): Probe => {
        const charts = (window as unknown as { __charts?: Record<string, Chart[]> }).__charts?.[t] ?? [];
        if (charts.length !== 1) return { error: `${charts.length} charts titled "${t}"` };
        const element = charts[0].getDatasetMeta(d).data[i];
        if (!element) return { error: `no element ${i} in dataset ${d}` };
        // A bar's tooltip position is its top edge: aim at its centre where the element has one.
        const pos = element.getCenterPoint ? element.getCenterPoint(false) : element.tooltipPosition(false);
        const box = charts[0].canvas.getBoundingClientRect();
        return { x: box.left + pos.x, y: box.top + pos.y, settled: false };
      };
      const first = read();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const second = read();
        if ('error' in first || 'error' in second) { resolve('error' in second ? second : first); return; }
        resolve({ ...second, settled: first.x === second.x && first.y === second.y });
      }));
    }), [title, index, datasetIndex] as const);
    if ('error' in probe) return probe.error;
    if (!probe.settled) return 'moving';
    point = { x: probe.x, y: probe.y };
    return 'ready';
  }, { message: `chart element ${index} of "${title}"` }).toBe('ready');
  return point!;
}

/** Scrolls the chart titled `title` into view and clicks its element `index` at its exact centre. */
export async function clickChartElement(page: Page, title: string, index: number, datasetIndex = 0): Promise<void> {
  await page.evaluate((t) => {
    const charts = (window as unknown as { __charts?: Record<string, { canvas: HTMLCanvasElement }[]> }).__charts?.[t];
    charts?.[0]?.canvas.scrollIntoView({ block: 'center' });
  }, title);
  const { x, y } = await chartElementPoint(page, title, index, datasetIndex);
  await page.mouse.click(x, y);
}

/** Language codes grouped by the display name the UI shows (several codes can share one name, B146). */
export function codesByLanguageName(movies: ApiMovie[]): Map<string, Set<string>> {
  const byName = new Map<string, Set<string>>();
  for (const m of movies) {
    if (!m.Language) continue;
    const name = getLanguageName(m.Language);
    byName.set(name, (byName.get(name) ?? new Set()).add(m.Language));
  }
  return byName;
}

/** Reads the whole catalogue straight from the API (not routed, so never mocked). */
export async function fetchMovies(page: Page): Promise<ApiMovie[]> {
  const res = await page.request.get('/api/movies');
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/**
 * The Movies table's body cells under the column headed `header` (exact text), found through the
 * header row rather than a hard-coded `td:nth-child(n)`, so reordering columns or hiding them at a
 * breakpoint can't silently point a test at the wrong one. Fails if the column isn't shown.
 */
export async function columnCells(page: Page, header: string): Promise<Locator> {
  const headers = (await page.locator('.ant-table-thead').getByRole('columnheader').allInnerTexts()).map((t) => t.trim());
  const index = headers.indexOf(header);
  expect(index, `column "${header}" in [${headers.join(', ')}]`).toBeGreaterThanOrEqual(0);
  return page.locator(`.ant-table-row td:nth-child(${index + 1})`);
}

/** The pagination "a–b of n movies" text (Movies table and grid). */
export function paginationTotal(page: Page): Locator {
  return page.locator('.ant-pagination-total-text');
}

/** Picks `pageSize` (e.g. 5 → "5 / page") in the pagination size changer and waits for it to apply. */
export async function setPageSize(page: Page, pageSize: number) {
  const changer = page.locator('.ant-pagination-options .ant-select');
  await changer.click();
  await openDropdown(page).getByText(`${pageSize} / page`, { exact: true }).click();
  await expect(changer).toContainText(`${pageSize} / page`);
}

export async function movieTotal(page: Page): Promise<number> {
  const text = await paginationTotal(page).innerText();
  const m = text.match(/of (\d+) movies/);
  if (!m) throw new Error(`unexpected total text: ${text}`);
  return Number(m[1]);
}

/** Web-first: waits until the pagination total reads `of n movies`. */
export async function expectTotal(page: Page, n: number) {
  await expect(paginationTotal(page)).toHaveText(new RegExp(`of ${n} movies$`));
}

/** A complete synthetic catalogue row; `i` makes IDs/names unique. */
export function makeMovie(i: number, overrides: Partial<ApiMovie> = {}): ApiMovie {
  return {
    'Movie ID': String(900000 + i),
    Name: `Mock Movie ${String(i).padStart(2, '0')}`,
    Language: 'en',
    Runtime: String(90 + i),
    'Release Year': String(2000 + i),
    Genres: 'Drama',
    Director: `Director ${i}`,
    'Actors/Actresses': `Actor ${i}`,
    'Production Company': 'Mock Studios',
    'Production Country': 'United States of America',
    'Box Office Revenue': String(1000000 * i),
    Budget: String(500000 * i),
    'Popularity Score': String(10 + i),
    'Vote Average': (5 + (i % 5) * 0.5).toFixed(1),
    'Vote Count': String(100 * i),
    'Poster URL': '',
    'Release Date': `${2000 + i}-01-15`,
    ...overrides,
  };
}

/** What a mocked `DELETE /api/movies/:id` answers (default `200 { ok: true }`; a non-2xx status alone gets `{ error: 'Mock error' }`). */
export interface DeleteReply { status?: number; json?: unknown }

/**
 * Mocks `DELETE /api/movies/:id`: `respond(id)` runs for each delete (it can update the catalogue via
 * `mockMovies`' setter, record the id, or wait) and returns the reply. Other methods fall through.
 */
export async function mockDelete(page: Page, respond: (id: string) => DeleteReply | void | Promise<DeleteReply | void>) {
  await page.route('**/api/movies/*', async (route) => {
    if (route.request().method() !== 'DELETE') return route.fallback();
    const id = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop() ?? '');
    const { status = 200, json } = (await respond(id)) ?? {};
    const ok = status >= 200 && status < 300;
    return route.fulfill({ status, json: json ?? (ok ? { ok: true } : { error: 'Mock error' }) });
  });
}

/** Makes the page's site storage throw on access, as when the browser blocks site data. */
export async function blockStorage(page: Page, names: ('localStorage' | 'sessionStorage')[] = ['localStorage', 'sessionStorage']): Promise<void> {
  await page.addInitScript((blocked) => {
    for (const name of blocked) {
      Object.defineProperty(window, name, { get() { throw new DOMException('blocked', 'SecurityError'); } });
    }
  }, names);
}

/**
 * Serves `GET /api/movies` from `rows` instead of the real catalogue. Returns a setter so a test
 * can change what the next fetch (e.g. the refetch after an add/delete) returns.
 */
export async function mockMovies(page: Page, rows: ApiMovie[]): Promise<(next: ApiMovie[]) => void> {
  let current = rows;
  await page.route('**/api/movies', (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    return route.fulfill({ json: current, headers: { 'Cache-Control': 'no-store' } });
  });
  return (next) => { current = next; };
}

/** How many movies the Movies page search should show for `term` (the page's own matcher). */
export function searchMatchCount(movies: ApiMovie[], term: string): number {
  return movies.filter((m) => matchesSearch(m, term)).length;
}

/**
 * Parsed release years of `movies` (unparseable ones skipped) and their min/max, or `null` when no
 * movie has a year. One loop, no spread into Math.min/max (that throws on a very large catalogue).
 */
export function yearSpan(movies: ApiMovie[]): { years: number[]; yearMin: number; yearMax: number } | null {
  const years: number[] = [];
  let yearMin = Infinity, yearMax = -Infinity;
  for (const m of movies) {
    const y = parseInt(m['Release Year'], 10);
    if (isNaN(y)) continue;
    years.push(y);
    if (y < yearMin) yearMin = y;
    if (y > yearMax) yearMax = y;
  }
  return years.length ? { years, yearMin, yearMax } : null;
}

/** Why a year-range test can't run on this dataset (the Stats slider is disabled below two years). */
export const SINGLE_YEAR_SKIP = 'dataset spans fewer than two years — the range slider is disabled';

/**
 * A reviewed exception to the accessibility scans: a serious/critical axe violation of `rule` on an
 * element whose axe target (joined with ' ') matches `selector`, in the scans named by `views` (the
 * `label` passed to expectNoA11yViolations, e.g. 'movies-table-dark'). `ref` is the B-ID
 * (BUG_BACKLOG.md) or accepted limitation it stands for; `reason` says why it isn't fixed here.
 */
export interface A11yException { rule: string; selector: RegExp; views: string[]; reason: string; ref: string }

/** The scan labels of `views` in both themes (tests/a11y.spec.ts labels scans `<view>-<theme>`). */
export const inBothThemes = (...views: string[]): string[] => views.flatMap((v) => [`${v}-dark`, `${v}-light`]);

/**
 * Keep this short: every entry needs a reason and a ref. A scan named in an entry's `views` fails
 * when the entry matches nothing there, so a fixed or moved violation can't leave a stale entry
 * behind (B237: each scan checks its own entries, so the spec needs no shared state across workers).
 */
export const A11Y_ALLOWLIST: A11yException[] = [
  {
    rule: 'aria-hidden-focus',
    selector: /\.ant-table-measure-row/,
    views: inBothThemes('movies-table'),
    reason: "antd's hidden column-measure row (aria-hidden) holds copies of the header cells' sort/select controls; antd-internal.",
    ref: 'B231',
  },
];

const A11Y_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
/**
 * Best-practice rules the scans also run, failing on any impact (`page-outline-and-titles`): axe tags
 * `page-has-heading-one` "best-practice" and rates it moderate, so the WCAG pass never runs or fails on it.
 */
const A11Y_EXTRA_RULES = ['page-has-heading-one'];

/** How many finite animations/transitions are running now (endless spinners don't count). */
export function runningAnimations(page: Page): Promise<number> {
  return page.evaluate(() => document.getAnimations()
    .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity).length);
}

/**
 * Runs axe (WCAG 2.1 A/AA) on the page, or on `include` only, and fails on any serious or critical
 * violation not in A11Y_ALLOWLIST, and on any A11Y_EXTRA_RULES violation (page-level ones run on whole-page scans only). Waits for finite animations to finish first: antd's fades leave
 * half-transparent text that axe would misjudge on contrast. (The scans run with default motion, as
 * most users see the app; the app honours prefers-reduced-motion since `reduced-motion`, covered by the
 * "Reduced motion" suite in theme-motion.spec.ts. Endless spinners are skipped.) The full
 * violation list, every impact level, is attached to the test as JSON.
 */
export async function expectNoA11yViolations(page: Page, testInfo: TestInfo, { label, include }: { label: string; include?: string }) {
  await expect.poll(() => runningAnimations(page)).toBe(0);
  // A rule's own `enabled: true` wins over the tag filter (axe's ruleShouldRun), so one pass runs both;
  // page-level rules like page-has-heading-one skip themselves when the scan has an `include`.
  let builder = new AxeBuilder({ page })
    .options({ rules: Object.fromEntries(A11Y_EXTRA_RULES.map((rule) => [rule, { enabled: true }])) })
    .withTags(A11Y_TAGS);
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  await testInfo.attach(`axe-${label}.json`, { body: JSON.stringify(violations, null, 2), contentType: 'application/json' });
  const exceptions = A11Y_ALLOWLIST.filter((e) => e.views.includes(label));
  const used = new Set<A11yException>();
  const blocking: string[] = [];
  for (const v of violations) {
    if (v.impact !== 'serious' && v.impact !== 'critical' && !A11Y_EXTRA_RULES.includes(v.id)) continue;
    for (const node of v.nodes) {
      const target = node.target.flat().join(' ');
      const exception = exceptions.find((e) => e.rule === v.id && e.selector.test(target));
      if (exception) used.add(exception);
      else blocking.push(`${v.impact} ${v.id}: ${target} — ${v.help}`);
    }
  }
  for (const e of exceptions) {
    if (!used.has(e)) blocking.push(`stale A11Y_ALLOWLIST entry (${e.ref}): ${e.rule} ${e.selector} matched nothing in this scan; remove ${label} from its views`);
  }
  expect(blocking, `${label}: serious/critical accessibility violations`).toEqual([]);
}

/** Asserts the first two `names` are in the app's text order (numeric, case- and accent-insensitive; dir 1 = A–Z, -1 = Z–A), compared in the browser. */
export async function expectFirstTwoOrdered(page: Page, names: Locator, dir: 1 | -1) {
  const [a, b] = await names.evaluateAll((els) => els.slice(0, 2).map((e) => e.textContent ?? ''));
  const cmp = await page.evaluate(([x, y]) => x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' }), [a, b] as const);
  expect(dir * cmp, `"${a}" vs "${b}"`).toBeLessThanOrEqual(0);
}

/** One movie per year from `from` to `to`, released on 1 March. */
export const yearRows = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) =>
  makeMovie(i + 1, { 'Release Year': String(from + i), 'Release Date': `${from + i}-03-01` }));

/**
 * Presses Tab until `target` has focus (keyboard-only journeys, `keyboard-focus-journeys`: no
 * click() or focus() moves focus there), failing if it isn't reached within `maxPresses`.
 */
export async function tabTo(page: Page, target: Locator, maxPresses = 80) {
  for (let i = 0; i < maxPresses; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target, `reached by Tab within ${maxPresses} presses`).toBeFocused();
}
