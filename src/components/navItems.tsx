import React from 'react';
import type { Path } from 'react-router';
import { DashboardOutlined, BarChartOutlined, UnorderedListOutlined } from '@ant-design/icons';

/** The app's sections, in order: one list for the desktop Sidebar and the phone BottomNav. */
/**
 * `keepQuery`: the section's query is state its page always writes back (Movies' filters, restored
 * from the session on a bare /movies anyway), so its link on that page keeps the query. Stats' bare
 * link means the default tab (also how a crashed /stats?tab=… recovers), so it doesn't.
 */
export const NAV_ITEMS: ReadonlyArray<{ to: string; icon: React.ReactNode; label: string; keepQuery?: boolean }> = [
  { to: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { to: '/movies', icon: <UnorderedListOutlined />, label: 'Movies', keepQuery: true },
  { to: '/stats', icon: <BarChartOutlined />, label: 'Stats' },
];

/**
 * Where a nav link points: the section's path, or, for a `keepQuery` section already shown, the URL
 * already shown. A same-URL link REPLACEs, so clicking Movies on /movies?genre=… neither adds a
 * history entry nor drops the query (which the page would write back into a duplicate entry); it
 * still resets a crashed page (App's resetKey).
 */
export function navTarget(item: (typeof NAV_ITEMS)[number], active: boolean, location: Path): string | Path {
  return active && item.keepQuery ? { pathname: location.pathname, search: location.search, hash: location.hash } : item.to;
}
