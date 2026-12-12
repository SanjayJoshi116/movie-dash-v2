import React from 'react';
import { Typography } from 'antd';
import { SPACING } from '../utils/chartTheme';

const { Title } = Typography;

interface DashboardSectionProps {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

const DashboardSection: React.FC<DashboardSectionProps> = ({ title, action, children }) => (
  <section style={{ marginBottom: 32 }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.lg, flexWrap: 'wrap', gap: SPACING.sm }}>
      {/* h2 under the page's h1, drawn at antd's h5 size (App.tsx's Typography tokens). */}
      <Title level={2} style={{ color: 'var(--text-primary)', margin: 0 }}>{title}</Title>
      {action}
    </div>
    {children}
  </section>
);

export default DashboardSection;
