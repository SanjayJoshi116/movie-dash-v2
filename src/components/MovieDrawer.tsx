import React, { useMemo, useState } from 'react';
import { Drawer, Descriptions, Tag, Typography, Grid, Image, Button, Popconfirm, Alert, notification } from 'antd';
import { FireOutlined, LikeOutlined, DeleteOutlined, SyncOutlined } from '@ant-design/icons';
import axios from 'axios';
import type { Movie } from '../types/movie';
import { getLanguageName } from '../utils/languages';
import { formatDateDDMMYYYY } from '../utils/formatDate';
import { POSTER_FALLBACK } from '../utils/poster';
import { posterSrc } from '../utils/posterSize';
import { useTheme } from '../contexts/ThemeContext';
import { useMovies } from '../hooks/useMovies';
import { useLatest } from '../hooks/useLatest';
import { hasStatus, serverErrorMessage } from '../utils/httpError';
import { voteColor } from '../utils/vote';
import { splitNames } from '../utils/statsHelpers';
import { movieNumbers } from '../utils/movieNumbers';

const { Title } = Typography;

/** How long the delete notice offers Undo (the server remembers the last 20 deletes until restart). */
const UNDO_SECONDS = 10;

interface MovieDrawerProps {
  movie: Movie | null;
  onClose: () => void;
}

