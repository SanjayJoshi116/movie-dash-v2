import React from 'react';
import { Card, Statistic } from 'antd';
import { getCardStyle, SPACING, FONT_SIZE, statValueColor, withAlpha, type StatAccent } from '../utils/chartTheme';
import { useTheme } from '../contexts/ThemeContext';
import { ACCENT } from '../theme/tokens';

interface StatCardProps {
  label: string;
  value: number | string;
  /** Accent for the top border, icon and hero tint; the value text uses its readable shade on light (`STAT_ACCENTS`). */
  color?: StatAccent;
  suffix?: string;
  icon?: React.ReactNode;
  hero?: boolean;
  onClick?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, color = ACCENT, suffix, icon, hero, onClick }) => {
  const { isDark } = useTheme();
  return (
    <Card
      className="glass-panel lift-on-hover"
      onClick={onClick}
      // Named by its content (label, value, suffix, then a hidden ", view details"), not an
      // aria-label, so the name always contains the visible text (axe label-content-name-mismatch, B229).
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); }
      } : undefined}
      style={{
        ...getCardStyle(),
        // Hero only tints the background; border/radius/shadow stay the shared surface.
        ...(hero && { background: `linear-gradient(135deg, ${withAlpha(color, 0.08)}, var(--glass-bg))` }),
        borderTop: `3px solid ${color}`,
        height: '100%',
        cursor: onClick ? 'pointer' : undefined,
        // Read by .lift-on-hover (index.css): stat cards lift a little more than grid cards.
        '--lift-scale': 1.03,
      } as React.CSSProperties}
      styles={{ body: { display: 'flex', alignItems: 'center', gap: SPACING.lg } }}
    >
      {icon && (
        <span aria-hidden="true" style={{ fontSize: hero ? FONT_SIZE.hero : FONT_SIZE.value, color, opacity: 0.85, flexShrink: 0 }}>{icon}</span>
      )}
      <Statistic
        title={<span style={{ color: 'var(--text-secondary)', fontSize: hero ? FONT_SIZE.body : FONT_SIZE.label }}>{label}</span>}
        value={value}
        suffix={suffix ? <span style={{ fontSize: hero ? 16 : FONT_SIZE.body, color: 'var(--text-muted)' }}>{suffix}</span> : undefined}
        styles={{ content: { color: statValueColor(color, isDark), fontWeight: 700, fontSize: hero ? FONT_SIZE.hero : FONT_SIZE.value } }}
      />
      {onClick && <span className="visually-hidden">, view details</span>}
    </Card>
  );
};

export default StatCard;
