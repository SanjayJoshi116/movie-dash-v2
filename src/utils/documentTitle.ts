const APP_NAME = 'MovieDash';

/**
 * Names the browser tab "<parts> · MovieDash" (PageTitle, and the error view of a page that never
 * rendered one). Parts run from the most specific (the open movie, the Stats tab) to the page;
 * blank parts are left out (`page-outline-and-titles`).
 */
export function setDocumentTitle(...parts: (string | undefined)[]): void {
  document.title = [...parts.filter((p): p is string => !!p && p.trim() !== ''), APP_NAME].join(' · ');
}
