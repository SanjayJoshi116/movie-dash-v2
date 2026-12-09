import React from 'react';
import { Layout, Badge, Spin, Button, Tooltip } from 'antd';
import { SunOutlined, MoonOutlined, DownloadOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useMovies } from '../hooks/useMovies';
import { useTheme } from '../contexts/ThemeContext';
import { SPACING } from '../utils/chartTheme';
import { COUNT_BADGE } from '../theme/tokens';

const { Header } = Layout;

const TopBar: React.FC = () => {
  const { movies, loading, error, refreshing, refreshError, refetch } = useMovies();
  const { isDark, toggleTheme } = useTheme();

  return (
    <Header
      className="glass-panel"
      style={{
        background: 'var(--glass-bg)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--glass-border)',
        boxShadow: 'var(--glass-shadow)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        padding: `0 ${SPACING.xxl}px`,
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: SPACING.sm }}>
        {/* No count while the first load has failed: "0 movies" would make the data look gone. */}
        {loading ? (
          <Spin size="small" />
        ) : error ? null : (
          <Badge
            count={movies.length.toLocaleString()}
            overflowCount={999999}
            showZero
            title={`${movies.length.toLocaleString()} movies in catalogue`}
            // Text in --accent-text (#4f46e5 on light: 5.4:1 on this tint; #818cf8 was 2.6:1, B244).
            style={{
              backgroundColor: COUNT_BADGE.bg,
              color: 'var(--accent-text)',
              border: `1px solid ${COUNT_BADGE.border}`,
              fontWeight: 600,
              fontSize: 12,
              padding: `0 ${SPACING.sm}px`,
            }}
          />
        )}
        {/* Background refetch after add/delete: the page stays mounted, so signal it here instead.
            The status region is always mounted (a live region must exist before its content changes
            to be announced); antd's Spin aria-label lands on a role-less div, so real text is used. */}
        <span role="status">
          {refreshing && (
            <>
              <Spin size="small" aria-hidden="true" />
              <span className="visually-hidden">Refreshing catalogue…</span>
            </>
          )}
        </span>
        {refreshError && (
          <Tooltip title={`Couldn't refresh the catalogue (${refreshError}) — showing the last loaded data. Click to retry.`}>
            <Button
              type="text"
              danger
              icon={<ExclamationCircleOutlined />}
              onClick={refetch}
              aria-label="Catalogue refresh failed — retry"
            />
          </Tooltip>
        )}
        {/* One focusable link-button (not a <Button> nested in an <a>), with an accessible name. */}
        <Button
          type="text"
          href="/movies.template.csv"
          download="movies.template.csv"
          title="Download CSV template"
          aria-label="Download CSV template"
          icon={<DownloadOutlined />}
          style={{ color: 'var(--text-secondary)', fontSize: 16 }}
        />
        <Button
          type="text"
          icon={isDark ? <SunOutlined /> : <MoonOutlined />}
          onClick={toggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{ color: 'var(--text-secondary)', fontSize: 16 }}
        />
      </div>
    </Header>
  );
};

export default TopBar;
