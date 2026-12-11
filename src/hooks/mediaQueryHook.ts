import { useSyncExternalStore } from 'react';

/**
 * A hook that follows `query` live (`useSyncExternalStore` over `matchMedia`). The `MediaQueryList` is
 * created once on first use, since `getSnapshot` runs on every render of each user. Without
 * `matchMedia` (old browser, test DOM) the hook reads `false`. In JS, not CSS, so the no-`@media` rule holds.
 */
export function mediaQueryHook(query: string): () => boolean {
  let cached: MediaQueryList | null | undefined;
  const mediaQuery = (): MediaQueryList | null => {
    if (cached === undefined) {
      try {
        cached = window.matchMedia(query);
      } catch {
        cached = null;
      }
    }
    return cached;
  };
  const subscribe = (onChange: () => void): (() => void) => {
    const list = mediaQuery();
    if (!list) return () => {};
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  };
  const getSnapshot = () => mediaQuery()?.matches ?? false;
  const getServerSnapshot = () => false;
  return function useMediaQuery() {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  };
}
