import { Chart as ChartJS } from 'chart.js';

// Chart.js's own animation default, captured once when this module first loads. It lives here, not in
// App.tsx, so a Vite hot reload of App (which re-runs App's module but not its imports) can't capture
// `false` while reduced motion is on and then "restore" false.
const DEFAULT_ANIMATION = ChartJS.defaults.animation;

/**
 * Turns Chart.js animation off (reduced motion) or back to its default, for charts created or redrawn
 * afterwards. Charts already on screen keep their resolved options until their next update.
 */
export function setChartAnimation(enabled: boolean): void {
  ChartJS.defaults.animation = enabled ? DEFAULT_ANIMATION : false;
}
