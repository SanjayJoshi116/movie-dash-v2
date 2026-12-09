import React from 'react';
import { POSTER_FALLBACK, showPosterFallback } from '../utils/poster';
import { posterSrc } from '../utils/posterSize';
import type { Movie } from '../types/movie';

interface PosterThumbProps {
  movie: Movie;
  width: number;
  height: number;
  radius?: number;
  style?: React.CSSProperties;
  /** Pass true inside a control named by its own text, so "<Name> poster" isn't added to that name. */
  decorative?: boolean;
}

const PosterThumb: React.FC<PosterThumbProps> = ({ movie, width, height, radius = 6, style, decorative }) => (
  <img
    {...posterSrc(movie['Poster URL'] || POSTER_FALLBACK, width)}
    alt={decorative ? '' : `${movie.Name} poster`}
    loading="lazy"
    onError={showPosterFallback}
    style={{ width, height, objectFit: 'cover', borderRadius: radius, flexShrink: 0, ...style }}
  />
);

export default PosterThumb;
