import React, { Suspense, useLayoutEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate, useNavigationType } from 'react-router';
import { Layout, Result, Button, Spin, ConfigProvider, Grid, theme as antdTheme } from 'antd';
import { MoviesProvider } from './contexts/MoviesContext';
import { useMovies } from './hooks/useMovies';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import Sidebar from './components/Sidebar';
import BottomNav from './components/BottomNav';
import TopBar from './components/TopBar';
import Dashboard from './pages/Dashboard';
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import PageTitle from './components/PageTitle';
import { noteNavigation } from './utils/firstPage';
import { retryableLazy, retryFailedLazies } from './utils/retryableLazy';
import { ACCENT, DARK_SURFACES, FONT_STACK, LIGHT_PRIMARY_BUTTON, LIGHT_SLIDER, STATUS, THEME, DARK_TABS } from './theme/tokens';
import { useReducedMotion } from './hooks/useReducedMotion';
import { setChartAnimation } from './utils/chartMotion';

// Retryable: a failed chunk download is retried on the next render instead of cached (B10).
const Stats = retryableLazy(() => import('./pages/Stats'));
const Movies = retryableLazy(() => import('./pages/Movies'));

const PageLoader: React.FC = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
    <Spin size="large" />
  </div>
);

const { Content } = Layout;

/**
 * Heading sizes by level (`page-outline-and-titles`): the page title is the h1 but keeps antd's h3 look,
 * section and card titles (h2/h3) keep the h5 look they had. One rule for every Title of that level.
 */
const BASE_TOKENS = antdTheme.getDesignToken();
const HEADING_SIZES = {
  fontSizeHeading1: BASE_TOKENS.fontSizeHeading3, lineHeightHeading1: BASE_TOKENS.lineHeightHeading3,
  fontSizeHeading2: BASE_TOKENS.fontSizeHeading5, lineHeightHeading2: BASE_TOKENS.lineHeightHeading5,
  fontSizeHeading3: BASE_TOKENS.fontSizeHeading5, lineHeightHeading3: BASE_TOKENS.lineHeightHeading5,
};

const NotFound: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <Result
        status="404"
        // A real heading (it also names the tab and takes focus, like every page's title).
        title={<PageTitle title="Page not found" style={{ marginBottom: 0 }} />}
        subTitle="The page you're looking for doesn't exist."
        extra={
          <Button type="primary" onClick={() => navigate('/')}>
            Back to Dashboard
          </Button>
        }
      />
    </div>
  );
};

