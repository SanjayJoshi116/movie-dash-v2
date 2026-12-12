import React, { useEffect, useRef } from 'react';
import { Typography } from 'antd';
import { useLocation } from 'react-router';
import { setDocumentTitle } from '../utils/documentTitle';
import { noteNavigation } from '../utils/firstPage';

const { Title } = Typography;

interface PageTitleProps {
  /** The page name: the heading text and the start of `document.title` ("Movies · MovieDash"). */
  title: string;
  /**
   * What the address names beyond the page (the open movie, the Stats tab): put before the page in
   * `document.title` ("Heat (1995) · Movies · MovieDash"). Not shown in the heading.
   */
  context?: string;
  /** Decorative emoji shown before the title, hidden from screen readers. */
  emoji?: string;
  style?: React.CSSProperties;
}

/**
 * A page's one h1 heading (B33; `page-outline-and-titles`), drawn at antd's h3 size (App.tsx's Typography tokens). It names the browser tab, and after a client-side navigation it takes
 * focus, so a screen reader announces the new page instead of staying silent on the nav link.
 * The first page of a visit (until the path first changes) keeps the browser's normal focus.
 * preventScroll leaves scrolling to ScrollToTop / the browser's Back restoration.
 */
const PageTitle: React.FC<PageTitleProps> = ({ title, context, emoji, style }) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    setDocumentTitle(context, title);
  }, [context, title]);

  // Mount only: the page mounts once per navigation into it; a ?tab= change must not steal focus.
  // The focus move waits for a microtask (B309): the nav link it blurs sits in an antd Tooltip whose
  // blur handler calls flushSync, which React refuses (and warns about) while it is still committing.
  useEffect(() => {
    if (noteNavigation(pathname)) queueMicrotask(() => ref.current?.focus({ preventScroll: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount only, see above
  }, []);

  return (
    <Title ref={ref} level={1} tabIndex={-1} className="page-title" style={{ color: 'var(--text-primary)', marginBottom: 4, ...style }}>
      {emoji && <span aria-hidden="true">{emoji} </span>}
      {title}
    </Title>
  );
};

export default PageTitle;
