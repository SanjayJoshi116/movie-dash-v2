import React, { useEffect, useMemo, useState } from 'react';
import { Drawer, Descriptions, Tag, Typography, Grid, Image, Button, Popconfirm, Alert, notification } from 'antd';
import { FireOutlined, LikeOutlined, DeleteOutlined, SyncOutlined, ExportOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import type { Movie } from '../types/movie';
import type { RefreshResponse } from '../types/api';
import { useDrillDown } from '../contexts/DrilldownContext';
import { getLanguageName } from '../utils/languages';
import { formatDateDDMMYYYY } from '../utils/formatDate';
import { POSTER_FALLBACK } from '../utils/poster';
import { posterSrc } from '../utils/posterSize';
import { useMovies } from '../hooks/useMovies';
import { useLatest } from '../hooks/useLatest';
import { hasStatus, serverErrorMessage } from '../utils/httpError';
import { deleteJson, postJson } from '../utils/api';
import { voteColor } from '../utils/vote';
import { movieDetails, movieLinks } from '../utils/movieDetails';
import { glassDrawerStyles } from '../utils/glassDrawer';
import { movieNumbers } from '../utils/movieNumbers';

const { Title, Paragraph } = Typography;

const DRAWER_STYLES = glassDrawerStyles(16);
/** The drawer's root, so ←/→ act only on keys pressed inside it. */
const DRAWER_CLASS = 'movie-drawer';
const LINK_LABELS = [['tmdb', 'TMDB'], ['imdb', 'IMDb'], ['trailer', 'Trailer']] as const;

/** How long the delete notice offers Undo (the server remembers the last 20 deletes until restart). */
const UNDO_SECONDS = 10;

/** The open movie's place in the list on screen (Movies page only): Previous/Next step through it. */
export interface DrawerBrowse {
  /** "2 of 42". */
  position: string;
  /** Undefined at that end of the list. */
  onPrev?: () => void;
  onNext?: () => void;
}

interface MovieDrawerProps {
  movie: Movie | null;
  onClose: () => void;
  /** Omitted (Dashboard) or when the open movie isn't in the list: no Previous/Next. */
  browse?: DrawerBrowse | null;
}

/** Keys typed into these are text editing, not "next movie". */
const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const MovieDrawer: React.FC<MovieDrawerProps> = ({ movie: selectedMovie, onClose, browse }) => {
  const screens = Grid.useBreakpoint();
  const { movies, refetch } = useMovies();
  const drillDown = useDrillDown();
  // The catalogue's current copy of the selected row, so a refresh (here or a refetch from
  // anywhere) shows new values without the page re-selecting it. Falls back to the given row once
  // it's gone (a delete closes the drawer anyway).
  const movie = useMemo(
    // A row still in the catalogue is itself (two rows may share an id); else the first with its id.
    () => (!selectedMovie || movies.includes(selectedMovie) ? selectedMovie : movies.find((m) => m['Movie ID'] === selectedMovie['Movie ID']) ?? selectedMovie),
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

  // ←/→ step through the list while the drawer is open (not while typing). A window listener, since
  // focus may be anywhere in the drawer; the latest `browse` is read at key time. Keys aimed at
  // something outside the drawer (the poster preview, a confirm, a notification) or already handled
  // are left alone.
  const browseRef = useLatest(browse);
  const open = movie !== null;
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      const b = browseRef.current;
      if (!b || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || isTextField(event.target)) return;
      const target = event.target;
      if (target instanceof Element && target !== document.body && !target.closest(`.${DRAWER_CLASS}`)) return;
      if (event.key === 'ArrowLeft') b.onPrev?.();
      else if (event.key === 'ArrowRight') b.onNext?.();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, browseRef]);

  const handleUndo = async (id: string, name: string, key: string) => {
    notify.destroy(key);
    try {
      await postJson(`/api/movies/${encodeURIComponent(id)}/restore`);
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
      const res = await postJson<RefreshResponse>('/api/movies/refresh', { ids: [id] });
      const status = res.results[0]?.status;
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
      await deleteJson(`/api/movies/${encodeURIComponent(id)}`);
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

  const labelStyle = {
    color: 'var(--text-secondary)',
    width: 140,
    padding: '6px 10px',
    background: 'var(--drawer-label-bg)',
  };
  const contentStyle = {
    color: 'var(--text-primary)',
    padding: '6px 10px',
    background: 'var(--drawer-content-bg)',
  };
  const sections = useMemo(() => (movie ? movieDetails(movie) : []), [movie]);
  const links = useMemo(() => (movie ? movieLinks(movie) : {}), [movie]);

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
        <Title level={5} style={{ margin: 0, color: 'var(--text-primary)' }}>
          <span aria-hidden="true">🎬 </span>{movie?.Name ?? ''}
        </Title>
      }
      extra={
        browse && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Button
              size="small"
              icon={<LeftOutlined aria-hidden="true" />}
              aria-label="Previous movie"
              title="Previous movie (←)"
              disabled={!browse.onPrev}
              onClick={browse.onPrev}
            />
            <span style={{ color: 'var(--text-secondary)', fontSize: 12, whiteSpace: 'nowrap' }}>
              {browse.position}
            </span>
            <Button
              size="small"
              icon={<RightOutlined aria-hidden="true" />}
              aria-label="Next movie"
              title="Next movie (→)"
              disabled={!browse.onNext}
              onClick={browse.onNext}
            />
          </div>
        )
      }
      rootClassName={DRAWER_CLASS}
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
      styles={DRAWER_STYLES}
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
        {LINK_LABELS.some(([key]) => links[key]) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 12 }}>
            {LINK_LABELS.map(([key, label]) => links[key] && (
              <Button
                key={key}
                type="link"
                size="small"
                href={links[key]}
                target="_blank"
                rel="noopener noreferrer"
                icon={<ExportOutlined aria-hidden="true" />}
                aria-label={`${label} (opens in a new tab)`}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
        <Descriptions
          column={1}
          bordered
          size="small"
          styles={{ label: labelStyle, content: contentStyle }}
        >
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
        {sections.map((section) => (
          <Descriptions
            key={section.key}
            title={<span style={{ color: 'var(--text-primary)', fontSize: 14 }}>{section.title}</span>}
            column={1}
            bordered
            size="small"
            styles={{ label: labelStyle, content: contentStyle }}
            style={{ marginTop: 16 }}
          >
            {section.items.map(({ facet, ...item }) => (
              <Descriptions.Item key={item.label} label={item.label}>
                {item.tags ? (
                  item.tags.map((t) => (
                    <Tag key={t} color={facet === 'genres' ? 'purple' : undefined} style={{ marginBottom: 4 }}>
                      {facet ? (
                        // Opens the Movies list filtered to exactly this value (a new history entry).
                        <button
                          type="button"
                          className="tag-drill-button"
                          title={`More movies with ${t}`}
                          onClick={() => drillDown({ [facet]: [t] })}
                        >
                          {t}
                        </button>
                      ) : (
                        t
                      )}
                    </Tag>
                  ))
                ) : item.long ? (
                  <Paragraph
                    // Keyed by movie: antd keeps "more" expanded per instance, so each movie starts clamped (B288).
                    key={currentId}
                    style={{ margin: 0, color: 'inherit' }}
                    ellipsis={{ rows: 4, expandable: true, symbol: 'more' }}
                  >
                    {item.text}
                  </Paragraph>
                ) : (
                  item.text
                )}
              </Descriptions.Item>
            ))}
          </Descriptions>
        ))}
        </>
      )}
    </Drawer>
    </>
  );
};

export default MovieDrawer;
