import React, { useContext, useRef } from 'react';
import { Typography, Button, Tooltip } from 'antd';
import { DownloadOutlined, FileTextOutlined } from '@ant-design/icons';
import { getCardStyle, FONT_SIZE } from '../../utils/chartTheme';
import { coverageText, type Coverage } from '../../utils/statsHelpers';
import { slugify } from '../../utils/slugify';
import { ChartTableContext, ChartTitleContext, StatsScopeLabelContext, useChartDataPanel } from '../Charts/chartTitle';
import { chartTableToCsv } from '../Charts/chartTable';
import { ChartDataTable, ChartDataToggle, ChartHint } from '../Charts/ChartDataTable';
import { downloadCsvText } from '../../utils/exportCsv';
import { FONT_STACK } from '../../theme/tokens';

const { Title } = Typography;

interface ChartBlockProps {
  title: string;
  height?: number;
  isDark: boolean;
  /** How many movies in scope the chart stands on (`stats-honest-averages`); none = nothing left out. */
  coverage?: Coverage | null;
  children: React.ReactNode;
}

const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

const ChartBlock: React.FC<ChartBlockProps> = ({ title, height, isDark, coverage, children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  // The chart's figures, reported by the wrapper inside (`stats-chart-data`); every chart wrapper
  // reports one, so it also says whether this card holds a chart (TopNExplorer reports none).
  const { source, setSource, showData, toggleData, table, tableId } = useChartDataPanel();
  const scopeLabel = useContext(StatsScopeLabelContext);
  const coverageLine = coverage ? coverageText(coverage) : '';

  const handleExport = () => {
    const canvas = containerRef.current?.querySelector('canvas');
    if (!canvas) return;
    // Chart.js canvases are transparent; exported as-is, dark-theme charts (light text) are
    // unreadable in most image viewers. Composite onto the theme's solid background first, under a
    // header band naming the chart and the Stats scope, so a saved image says what it shows.
    const dpr = canvas.clientWidth > 0 ? canvas.width / canvas.clientWidth : 1;
    // Title, then the scope and the coverage lines when there are any, 20 px each.
    const lines = [scopeLabel, coverageLine].filter((l): l is string => !!l);
    const band = Math.round((36 + lines.length * 20) * dpr);
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height + band;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = cssVar('--export-bg', isDark ? '#0d0d1a' : '#f5f7ff');
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = cssVar('--text-primary', isDark ? '#ffffff' : '#1e1e3f');
    ctx.font = `bold ${Math.round(16 * dpr)}px ${FONT_STACK}`;
    ctx.fillText(title, 16 * dpr, 24 * dpr);
    ctx.fillStyle = cssVar('--text-secondary', isDark ? '#b4b4c8' : '#4b4b6b');
    ctx.font = `${Math.round(13 * dpr)}px ${FONT_STACK}`;
    lines.forEach((line, i) => ctx.fillText(line, 16 * dpr, (44 + i * 20) * dpr));
    ctx.drawImage(canvas, 0, band);
    const link = document.createElement('a');
    link.download = `${slugify(title)}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  };

  return (
    <div style={{ ...getCardStyle(), padding: 24, marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: coverageLine || source?.click ? 4 : 16 }}>
        {/* h2 under the page's h1 (no section level in between). */}
        <Title level={2} style={{ color: 'var(--text-primary)', margin: 0 }}>{title}</Title>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {source && (
            <>
              {/* The chart's figures as a real table: the keyboard and screen-reader route to them
                  and to drill-downs. */}
              <ChartDataToggle open={showData} onToggle={toggleData} controls={tableId} />
              <Tooltip title="Download data as CSV">
                <Button
                  type="text"
                  size="small"
                  icon={<FileTextOutlined />}
                  aria-label={`Download ${title} data as CSV`}
                  onClick={() => downloadCsvText(chartTableToCsv(source.build()), `${slugify(title)}.csv`)}
                />
              </Tooltip>
            </>
          )}
          {source && (
            <Tooltip title="Download chart as PNG">
              <Button
                type="text"
                size="small"
                icon={<DownloadOutlined />}
                aria-label={`Download ${title} as PNG`}
                onClick={handleExport}
              />
            </Tooltip>
          )}
        </div>
      </div>
      {coverageLine && (
        // What the chart leaves out, so a reader knows how much data it stands on.
        <p style={{ color: 'var(--text-secondary)', fontSize: FONT_SIZE.label, margin: source?.click ? 0 : '0 0 12px' }}>{coverageLine}</p>
      )}
      {source?.click && <div style={{ marginBottom: 12 }}><ChartHint source={source} /></div>}
      {/* Names the chart canvas inside (role="img", B228) and collects its figures. */}
      <ChartTitleContext.Provider value={title}>
        <ChartTableContext.Provider value={setSource}>
          <div ref={containerRef} style={height !== undefined ? { height } : {}}>{children}</div>
        </ChartTableContext.Provider>
      </ChartTitleContext.Provider>
      {table && <ChartDataTable id={tableId} title={title} table={table} note={coverageLine || undefined} />}
    </div>
  );
};

export default ChartBlock;
