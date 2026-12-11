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

/**
 * For charts of films: `openFilmAt(films)` is the chart's `onElementClick`, opening the film behind
 * element i (by object, since names repeat; `stats-film-clicks`).
 */
export function useOpenFilmAt(): (films: readonly Movie[] | undefined) => (index: number) => void {
  const openMovie = useOpenMovie();
  return (films) => (index) => {
    const film = films?.[index];
    if (film) openMovie(film);
  };
}
