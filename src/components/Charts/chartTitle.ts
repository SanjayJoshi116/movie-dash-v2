import { createContext, useContext } from 'react';

/**
 * The title of the card a chart sits in (`ChartBlock`, Dashboard's `MiniChartCard`). Every chart
 * wrapper reads it through `useChartA11yProps()` and gives its `<canvas>` `role="img"` plus that
 * title as its accessible name, so a screen reader announces each chart (axe `role-img-alt`, B228).
 */
export const ChartTitleContext = createContext<string | null>(null);

/** Props for a chart's canvas: `role="img"` named by the enclosing card's title. */
export function useChartA11yProps(): { role: 'img'; 'aria-label': string } {
  const title = useContext(ChartTitleContext);
  return { role: 'img', 'aria-label': title ?? 'Chart' };
}
