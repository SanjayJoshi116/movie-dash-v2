import { mediaQueryHook } from './mediaQueryHook';

/**
 * Whether the OS/browser asks for reduced motion, followed live (a settings change while the app is open
 * takes effect at once); no `matchMedia` counts as "no preference". App turns off antd's motion, Chart.js
 * animation (for charts drawn after the change; charts already on screen keep theirs until redrawn) and
 * the hover lift with it. There is no in-app toggle: the OS setting is the one source.
 */
export const useReducedMotion: () => boolean = mediaQueryHook('(prefers-reduced-motion: reduce)');