const AppContent: React.FC = () => {
  const location = useLocation();
  // Track the first page here too: a route that crashes before its PageTitle renders still counts as leaving it.
  noteNavigation(location.pathname);
  const navigationType = useNavigationType();
  const { isDark } = useTheme();
  // Reduced motion (OS setting): antd's motion is off via the token below; this syncs the two things
  // outside React. data-motion on <html> lets index.css drop the hover lift without an @media rule
  // (lint bans those), and Chart.js's global default stops chart animation for charts drawn after the
  // change (charts already on screen keep theirs until redrawn). A layout effect, so it runs before
  // react-chartjs-2 creates the page's charts (in passive effects) on the first render.
  const reducedMotion = useReducedMotion();
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (reducedMotion) root.setAttribute('data-motion', 'reduce');
    else root.removeAttribute('data-motion');
    setChartAnimation(!reducedMotion);
  }, [reducedMotion]);
  const colours = THEME[isDark ? 'dark' : 'light'];
  const { refetch } = useMovies();
  const screens = Grid.useBreakpoint();
  // antd 6.7's useBreakpoint() reads matchMedia in its first snapshot, so `screens` is real on the
  // first render. `=== false` is still defensive: an unknown value is treated as neither layout, so
  // the mobile BottomNav never shows on desktop and a tablet-width load starts collapsed.
  const isMobile = screens.sm === false;
  const [collapsed, setCollapsed] = useState(() => screens.md === false);
  const [prevMd, setPrevMd] = useState(screens.md);

  // Later resizes across md: render-phase prev-value pattern (no effect).
  if (screens.md !== prevMd) {
    setPrevMd(screens.md);
    setCollapsed(!screens.md);
  }

  // The boundary is keyed on pathname (fresh per section). Within a section, a navigation (e.g.
  // clicking Stats while a crashed /stats?tab=people is shown) also resets it via resetKey. The one
  // exception is a REPLACE that only rewrites the query string (Stats' ?tab= sync), so switching
  // tabs never clears/remounts the page. A Link to the URL already shown is also a REPLACE (React
  // Router does that for same-URL links) but keeps the search, so clicking a crashed page's own nav
  // link still resets it.
  const [prevLocation, setPrevLocation] = useState(location);
  const [resetKey, setResetKey] = useState(location.key);
  if (location.key !== prevLocation.key) {
    setPrevLocation(location);
    const searchOnlyReplace = navigationType === 'REPLACE'
      && location.pathname === prevLocation.pathname
      && location.search !== prevLocation.search;
    if (!searchOnlyReplace) setResetKey(location.key);
  }

  return (
    <ConfigProvider
      // antd 6 made Tag `filled` by default and dropped its trailing 8px margin; keep the v5 look
      // (outlined, inline tags spaced) that the genre/rating/language tags were designed around.
      tag={{ variant: 'outlined', styles: { root: { marginInlineEnd: 8 } } }}
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary:  ACCENT,
          colorInfo:     ACCENT,
          colorSuccess:  STATUS.success,
          colorWarning:  STATUS.warning,
          // #f87171 is 2.8:1 on white: the light theme's danger buttons use #dc2626 (B230).
          colorError:    colours.error,
          borderRadius:  12,
          // false turns off antd's transitions (drawers, modals, dropdowns, tooltips) under reduced motion.
          motion:        !reducedMotion,
          fontFamily:    FONT_STACK,
          ...(isDark ? {
            colorBgBase:      colours.exportBg,
            colorBgContainer: DARK_SURFACES.bgContainer,
            colorBgElevated:  DARK_SURFACES.bgElevated,
            colorBorder:      DARK_SURFACES.border,
          } : {}),
          // antd's defaults (#bfbfbf / rgba white 0.25 and 0.45 on the dark surfaces) are below 4.5:1:
          // Select placeholders and Empty descriptions failed axe color-contrast (B230).
          colorTextPlaceholder: colours.textPlaceholder,
          colorTextDescription: colours.textDescription,
        },
        components: {
          Typography: HEADING_SIZES,
          // #818cf8 reads well only on the dark background (about 2.8:1 on the light one, B203, B209,
          // B210); the light theme uses #4f46e5 for selected/hovered navigation text. Same pair as
          // index.css's --accent-text.
          // White on #818cf8 is 3.0:1 (B230): the light theme's primary buttons use #4f46e5 (white 6.3:1),
          // the dark theme's keep #818cf8 with dark text (6.4:1), so dark-theme links and focus colours
          // are unchanged. Light link buttons (type="link") get the same pair: their colour comes from
          // colorLink (derived from colorInfo = ACCENT, about 2.8:1 on the light page), not colorPrimary (B265).
          Button: isDark
            ? { primaryColor: colours.exportBg }
            : {
              colorPrimary: LIGHT_PRIMARY_BUTTON.base, colorPrimaryHover: LIGHT_PRIMARY_BUTTON.hover, colorPrimaryActive: LIGHT_PRIMARY_BUTTON.active,
              colorLink: LIGHT_PRIMARY_BUTTON.base, colorLinkHover: LIGHT_PRIMARY_BUTTON.hover, colorLinkActive: LIGHT_PRIMARY_BUTTON.active,
            },
          Tabs: {
            inkBarColor:       colours.accentText,
            itemActiveColor:   colours.accentText,
            itemSelectedColor: colours.accentText,
            itemHoverColor:    colours.accentText,
            // The nav divider is drawn in colorBorderSecondary (a global token, overridable per component).
            ...(isDark ? { itemColor: DARK_TABS.itemColor, colorBorderSecondary: DARK_TABS.divider } : {}),
          },
          // Row hover from the theme variable; index.css's zebra rule leaves the hovered row to it.
          Table: { rowHoverBg: 'var(--row-hover)' },
          // Light sliders: antd's defaults are near-white on the white card (B308), 3:1 rail, track and handle.
          ...(isDark ? {
            Drawer: {
              colorBgElevated: DARK_SURFACES.bgContainer,
            },
          } : { Slider: LIGHT_SLIDER }),
        },
      }}
    >
      <Layout style={{ minHeight: '100vh', background: 'var(--bg-gradient)' }}>
        {screens.sm && <Sidebar collapsed={collapsed} onCollapse={setCollapsed} />}
        <Layout style={{ background: 'transparent' }}>
          <TopBar />
          <Content style={isMobile ? { paddingBottom: 64 } : undefined}>
            <ErrorBoundary key={location.pathname} resetKey={resetKey} onReset={refetch} onClear={retryFailedLazies}>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/movies" element={<Movies />} />
                  <Route path="/stats" element={<Stats />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </Content>
        </Layout>
        {isMobile && <BottomNav />}
      </Layout>
    </ConfigProvider>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <ThemeProvider>
        <MoviesProvider>
          <ScrollToTop />
          <AppContent />
        </MoviesProvider>
      </ThemeProvider>
    </Router>
  );
};

export default App;
