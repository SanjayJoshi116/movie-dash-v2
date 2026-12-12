import React, { useMemo, useState } from 'react';
import { Select, Typography } from 'antd';
import type { Movie } from '../types/movie';
import { MIN_VOTES_FOR_RATING } from '../utils/statsHelpers';
import { DEFAULT_TOP_N_METRIC, TOP_N_METRICS, rankTopN, topNMetric, type TopNMetricKey } from '../utils/topNMetrics';
import { PREF_KEYS, readPref, writePref } from '../utils/preferences';
import { useOpenMovie } from './StatsTabs/statsMovie';
import { rowKey } from '../utils/rowKeys';

const { Text } = Typography;

interface TopNExplorerProps {
  movies: Movie[];
  isDark?: boolean;
}

const METRIC_KEYS = TOP_N_METRICS.map((m) => m.key);

const METRIC_OPTIONS = TOP_N_METRICS.map((m) => ({ value: m.key, label: m.label }));

const RANK_COLORS = ['#e879f9', '#818cf8', '#38bdf8', '#34d399', '#fbbf24'];
// Ranks 6–10: a theme token, not a fixed white (which was nearly invisible in light theme).
// --text-secondary, not --text-muted: muted is ~2.3:1 on the light background, secondary ~4.4:1.
const RANK_COLOR_REST = 'var(--text-secondary)';

const TopNExplorer: React.FC<TopNExplorerProps> = ({ movies, isDark = true }) => {
  // Kept for the tab's session; a removed ranking (the old most_popular) falls back to the default.
  const [metric, setMetricState] = useState<TopNMetricKey>(
    () => readPref(PREF_KEYS.topNMetric, METRIC_KEYS, true) ?? DEFAULT_TOP_N_METRIC,
  );
  const setMetric = (next: TopNMetricKey) => {
    setMetricState(next);
    writePref(PREF_KEYS.topNMetric, next, true);
  };
  const openMovie = useOpenMovie();

  const { ranked, cutoffApplied } = useMemo(() => rankTopN(movies, metric, new Date()), [movies, metric]);

  // Text uses the theme tokens (the old light-theme 0.45 alpha was too faint); surfaces keep isDark.
  const textPrimary = 'var(--text-primary)';
  const textSecondary = 'var(--text-secondary)';
  const rowBg = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(129,140,248,0.05)';
  const rankBg = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(129,140,248,0.08)';
  const borderDefault = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(129,140,248,0.15)';

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 16, rowGap: 8, marginBottom: 24 }}>
        <Text style={{ color: textSecondary, fontSize: 14 }}>Sort by:</Text>
        <Select
          value={metric}
          onChange={setMetric}
          options={METRIC_OPTIONS}
          style={{ width: 200, maxWidth: '100%' }}
          aria-label="Top 10 metric"
        />
        {cutoffApplied && (
          <Text style={{ color: textSecondary, fontSize: 12 }}>min. {MIN_VOTES_FOR_RATING} votes</Text>
        )}
      </div>

      {/* An ordered list: screen readers announce each entry's position and the list length, so
          the rank badges are decorative. */}
      <ol className="plain-list" aria-label={`Top 10: ${topNMetric(metric).label}`} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {ranked.map(({ movie, display }, index) => {
          const rankColor = RANK_COLORS[index] ?? RANK_COLOR_REST;
          const isTop3 = index < 3;
          // Only the known parts: a blank director or genres leaves no stray separator.
          const details = [movie.Director.trim(), movie.Genres.trim()].filter((v) => v !== '').join(' · ');

          return (
            <li
              key={rowKey(movie)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '14px 20px',
                background: rowBg,
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                border: `1px solid ${isTop3 ? rankColor + '40' : borderDefault}`,
                borderRadius: 10,
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: isTop3 ? rankColor + '22' : rankBg,
                  border: `2px solid ${isTop3 ? rankColor : borderDefault}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: isTop3 ? 15 : 13,
                  color: isTop3 ? rankColor : 'var(--text-secondary)',
                  flexShrink: 0,
                }}
              >
                {index + 1}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                {/* A button, not a link: Stats has no per-movie address; the drawer opens in place. */}
                <button
                  type="button"
                  className="movie-name-button"
                  onClick={() => openMovie(movie)}
                  style={{
                    color: textPrimary,
                    fontSize: 14,
                    fontWeight: isTop3 ? 600 : 400,
                    display: 'block',
                    maxWidth: '100%',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {movie.Name}
                </button>
                {details && <Text style={{ color: textSecondary, fontSize: 12 }}>{details}</Text>}
              </div>

              <div style={{ color: rankColor, fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
                {display}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default TopNExplorer;
