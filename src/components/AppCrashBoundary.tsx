import React from 'react';
import { setDocumentTitle } from '../utils/documentTitle';

interface State {
  message: string | null;
}

/**
 * main.tsx's outermost boundary: it sits outside the router, theme and ConfigProvider, so re-rendering
 * the crashed tree would only crash again, and antd here would render with its light default tokens:
 * dark text on the dark page (B243). It renders plain HTML styled by `.app-crash*` in index.css from the
 * theme variables (theme-init.js has already set data-theme), and its one action reloads the page.
 * Page crashes are handled by App's route ErrorBoundary, which can retry in place.
 */
class AppCrashBoundary extends React.Component<{ children: React.ReactNode }, State> {
  override state: State = { message: null };

  static getDerivedStateFromError(error: unknown): State {
    return { message: error instanceof Error ? error.message : 'An unexpected error occurred.' };
  }

  override componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('App crashed:', error, info.componentStack);
    setDocumentTitle('Something went wrong');
  }

  override render() {
    if (this.state.message === null) return this.props.children;
    return (
      <div className="app-crash" role="alert">
        <h1 className="app-crash-title">Something went wrong</h1>
        <p className="app-crash-message">{this.state.message}</p>
        <button type="button" className="app-crash-button" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </div>
    );
  }
}

export default AppCrashBoundary;
