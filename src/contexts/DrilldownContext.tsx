import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { DEFAULT_FILTERS, type FilterState, type ListFilterKey } from '../types/movie';
import { filtersToSearch } from '../utils/filterUrl';
import { mergeDrilldown } from '../utils/drilldownScope';

interface DrilldownScope {
  scope: FilterState | null;
  onInexpressible?: (facet: ListFilterKey, value: string) => void;
}

// The Stats page's scope (`stats-scope-in-address`): its Release Year Range and any other Movies
// filter. Charts there are computed from the scoped movies, so a drill-down must carry the scope
// too — otherwise "Drama (40)" in 2010–2015 would open every Drama film. Outside a provider (e.g.
// the Dashboard) there is no scope and drill-downs are unscoped.
const DrilldownScopeContext = createContext<DrilldownScope>({ scope: null });

export const DrilldownScopeProvider: React.FC<{
  scope: FilterState | null;
  onInexpressible?: (facet: ListFilterKey, value: string) => void;
  children: React.ReactNode;
}> = ({ scope, onInexpressible, children }) => {
  const value = useMemo(() => ({ scope, onInexpressible }), [scope, onInexpressible]);
  return <DrilldownScopeContext.Provider value={value}>{children}</DrilldownScopeContext.Provider>;
};

/**
 * Navigates to /movies pre-filtered by `preset`, merged with the surrounding scope (if any,
 * `mergeDrilldown`). The filters travel in the address (`/movies?genre=…`), a new history entry, so
 * Back returns to the chart and the result can be reloaded or bookmarked. An element the scope
 * can't contain does nothing; one Movies filters can't express calls `onInexpressible` instead.
 */
// eslint-disable-next-line react-refresh/only-export-components -- hook co-located with its provider, same as MoviesContext/ThemeContext
export function useDrillDown(): (preset: Partial<FilterState>) => void {
  const navigate = useNavigate();
  const { scope, onInexpressible } = useContext(DrilldownScopeContext);
  return useCallback((preset: Partial<FilterState>) => {
    const result = mergeDrilldown(scope ?? DEFAULT_FILTERS, preset);
    if (result.kind === 'inexpressible') onInexpressible?.(result.facet, result.value);
    if (result.kind !== 'ok') return;
    navigate({ pathname: '/movies', search: filtersToSearch(result.filters) });
  }, [navigate, scope, onInexpressible]);
}
