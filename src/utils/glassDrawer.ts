import type { DrawerProps } from 'antd';

// The glass surface both side drawers share (MovieDrawer, FiltersDrawer). The colours are theme
// variables in index.css (`--drawer-*`), like `getCardStyle()` for cards, so no `isDark` branch here.

/** antd `Drawer` `styles` for a glass drawer; `bodyPadding` is the only per-drawer difference. */
export function glassDrawerStyles(bodyPadding: number): NonNullable<DrawerProps['styles']> {
  return {
    header: {
      background: 'var(--drawer-header-bg)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--glass-border)',
    },
    body: {
      background: 'var(--drawer-body-bg)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      padding: bodyPadding,
    },
    mask: { backdropFilter: 'blur(4px)' },
  };
}
