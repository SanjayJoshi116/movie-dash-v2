import React, { useMemo, useRef, useState } from 'react';
import { Modal, Input, Button, Space, Alert, Avatar, Tag, Typography, Spin, Empty, Segmented } from 'antd';
import { SearchOutlined, CheckOutlined, PlusOutlined } from '@ant-design/icons';
import axios from 'axios';
import { useMovies } from '../hooks/useMovies';
import { getLanguageName } from '../utils/languages';
import { POSTER_FALLBACK, showPosterFallback } from '../utils/poster';
import { posterSrc } from '../utils/posterSize';
import { hasStatus, serverErrorMessage } from '../utils/httpError';
import { parseTmdbLink, type TmdbLink } from '../utils/tmdbLink';

const { Text } = Typography;

interface TmdbSearchResult {
  id: number;
  title: string;
  year: string;
  language: string;
  posterUrl: string;
  /** What tells same-name films apart (`tmdb-search-results`); each only when TMDB has it. */
  overview?: string;
  voteAverage?: number;
  originalTitle?: string;
}

interface PersonCandidate {
  id: number;
  name: string;
  knownFor: string[];
  department: string;
  profileUrl: string;
}

interface TmdbSearchResponse {
  results: TmdbSearchResult[];
  /** Person searches only: up to 5 matching people, and whose films `results` are. */
  people?: PersonCandidate[];
  personId?: number;
  /** Set when the search was a lookup by a pasted TMDB/IMDb link. */
  lookup?: 'tmdb' | 'imdb';
}

type Role = 'cast' | 'director';

/** What a search was run with, so picking another person re-runs exactly that search. */
interface SearchParams { query: string; person: string; role: Role; year: string; link?: TmdbLink }

interface AddMovieModalProps {
  open: boolean;
  onClose: () => void;
  /** Opens an added film's details (the Movies page puts it in the address). */
  onViewMovie: (movieId: string) => void;
}

const requestError = (err: unknown) => serverErrorMessage(err) ?? 'Request failed';
const ERROR_ID = 'add-movie-error';
const countText = (n: number) => (n === 0 ? 'No results' : n === 1 ? '1 result' : `${n} results`);

