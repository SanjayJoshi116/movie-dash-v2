import { mediaQueryHook } from './mediaQueryHook';

/**
 * Whether the primary pointer is coarse (a finger), followed live; no `matchMedia` counts as fine (a
 * mouse). Words the chart hint ("Tap a bar twice…" vs "Click a bar…", `dashboard-chart-access`); the
 * two-tap rule itself follows the pointer actually used (`chartHelpers.ts`).
 */
export const usePrimaryPointerCoarse: () => boolean = mediaQueryHook('(pointer: coarse)');
