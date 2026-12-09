import React from 'react';
import { Button, Layout, Tooltip } from 'antd';
import { MenuFoldOutlined, MenuUnfoldOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { Link, useLocation } from 'react-router';
import { normalizePath } from '../utils/path';
import { useTheme } from '../contexts/ThemeContext';
import { SPACING } from '../utils/chartTheme';
import { ACCENT } from '../theme/tokens';
import { NAV_ITEMS, navTarget } from './navItems';

const { Sider } = Layout;

interface SidebarProps {
  collapsed: boolean;
  onCollapse: (value: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onCollapse }) => {
  const location = useLocation();
  const path = normalizePath(location.pathname);
  const { isDark } = useTheme();

  return (
    // trigger={null}: Ant's default trigger is a bare <div onClick> (no role, focus or name), so the
    // collapse toggle is a real Button below instead.
    <Sider
      collapsible
      collapsed={collapsed}
      onCollapse={onCollapse}
      trigger={null}
      className="glass-panel"
      style={{
        background: 'var(--glass-bg)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        minHeight: '100vh',
        borderRight: '1px solid var(--glass-border)',
        boxShadow: 'var(--glass-shadow)',
        position: 'sticky',
        top: 0,
        left: 0,
        alignSelf: 'flex-start',
      }}
      theme={isDark ? 'dark' : 'light'}
    >
      <Link
        to="/"
        aria-label="MovieDash – Dashboard"
        style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          padding: collapsed ? 0 : `0 ${SPACING.xl}px`,
          borderBottom: `1px solid var(--glass-border)`,
          gap: 10,
          overflow: 'hidden',
          color: 'inherit',
          textDecoration: 'none',
        }}
      >
        <PlayCircleOutlined aria-hidden="true" style={{ fontSize: 22, color: ACCENT, flexShrink: 0 }} />
        {!collapsed && (
          <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 17, letterSpacing: 0.5, whiteSpace: 'nowrap' }}>
            Movie<span style={{ color: ACCENT }}>Dash</span>
          </span>
        )}
      </Link>

      {/* Plain links, not antd Menu: Menu renders role="menu"/"menuitem" (an app command menu, with
          arrow-key semantics) around each link, and it put Menu on the landing route (elsewhere only antd
          Table's filter dropdown uses it). Sider renders an <aside>, so the links get their own nav
          landmark (BottomNav is the <nav> on phones). Collapsed, a link shows only its icon: its name moves to aria-label and a tooltip that
          opens on hover and on keyboard focus. */}
      <nav aria-label="Main">
        <ul className={collapsed ? 'side-nav side-nav-collapsed' : 'side-nav'}>
          {/* The Tooltip is always rendered (with no title while expanded, so it never opens): toggling the
              wrapper would remount the <a> and drop keyboard focus when the sidebar collapses or expands. */}
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <Tooltip title={collapsed ? item.label : undefined} placement="right" trigger={['hover', 'focus']}>
                <Link
                  to={navTarget(item, path === item.to, location)}
                  className="side-nav-link"
                  aria-current={path === item.to ? 'page' : undefined}
                  aria-label={collapsed ? item.label : undefined}
                >
                  <span className="side-nav-icon" aria-hidden="true">{item.icon}</span>
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              </Tooltip>
            </li>
          ))}
        </ul>
      </nav>

      <Button
        type="text"
        block
        icon={collapsed ? <MenuUnfoldOutlined aria-hidden="true" /> : <MenuFoldOutlined aria-hidden="true" />}
        onClick={() => onCollapse(!collapsed)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          height: 48,
          borderRadius: 0,
          borderTop: '1px solid var(--glass-border)',
          color: 'var(--text-secondary)',
        }}
      />
    </Sider>
  );
};

export default Sidebar;