const MovieDrawer: React.FC<MovieDrawerProps> = ({ movie: selectedMovie, onClose }) => {
  const { isDark } = useTheme();
  const screens = Grid.useBreakpoint();
  const { movies, refetch } = useMovies();
  // The catalogue's current copy of the selected row, so a refresh (here or a refetch from
  // anywhere) shows new values without the page re-selecting it. Falls back to the given row once
  // it's gone (a delete closes the drawer anyway).
  const movie = useMemo(
    () => (selectedMovie ? movies.find((m) => m['Movie ID'] === selectedMovie['Movie ID']) ?? selectedMovie : null),
    [selectedMovie, movies],
  );
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastMovieId, setLastMovieId] = useState<string | null>(null);
  // Hook form, so notices get the app's theme. Its holder is rendered outside the Drawer, and this
  // component stays mounted while closed, so the notice outlives the drawer closing.
  const [notify, notificationHolder] = notification.useNotification();

  const currentId = movie?.['Movie ID'] ?? null;
  if (currentId !== lastMovieId) {
    setLastMovieId(currentId);
    if (actionError) setActionError(null);
    // A delete/refresh still running for the previous movie isn't this movie's.
    if (deleting) setDeleting(false);
    if (refreshing) setRefreshing(false);
  }
  // The id the drawer shows now, read by a delete after its await.
  const currentIdRef = useLatest(currentId);

  const handleUndo = async (id: string, name: string, key: string) => {
    notify.destroy(key);
    try {
      await axios.post(`/api/movies/${encodeURIComponent(id)}/restore`);
      notify.success({ title: `Restored “${name}”`, duration: 3 });
    } catch (err) {
      notify.error({ title: 'Undo failed', description: serverErrorMessage(err) ?? 'Restore failed', duration: 6 });
    }
    refetch();
  };

  const showUndo = (id: string, name: string) => {
    const key = `undo-delete-${id}`;
    notify.open({
      key,
      title: `Deleted “${name}”`,
      duration: UNDO_SECONDS,
      showProgress: true,
      pauseOnHover: true,
      actions: (
        <Button type="primary" size="small" onClick={() => void handleUndo(id, name, key)}>
          Undo
        </Button>
      ),
    });
  };

  const handleRefresh = async () => {
    if (!movie) return;
    const id = movie['Movie ID'];
    const stillShown = () => currentIdRef.current === id;
    setRefreshing(true);
    setActionError(null);
    let error: string | null = null;
    try {
      const res = await axios.post<{ results: { id: string; status: string }[] }>('/api/movies/refresh', { ids: [id] });
      const status = res.data.results[0]?.status;
      if (status === 'not_found') error = 'TMDB has no movie with this id';
      else if (status !== 'refreshed') error = 'TMDB refresh failed — try again';
    } catch (err) {
      error = serverErrorMessage(err) ?? 'Refresh failed';
    }
    refetch();
    if (!stillShown()) return;
    setRefreshing(false);
    if (error) setActionError(error);
  };

  const handleDelete = async () => {
    if (!movie) return;
    const id = movie['Movie ID'];
    const name = movie.Name;
    // UI effects apply only while the drawer still shows the movie this delete was started for.
    const stillShown = () => currentIdRef.current === id;
    setDeleting(true);
    setActionError(null);
    let error: string | null = null;
    try {
      await axios.delete(`/api/movies/${encodeURIComponent(id)}`);
      // Offered even if the drawer moved on: the notice is about this movie, not what's shown.
      showUndo(id, name);
    } catch (err) {
      // 404 = already gone (e.g. deleted in another tab) — same end state as a successful delete.
      if (!hasStatus(err, 404)) error = serverErrorMessage(err) ?? 'Delete failed';
    }
    refetch();
    if (!stillShown()) return;
    setDeleting(false);
    if (error === null) onClose();
    else setActionError(error);
  };

  const headerBg = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.85)';
  const bodyBg = isDark ? 'rgba(13,13,26,0.85)' : 'rgba(245,247,255,0.92)';
  const labelStyle = {
    color: 'var(--text-secondary)',
    width: 140,
    padding: '6px 10px',
    background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(129,140,248,0.04)',
  };
  const contentStyle = {
    color: 'var(--text-primary)',
    padding: '6px 10px',
    background: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.6)',
  };

  // null = unknown: unrated (vote ≤ 0) / runtime ≤ 0 or missing.
  const numbers = movie ? movieNumbers(movie) : null;
  const runtime = numbers?.runtime ?? null;
  const vote = numbers?.vote ?? null;
  const voteCount = numbers?.voteCount ?? null;
  const releaseDate = formatDateDDMMYYYY(movie?.['Release Date']);
  const releaseYear = movie?.['Release Year'].trim() ?? '';
  const release = [releaseDate, releaseYear && `(${releaseYear})`].filter(Boolean).join(' ') || '—';
  const popularity = numbers?.popularity ?? null;

  return (
    <>
    {notificationHolder}
    <Drawer
      title={
        <Title level={5} style={{ margin: 0, color: isDark ? '#fff' : '#1e1e3f' }}>
          <span aria-hidden="true">🎬 </span>{movie?.Name ?? ''}
        </Title>
      }
      placement="right"
      size={screens.sm ? 480 : '100%'}
      open={movie !== null}
      onClose={onClose}
      footer={
        movie && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button icon={<SyncOutlined />} loading={refreshing} disabled={deleting} onClick={() => void handleRefresh()}>
              Refresh from TMDB
            </Button>
            <Popconfirm
              title="Delete this movie?"
              description={`Removes it from src/movies.csv. You can undo it for ${UNDO_SECONDS} seconds.`}
              okText="Delete"
              okType="danger"
              onConfirm={handleDelete}
            >
              <Button danger icon={<DeleteOutlined />} loading={deleting}>
                Delete
              </Button>
            </Popconfirm>
          </div>
        )
      }
      styles={{
        header: {
          background: headerBg,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--glass-border)',
        },
        body: {
          background: bodyBg,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          padding: 16,
        },
        mask: { backdropFilter: 'blur(4px)' },
      }}
    >
      {movie && (
        <>
        {actionError && (
          <Alert
            type="error"
            title={actionError}
            showIcon
            closable={{ onClose: () => setActionError(null) }}
            style={{ marginBottom: 16 }}
          />
        )}
        <div style={{ display: 'flex', gap: 14, marginBottom: 16 }}>
          {/* One src sized for 2x screens (no srcSet: antd's fallback swaps only src); the
              click-to-enlarge preview loads the stored full size. */}
          <Image
            src={posterSrc(movie['Poster URL'] || POSTER_FALLBACK, 90 * 2).src}
            preview={movie['Poster URL'] ? { src: movie['Poster URL'] } : undefined}
            alt={`${movie.Name} poster`}
            width={90}
            height={135}
            style={{ borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
            fallback={POSTER_FALLBACK}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'center', minWidth: 0 }}>
            <div>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12, marginRight: 6 }}>Language</span>
              <Tag color="blue">{getLanguageName(movie.Language)}</Tag>
            </div>
            <div style={{ color: 'var(--text-primary)', fontSize: 13 }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12, marginRight: 6 }}>Runtime</span>
              {runtime !== null ? `${movie.Runtime} mins` : '—'}
            </div>
            <div style={{ color: 'var(--text-primary)', fontSize: 13 }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12, marginRight: 6 }}>Release</span>
              {release}
            </div>
          </div>
        </div>
        <Descriptions
          column={1}
          bordered
          size="small"
          styles={{ label: labelStyle, content: contentStyle }}
        >
          <Descriptions.Item label="Movie ID">{movie['Movie ID']}</Descriptions.Item>
          <Descriptions.Item label="Genres">
            {splitNames(movie.Genres).map((g) => (
              <Tag key={g} color="purple" style={{ marginBottom: 4 }}>
                {g}
              </Tag>
            ))}
          </Descriptions.Item>
          <Descriptions.Item label="Director">{movie.Director}</Descriptions.Item>
          <Descriptions.Item label="Actors/Actresses">{movie['Actors/Actresses']}</Descriptions.Item>
          <Descriptions.Item label="Production Company">{movie['Production Company']}</Descriptions.Item>
          <Descriptions.Item label="Country">{movie['Production Country']}</Descriptions.Item>
          <Descriptions.Item label="Vote Average">
            {vote !== null ? (
              <Tag color={voteColor(vote)}>
                ⭐ {movie['Vote Average']}
              </Tag>
            ) : (
              <Tag>Not rated</Tag>
            )}
            {vote !== null && !!voteCount && (
              <span style={{ color: 'var(--text-muted)', fontSize: 12, marginLeft: 8 }}>
                <LikeOutlined style={{ marginRight: 3 }} />
                {voteCount.toLocaleString()} votes
              </span>
            )}
          </Descriptions.Item>
          {popularity !== null && popularity !== 0 && (
            <Descriptions.Item label="Popularity">
              <span style={{ color: 'var(--revenue-text)', fontWeight: 600 }}>
                <FireOutlined style={{ marginRight: 4 }} />
                {popularity.toFixed(1)}
              </span>
            </Descriptions.Item>
          )}
        </Descriptions>
        </>
      )}
    </Drawer>
    </>
  );
};

export default MovieDrawer;
