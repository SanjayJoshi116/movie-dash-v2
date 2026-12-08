export const POSTER_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='300'%3E%3Crect width='100%25' height='100%25' fill='%23334155'/%3E%3Ctext x='50%25' y='50%25' font-size='48' text-anchor='middle' dominant-baseline='middle'%3E%F0%9F%8E%AC%3C/text%3E%3C/svg%3E";

/**
 * `onError` for a poster `<img>`: shows POSTER_FALLBACK. Clears `srcset` first, because while it is
 * set (posterSrc's 2x pair) the browser keeps picking from it and ignores a new `src`.
 */
export function showPosterFallback(e: { currentTarget: HTMLImageElement }): void {
  const img = e.currentTarget;
  if (img.src === POSTER_FALLBACK) return;
  img.removeAttribute('srcset');
  img.src = POSTER_FALLBACK;
}
