import { withAlpha } from '../utils/chartTheme';

/**
 * The app shell's colours, defined once. App.tsx's ConfigProvider, the Sidebar and the TopBar read them
 * from here. `index.css` (the theme variables) and `index.html` (the pre-paint background) can't import
 * TS, so they repeat a few of these values; `tests/unit/themeTokens.test.ts` fails when a copy differs,
 * and checks the shell's text colours keep 4.5:1. Page-level accents (stat cards, chart colours) live in
 * `src/utils/chartTheme.ts`, not here.
 */

/**
 * The app's font stack: `index.css`'s body `font-family` (`themeTokens.test.ts` checks the copy), antd's
 * `fontFamily` token and Chart.js's default font (`main.tsx`), so charts and the page use one family
 * (`chart-readability`). Segoe UI on Windows, the system font elsewhere.
 */
export const FONT_STACK =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif";

/** The brand accent, the same in both themes: antd `colorPrimary`/`colorInfo`, the logo, tints. */
export const ACCENT = '#818cf8';

export interface ShellTheme {
  /** Page base colour: antd `colorBgBase` (dark only), `--export-bg`, `index.html`'s pre-paint background. */
  exportBg: string;
  /** Selected/hovered navigation text and the count badge text: `--accent-text`. */
  accentText: string;
  /** `--text-primary`. */
  textPrimary: string;
  /** The glass surface (`--glass-bg`) the TopBar count badge sits on. */
  glassBg: string;
  error: string;
  textPlaceholder: string;
  textDescription: string;
}

export const THEME: { dark: ShellTheme; light: ShellTheme } = {
  dark: {
    exportBg: '#0d0d1a',
    accentText: ACCENT,
    textPrimary: '#fff',
    glassBg: 'rgba(255, 255, 255, 0.05)',
    error: '#f87171',
    // antd's defaults are below 4.5:1 on the dark surfaces (B230).
    textPlaceholder: '#8f8aa3',
    textDescription: '#a9a3c4',
  },
  light: {
    exportBg: '#f5f7ff',
    // ACCENT is about 2.8:1 on the light background (B203, B209, B210).
    accentText: '#4f46e5',
    textPrimary: '#1e1e3f',
    glassBg: 'rgba(255, 255, 255, 0.92)',
    // #f87171 is 2.8:1 on white (B230).
    error: '#dc2626',
    textPlaceholder: '#6b6b80',
    textDescription: '#5f6078',
  },
};

/** Dark-only antd surfaces. */
export const DARK_SURFACES = {
  bgContainer: '#1a1030',
  bgElevated: '#2d1b69',
  border: 'rgba(255, 255, 255, 0.12)',
} as const;

/**
 * Dark theme Tabs (`theme-focus-and-overrides`, once forced by `!important` rules in index.css): the
 * inactive label and the nav divider. Hovered and selected tabs take `accentText` in both themes.
 */
export const DARK_TABS = { itemColor: 'rgba(255, 255, 255, 0.55)', divider: 'rgba(255, 255, 255, 0.1)' } as const;

/** Light theme's primary button: white text on #4f46e5 is 6.3:1; on ACCENT it was 3.0:1 (B230). */
export const LIGHT_PRIMARY_BUTTON = { base: THEME.light.accentText, hover: '#4338ca', active: '#3730a3' } as const;

/**
 * Light theme sliders (B308): antd's defaults (a near-transparent rail, a track and handle derived from
 * ACCENT) were near-white on the white glass card. Rail, track and handle each keep 3:1 against it
 * (WCAG 1.4.11), checked in `themeTokens.test.ts`; the dark theme keeps antd's. Keys are antd's Slider tokens.
 */
export const LIGHT_SLIDER = {
  railBg: '#86889f',
  railHoverBg: '#7f8199',
  trackBg: LIGHT_PRIMARY_BUTTON.base,
  trackHoverBg: LIGHT_PRIMARY_BUTTON.hover,
  handleColor: LIGHT_PRIMARY_BUTTON.base,
  handleActiveColor: LIGHT_PRIMARY_BUTTON.active,
  dotBorderColor: '#86889f',
  dotActiveBorderColor: LIGHT_PRIMARY_BUTTON.base,
} as const;

/** Status colours shared by both themes. */
export const STATUS = { success: '#34d399', warning: '#fbbf24' } as const;

/** The TopBar count badge's tint (its text is `--accent-text`), the same in both themes. */
export const COUNT_BADGE = { bg: withAlpha(ACCENT, 0.15), border: withAlpha(ACCENT, 0.3) } as const;