const AddMovieModal: React.FC<AddMovieModalProps> = ({ open, onClose, onViewMovie }) => {
  const { movies, refetch } = useMovies();
  const [query, setQuery] = useState('');
  // The latest outcome for screen readers ("12 results", "Imported X"), in the status region below.
  const [announcement, setAnnouncement] = useState('');
  // The last search was a lookup by link: whether it found the film.
  const [linkLookup, setLinkLookup] = useState<'found' | 'none' | null>(null);
  const [person, setPerson] = useState('');
  const [role, setRole] = useState<Role>('cast');
  // The last person search's matches; null after a title-only search.
  const [personSearch, setPersonSearch] = useState<{ params: SearchParams; people: PersonCandidate[]; personId?: number } | null>(null);
  const [year, setYear] = useState('');
  // The server silently ignores a year that isn't 4 digits, which would look like the year
  // was applied — so reject it here instead of searching without it.
  const yearInvalid = year.trim() !== '' && !/^\d{4}$/.test(year.trim());
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<TmdbSearchResult[]>([]);
  const [importingIds, setImportingIds] = useState<ReadonlySet<number>>(new Set());
  // Only the latest search's response may update results — guards against out-of-order replies.
  const searchIdRef = useRef(0);
  // The running search's request; a new search aborts it.
  const searchAbortRef = useRef<AbortController | null>(null);

  // "Added" means "in the current catalogue". `justImported` covers the gap between a
  // successful import (or a 409 "already in catalogue") and refetch() landing; it is cleared
  // whenever the catalogue changes, so a movie deleted later offers Import again.
  const catalogueIds = useMemo(() => new Set(movies.map((m) => m['Movie ID'])), [movies]);
  const [justImported, setJustImported] = useState<ReadonlySet<number>>(new Set());
  const [prevMovies, setPrevMovies] = useState(movies);
  if (movies !== prevMovies) {
    setPrevMovies(movies);
    if (justImported.size > 0) setJustImported(new Set());
  }
  const isAdded = (id: number) => catalogueIds.has(String(id)) || justImported.has(id);
  const markImported = (id: number) => setJustImported((prev) => new Set(prev).add(id));

  const handleSearch = () => {
    // A pasted TMDB/IMDb link looks up exactly that film; person and year don't apply to it.
    const link = parseTmdbLink(query);
    if (link) {
      void runSearch({ query: query.trim(), person: '', role, year: '', link });
      return;
    }
    if (!query.trim() && !person.trim()) {
      setError(`Enter a movie name or ${role === 'director' ? 'director' : 'actor'} name`);
      return;
    }
    if (yearInvalid) {
      setError('Year must be 4 digits, e.g. 1999');
      return;
    }
    void runSearch({ query: query.trim(), person: person.trim(), role, year: year.trim() });
  };

  const runSearch = async (params: SearchParams, personId?: number) => {
    // A new search replaces one still running: abort its request and ignore its reply.
    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;
    const searchId = ++searchIdRef.current;
    setSearching(true);
    setError(null);
    try {
      const res = await axios.get<TmdbSearchResponse>('/api/tmdb/search', {
        params: params.link
          ? params.link
          : {
              query: params.query,
              year: params.year,
              ...(params.person ? { person: params.person, role: params.role } : {}),
              ...(personId !== undefined ? { personId } : {}),
            },
        signal: controller.signal,
      });
      if (searchId !== searchIdRef.current) return;
      setResults(res.data.results);
      setPersonSearch(res.data.people ? { params, people: res.data.people, personId: res.data.personId } : null);
      setLinkLookup(params.link ? (res.data.results.length > 0 ? 'found' : 'none') : null);
      setAnnouncement(countText(res.data.results.length));
    } catch (err) {
      if (searchId !== searchIdRef.current || axios.isCancel(err)) return;
      setError(requestError(err));
      setResults([]);
      setPersonSearch(null);
      setLinkLookup(null);
      setAnnouncement('');
    } finally {
      if (searchId === searchIdRef.current) setSearching(false);
    }
  };

  const handleImport = async (movieId: number, title: string) => {
    // Doesn't clear `error`: an earlier failure stays visible until dismissed or a new search.
    setImportingIds((prev) => new Set(prev).add(movieId));
    try {
      await axios.post('/api/tmdb/import', { movieId }).catch((err: unknown) => {
        // 409 = already in the catalogue (e.g. added from another tab): same end state as an import.
        if (!hasStatus(err, 409)) throw err;
      });
      markImported(movieId);
      setAnnouncement(`Imported ${title}`);
      refetch();
    } catch (err) {
      setError(requestError(err));
    } finally {
      setImportingIds((prev) => {
        const next = new Set(prev);
        next.delete(movieId);
        return next;
      });
    }
  };

  // Another of the last person search's matches: the same search, for that person.
  const pickPerson = (id: number) => {
    if (personSearch) void runSearch(personSearch.params, id);
  };
  const shownPerson = personSearch?.people.find((p) => p.id === personSearch.personId);
  const otherPeople = personSearch?.people.filter((p) => p.id !== personSearch.personId) ?? [];

  const handleClose = () => {
    onClose();
  };

  // "View" on an added film: close the dialog and let the page open its details.
  const handleView = (movieId: number) => {
    onClose();
    onViewMovie(String(movieId));
  };
  const describedBy = error ? ERROR_ID : undefined;

  return (
    <Modal
      title="Add Movie from TMDB"
      open={open}
      onCancel={handleClose}
      // TMDB's API terms ask apps that use it to show this notice; the dialog is where its data comes in.
      // The link inherits the secondary text colour (underlined): antd's link colour, #818cf8, is about
      // 2.8:1 on the light dialog.
      footer={
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <Text type="secondary" style={{ fontSize: 12, textAlign: 'start', flex: '1 1 260px' }}>
            This product uses the{' '}
            <a
              href="https://www.themoviedb.org"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', textDecoration: 'underline' }}
            >
              TMDB
            </a>{' '}
            API but is not endorsed or certified by TMDB.
          </Text>
          {/* marginLeft auto: when the notice wraps it onto its own line (narrow phones), it stays right. */}
          <Button onClick={handleClose} style={{ marginLeft: 'auto' }}>Close</Button>
        </div>
      }
      width={640}
      destroyOnHidden={false}
    >
      <Space.Compact style={{ width: '100%', marginBottom: 8 }}>
        <Input
          placeholder="Movie name or TMDB/IMDb link"
          aria-label="Movie name or TMDB/IMDb link"
          aria-describedby={describedBy}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onPressEnter={handleSearch}
          allowClear
        />
        <Input
          placeholder={role === 'director' ? 'Director (optional)' : 'Actor (optional)'}
          aria-label={role === 'director' ? 'Director (optional)' : 'Actor (optional)'}
          aria-describedby={describedBy}
          value={person}
          onChange={(e) => setPerson(e.target.value)}
          onPressEnter={handleSearch}
          allowClear
          style={{ maxWidth: 200 }}
        />
        <Input
          placeholder="Year (optional)"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          onPressEnter={handleSearch}
          allowClear
          inputMode="numeric"
          status={yearInvalid ? 'error' : undefined}
          aria-label="Release year (optional, 4 digits)"
          aria-invalid={yearInvalid}
          aria-describedby={describedBy}
          style={{ maxWidth: 120 }}
        />
        <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch} loading={searching}>
          Search
        </Button>
      </Space.Compact>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Text id="person-role-label" style={{ color: 'var(--text-secondary)', fontSize: 12 }}>Person is the film's</Text>
        <Segmented<Role>
          size="small"
          aria-labelledby="person-role-label"
          value={role}
          onChange={setRole}
          options={[{ label: 'Actor', value: 'cast' }, { label: 'Director', value: 'director' }]}
        />
      </div>

      {/* Stays mounted so screen readers announce each change of person, each result count and each
          import (the hidden outcome line). */}
      <div role="status" style={{ marginBottom: personSearch || linkLookup ? 12 : 0 }}>
        <span className="visually-hidden">{announcement}</span>
        {linkLookup && (
          <Text style={{ color: 'var(--text-primary)' }}>
            {linkLookup === 'found' ? 'Looked up by link' : 'No film matches that link'}
          </Text>
        )}
        {personSearch && (
          <>
            <Text style={{ color: 'var(--text-primary)' }}>
              {personSearch.personId === undefined
                ? `No person matches “${personSearch.params.person}”`
                : `Showing films ${personSearch.params.role === 'director' ? 'directed by' : 'for'} ${shownPerson?.name ?? 'the selected person'}`}
            </Text>
            {otherPeople.length > 0 && (
              <ul className="plain-list" aria-label="Other matching people" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {otherPeople.map((p) => (
                  <li key={p.id}>
                    <Button
                      size="small"
                      title={p.knownFor.length ? `Known for ${p.knownFor.join(', ')}` : undefined}
                      onClick={() => pickPerson(p.id)}
                    >
                      {p.name}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {error && <Alert id={ERROR_ID} type="error" title={error} showIcon closable={{ onClose: () => setError(null) }} style={{ marginBottom: 12 }} />}

      {/* A plain list (antd List is deprecated in v6, B49), laid out like List.Item + Meta. */}
      <Spin spinning={searching}>
        {results.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No results yet — search above" />
        ) : (
          <ul className="plain-list" aria-label="Search results" style={{ maxHeight: 440, overflowY: 'auto' }}>
            {results.map((item) => (
              <li key={item.id} className="add-movie-result">
                <Avatar
                  shape="square"
                  size={48}
                  style={{ flexShrink: 0 }}
                  src={
                    <img
                      {...posterSrc(item.posterUrl || POSTER_FALLBACK, 48)}
                      alt=""
                      onError={showPosterFallback}
                    />
                  }
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{item.title}</div>
                  <Text style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                    {[
                      item.year || 'Unknown year',
                      getLanguageName(item.language) || 'Unknown language',
                      item.voteAverage !== undefined && `⭐ ${item.voteAverage.toFixed(1)}`,
                      item.originalTitle,
                    ].filter(Boolean).join(' · ')}
                  </Text>
                  {item.overview && <div className="add-movie-overview">{item.overview}</div>}
                </div>
                {isAdded(item.id) ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                    <Tag icon={<CheckOutlined />} color="success" style={{ marginInlineEnd: 0, color: 'var(--success-text)' }}>Added</Tag>
                    <Button size="small" aria-label={`View ${item.title}`} onClick={() => handleView(item.id)}>
                      View
                    </Button>
                  </span>
                ) : (
                  <Button
                    size="small"
                    icon={<PlusOutlined />}
                    loading={importingIds.has(item.id)}
                    onClick={() => handleImport(item.id, item.title)}
                  >
                    Import
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Spin>
    </Modal>
  );
};

export default AddMovieModal;
