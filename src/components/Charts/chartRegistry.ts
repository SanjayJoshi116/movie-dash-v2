import { useContext, useEffect } from 'react';
import { ChartTitleContext } from './chartTitle';

// A dev-only registry of live Chart.js instances by card title (`chart-test-registry`), so e2e tests
// can click an exact chart element (`chartElementPoint` in `tests/helpers.ts`) instead of sweeping
// the canvas for the pointer cursor. Production builds drop it: Vite replaces `import.meta.env.DEV`
// with `false`, and `check:bundle` fails if `__charts` still appears in any built asset.
//
// Its own file, not `chartTitle.ts`: files that `tsx --test` imports must not touch `import.meta.env`.

declare global {
  interface Window {
    /** Chart instances by card title; an array, since two charts could share a title. Dev only. */
    __charts?: Record<string, unknown[]>;
  }
}

/** Registers the chart in `ref` under its card's title while it is mounted (dev builds only). */
export function useChartRegistry(ref: { readonly current: unknown }): void {
  const title = useContext(ChartTitleContext);
  useEffect(() => {
    // The whole body sits inside the flag, so the production build keeps an empty effect only.
    if (import.meta.env.DEV) {
      const chart = ref.current;
      if (chart && title) {
        const registry = (window.__charts ??= {});
        const list = (registry[title] ??= []);
        list.push(chart);
        return () => {
          const at = list.indexOf(chart);
          if (at >= 0) list.splice(at, 1);
          if (list.length === 0 && registry[title] === list) delete registry[title];
        };
      }
    }
    return undefined;
  }, [ref, title]);
}
