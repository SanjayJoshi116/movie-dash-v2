import React from 'react';
import type { Path } from 'react-router';
import { DashboardOutlined, BarChartOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { DEFAULT_FILTERS } from '../types/movie';
import { DEFAULT_STATS_TAB, statsSearch } from '../utils/filterUrl';

/** The app's sections, in order: one list for the desktop Sidebar and the phone BottomNav. */
/**
 * `keepQuery`: the section's query is state its page always writes back (Movies' filters, restored
 * from the session on a bare /movies anyway), so its link on that page keeps the query.
 * `search`: the query the link always carries. Stats' link means the default tab (also how a crashed
 * /stats?tab=… recovers), so it points at that tab's canonical address: on /stats?tab=overview the
 * same URL REPLACEs instead of PUSHing a bare /stats that the page then rewrites into a duplicate entry.
 */
export const NAV_ITEMS: ReadonlyArray<{ to: string; icon: React.ReactNode; label: string; keepQuery?: boolean; search?: string }> = [
  { to: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { to: '/movies', icon: <UnorderedListOutlined />, label: 'Movies', keepQuery: true },
  { to: '/stats', icon: <BarChartOutlined />, label: 'Stats', search: `?${statsSearch(DEFAULT_STATS_TAB, DEFAULT_FILTERS)}` },
];

/**
 * Where a nav link points: the section's path (plus its fixed `search`), or, for a `keepQuery` section already shown, the URL
 * already shown. A same-URL link REPLACEs, so clicking Movies on /movies?genre=… neither adds a
 * history entry nor drops the query (which the page would write back into a duplicate entry); it
 * still resets a crashed page (App's resetKey).
 */
export function navTarget(item: (typeof NAV_ITEMS)[number], active: boolean, location: Path): string | Path {
  if (active && item.keepQuery) return { pathname: location.pathname, search: location.search, hash: location.hash };
  return item.to + (item.search ?? '');
}
