import React from 'react';
import { Link, useLocation } from 'react-router';
import { normalizePath } from '../utils/path';
import { NAV_ITEMS, navTarget } from './navItems';

// The theme's accent for the active item: darker on the light theme for contrast (B209).
const ACCENT = 'var(--accent-text)';

const BottomNav: React.FC = () => {
  const location = useLocation();

  return (
    <nav
      className="glass-panel"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        display: 'flex',
        background: 'var(--glass-bg)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderTop: '1px solid var(--glass-border)',
        boxShadow: 'var(--glass-shadow)',
        paddingBottom: 'env(safe-area-inset-bottom, 0)',
      }}
    >
      {NAV_ITEMS.map((item) => {
        const active = normalizePath(location.pathname) === item.to;
        return (
          <Link
            key={item.to}
            to={navTarget(item, active, location)}
            aria-current={active ? 'page' : undefined}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              padding: '10px 0',
              color: active ? ACCENT : 'var(--text-secondary)',
              fontSize: 20,
              textDecoration: 'none',
            }}
          >
            <span aria-hidden="true">{item.icon}</span>
            <span style={{ fontSize: 11, fontWeight: active ? 600 : 400 }}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

export default BottomNav;
