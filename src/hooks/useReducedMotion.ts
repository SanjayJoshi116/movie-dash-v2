import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

// Created once on first use (getSnapshot runs on every render of each user).
let cached: MediaQueryList | null | undefined;

function mediaQuery(): MediaQueryList | null {
  if (cached === undefined) {
    try {
      cached = window.matchMedia(QUERY);
    } catch {
      cached = null; // no matchMedia (old browser, test DOM): treat as "no preference"
    }
  }
  return cached;
}

function subscribe(onChange: () => void): () => void {
  const query = mediaQuery();
  if (!query) return () => {};
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const getSnapshot = () => mediaQuery()?.matches ?? false;
const getServerSnapshot = () => false;

/**
 * Whether the OS/browser asks for reduced motion, followed live (a settings change while the app is open
 * takes effect at once). App turns off antd's motion, Chart.js animation (for charts drawn after the
 * change; charts already on screen keep theirs until redrawn) and the hover lift with it, and Stats
 * Overview skips its count-up. There is no in-app toggle: the OS setting is the one source.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
