import type React from 'react';

/**
 * The categorical chart palette, in slot order (`chart-palette-validated`). Measured, not picked by eye:
 * every pair of neighbours, the last and the first included (a doughnut puts them side by side), is
 * ΔE ≥ 15 apart with normal vision and ≥ 8 under simulated protan/deutan/tritan vision; every colour
 * has OKLCH chroma ≥ 0.1 and 3:1+ on the dark chart background. On the light background some slots
 * sit near 2.6:1, which the data table every chart offers makes up for. `tests/unit/chartTheme.test.ts`
 * checks all of it, so change a colour only through that test. One set serves both themes.
 */
export const CHART_PALETTE = [
  '#9887ef', // violet (first: close to the app's indigo accent)
  '#eb6263', // red
  '#338ced', // blue
  '#e76624', // orange
  '#00a888', // aqua
  '#d28e05', // yellow
  '#e24d8b', // magenta
  '#0aac23', // green
];

// Single-series charts (one colour per chart, colour encodes nothing) pick one palette entry —
// never cycle CHART_PALETTE across a single series' bars. Hover colours are left to Chart.js.
export const CHART_PRIMARY = CHART_PALETTE[0];
// Semantic pair for signed values (e.g. profit vs loss): aqua vs orange, which colour-blind readers
// can tell apart (red vs green can't be, ΔE 4.7 deutan).
export const CHART_POSITIVE = CHART_PALETTE[4];
export const CHART_NEGATIVE = CHART_PALETTE[3];
/**
 * The aggregate "Other" (and "Unknown") segment of a slot-coloured chart: a recessive grey per theme,
 * light on light and dark on dark, so it never reads as one more category. A mid grey would share
 * aqua's and magenta's lightness and blend with them for colour-blind readers.
 */
export const OTHER_COLOR: Record<'dark' | 'light', string> = { light: '#b8bcc8', dark: '#4b4f5c' };

/**
 * Text and grid colours of the chart wrappers (`src/components/Charts/*`), one set per theme, so no
 * wrapper hardcodes its own (B40). `gridStrong` is the vertical BarChart's (and the scatter band's)
 * slightly stronger grid value.
 */
export interface ChartInk {
  /** Axis titles, legend labels. */
  text: string;
  /** Cartesian axis tick labels. */
  tick: string;
  grid: string;
  gridStrong: string;
}

const CHART_INK_DARK: ChartInk = {
  text: 'rgba(255,255,255,0.8)',
  tick: 'rgba(255,255,255,0.7)',
  grid: 'rgba(255,255,255,0.07)',
  gridStrong: 'rgba(255,255,255,0.1)',
};

const CHART_INK_LIGHT: ChartInk = {
  text: 'rgba(30,30,63,0.85)',
  tick: 'rgba(30,30,63,0.75)',
  grid: 'rgba(0,0,0,0.14)',
  gridStrong: 'rgba(0,0,0,0.14)',
};

export const chartInk = (isDark: boolean): ChartInk => (isDark ? CHART_INK_DARK : CHART_INK_LIGHT);

/**
 * The one sequential ramp (`chart-readability`): 7 solid steps of the primary indigo per theme, from
 * close to the page background (low values) to the most contrast against it (high values). Lightness
 * moves one way; the first step is still 1.3:1+ against the background and the last 3:1+
 * (`tests/unit/chartTheme.test.ts`). Solid colours, never transparency over the background.
 */
export const SEQUENTIAL_RAMP: Record<'dark' | 'light', readonly string[]> = {
  light: ['#c7d2fe', '#a5b4fc', '#818cf8', '#6366f1', '#4f46e5', '#4338ca', '#312e81'],
  dark: ['#312e81', '#3730a3', '#4338ca', '#4f46e5', '#6366f1', '#818cf8', '#a5b4fc'],
};

/** The ramp step for `t` ∈ [0, 1] (clamped; NaN → the first step), rounded to the nearest step. */
export const rampColor = (t: number, isDark: boolean): string => {
  const steps = SEQUENTIAL_RAMP[isDark ? 'dark' : 'light'];
  const clamped = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
  return steps[Math.round(clamped * (steps.length - 1))];
};

/** Where `value` sits between the lowest and highest values shown (both > 0); all equal → the top. */
export const rampPosition = (value: number, min: number, max: number): number =>
  (max > min ? (value - min) / (max - min) : 1);

/** Dark text for light fills: black, since the light theme's #1e1e3f has only 3.6:1 on the middle step. */
const DARK_INK = '#000000';

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** `#RGB` / `#RRGGBB` → `[r, g, b]`; throws a TypeError for any other format. */
function hexToRgb(hex: string): [number, number, number] {
  const match = HEX_COLOR.exec(hex);
  if (!match) throw new TypeError('withAlpha expects #RGB or #RRGGBB');
  const digits = match[1].length === 3 ? match[1].replace(/./g, (c) => c + c) : match[1];
  const n = parseInt(digits, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  const channel = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

const DARK_INK_LUMINANCE = luminance(DARK_INK);
// Called for every heatmap cell on every redraw, with only the ramp's few colours: cache per colour.
const inkCache = new Map<string, string>();

/** White or dark text, whichever has more contrast on the solid fill `hex` (heatmap cell values). */
export const inkOn = (hex: string): string => {
  let ink = inkCache.get(hex);
  if (ink === undefined) {
    const l = luminance(hex);
    ink = (1.05 / (l + 0.05)) >= ((l + 0.05) / (DARK_INK_LUMINANCE + 0.05)) ? '#ffffff' : DARK_INK;
    inkCache.set(hex, ink);
  }
  return ink;
};

/**
 * `#RGB` / `#RRGGBB` → `rgba(r, g, b, alpha)`, for fills/heatmaps derived from a palette colour.
 * Throws a TypeError for any other format, so a bad colour fails on first render instead of
 * silently rendering the wrong one.
 */
export const withAlpha = (hex: string, alpha: number): string => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/**
 * Stat and metric card accents (Dashboard `StatCard`, Stats Overview `MetricGroupCard`): bright accent
 * → the shade its value text uses on the light theme. The bright accents are 1.5:1–3.0:1 on the light
 * glass, below even the large-text minimum; each shade is the same hue at 4.5:1 or more. Dark keeps
 * the bright accent (5.8:1+). Border and icon stay bright on both themes (decorative).
 * `tests/unit/statAccents.test.ts` checks every ratio; `StatAccent` makes an unlisted accent a type error.
 */
export const STAT_ACCENTS = {
  '#818cf8': '#4f46e5',
  '#34d399': '#047857',
  '#f472b6': '#be185d',
  '#a78bfa': '#6d28d9',
  '#fb923c': '#c2410c',
  '#38bdf8': '#0369a1',
  '#fbbf24': '#b45309',
  '#e879f9': '#a21caf',
  '#22d3ee': '#0e7490',
  '#a3e635': '#4d7c0f',
  '#f87171': '#b91c1c',
} as const;

export type StatAccent = keyof typeof STAT_ACCENTS;

/** The colour of a stat value painted in `accent`: the accent itself on dark, its readable shade on light. */
export const statValueColor = (accent: StatAccent, isDark: boolean): string => (isDark ? accent : STAT_ACCENTS[accent]);

export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;
export const FONT_SIZE = { label: 13, body: 14, value: 28, hero: 40 } as const;

// The theme comes from CSS variables (index.css), so the card style needs no theme argument.
export const getCardStyle = (): React.CSSProperties => ({
  background: 'var(--glass-bg)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  border: '1px solid var(--glass-border)',
  borderRadius: 12,
  boxShadow: 'var(--glass-shadow)',
});
