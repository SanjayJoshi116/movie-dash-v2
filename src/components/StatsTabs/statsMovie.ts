import { createContext, useContext } from 'react';
import type { Movie } from '../../types/movie';

// Lets any Stats tab open a movie in the page's one details drawer (`stats-explore-tab`; the
// drawer host is `Stats.tsx`). Outside the provider opening does nothing.
const noop = () => {};

export const StatsMovieContext = createContext<(movie: Movie) => void>(noop);

/** Opens `movie` in the Stats page's details drawer. */
export function useOpenMovie(): (movie: Movie) => void {
  return useContext(StatsMovieContext);
}
