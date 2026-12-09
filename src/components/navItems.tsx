import React from 'react';
import { DashboardOutlined, BarChartOutlined, UnorderedListOutlined } from '@ant-design/icons';

/** The app's sections, in order: one list for the desktop Sidebar and the phone BottomNav. */
export const NAV_ITEMS: ReadonlyArray<{ to: string; icon: React.ReactNode; label: string }> = [
  { to: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { to: '/movies', icon: <UnorderedListOutlined />, label: 'Movies' },
  { to: '/stats', icon: <BarChartOutlined />, label: 'Stats' },
];
