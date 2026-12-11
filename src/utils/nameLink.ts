import type React from 'react';

// Movie names in the table and grid are links to the movie's address (`movie-drawer-navigation`), so a
// middle-click or a modifier click opens it in a new tab. A plain click stays on the page: it is
// stopped here as a navigation and bubbles to the row/card handler, which opens the drawer.

/** `onClick` for a movie-name link: modifier clicks keep the browser's default and don't reach the row. */
export function handleNameLinkClick(event: React.MouseEvent<HTMLAnchorElement>): void {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) {
    event.stopPropagation();
    return;
  }
  event.preventDefault();
}
