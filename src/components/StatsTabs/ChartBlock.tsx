import React, { useContext, useId, useMemo, useRef, useState } from 'react';
import { Typography, Button, Tooltip } from 'antd';
import { DownloadOutlined, FileTextOutlined } from '@ant-design/icons';
import { getCardStyle } from '../../utils/chartTheme';
import { slugify } from '../../utils/slugify';
import { ChartTableContext, ChartTitleContext, StatsScopeLabelContext, type ChartTableSource } from '../Charts/chartTitle';
import { chartTableToCsv } from '../Charts/chartTable';
import { downloadCsvText } from '../../utils/exportCsv';

const { Title } = Typography;

interface ChartBlockProps {
  title: string;
  height?: number;
  isDark: boolean;
  children: React.ReactNode;
}

const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

const ChartBlock: React.FC<ChartBlockProps> = ({ title, height, isDark, children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  // The chart's figures, reported by the wrapper inside (`stats-chart-data`); every chart wrapper
  // reports one, so it also says whether this card holds a chart (TopNExplorer reports none).
  const [source, setSource] = useState<ChartTableSource | null>(null);
  const [showData, setShowData] = useState(false);
  // Built only while shown (the scatter has a row per film).
  const table = useMemo(() => (showData && source ? source.build() : null), [showData, source]);
  const tableId = useId();
  const scopeLabel = useContext(StatsScopeLabelContext);

  const handleExport = () => {
    const canvas = containerRef.current?.querySelector('canvas');
    if (!canvas) return;
    // Chart.js canvases are transparent; exported as-is, dark-theme charts (light text) are
    // unreadable in most image viewers. Composite onto the theme's solid background first, under a
    // header band naming the chart and the Stats scope, so a saved image says what it shows.
    const dpr = canvas.clientWidth > 0 ? canvas.width / canvas.clientWidth : 1;
    const band = Math.round((scopeLabel ? 56 : 36) * dpr);
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height + band;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = cssVar('--export-bg', isDark ? '#0d0d1a' : '#f5f7ff');
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = cssVar('--text-primary', isDark ? '#ffffff' : '#1e1e3f');
    ctx.font = `bold ${Math.round(16 * dpr)}px "Segoe UI", sans-serif`;
    ctx.fillText(title, 16 * dpr, 24 * dpr);
    if (scopeLabel) {
      ctx.fillStyle = cssVar('--text-secondary', isDark ? '#b4b4c8' : '#4b4b6b');
      ctx.font = `${Math.round(13 * dpr)}px "Segoe UI", sans-serif`;
      ctx.fillText(scopeLabel, 16 * dpr, 44 * dpr);
    }
    ctx.drawImage(canvas, 0, band);
    const link = document.createElement('a');
    link.download = `${slugify(title)}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  };

  const drillable = (i: number) => table?.isDrillable?.(i) ?? false;

  return (
    <div style={{ ...getCardStyle(isDark), padding: 24, marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 16 }}>
        <Title level={5} style={{ color: 'var(--text-primary)', margin: 0 }}>{title}</Title>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {source && (
            <>
              {/* The chart's figures as a real table: the keyboard and screen-reader route to them
                  and to drill-downs. */}
              <Button
                type="text"
                size="small"
                aria-expanded={showData}
                aria-controls={tableId}
                onClick={() => setShowData((v) => !v)}
              >
                {showData ? 'Hide data' : 'Show data'}
              </Button>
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
      {/* Names the chart canvas inside (role="img", B228) and collects its figures. */}
      <ChartTitleContext.Provider value={title}>
        <ChartTableContext.Provider value={setSource}>
          <div ref={containerRef} style={height !== undefined ? { height } : {}}>{children}</div>
        </ChartTableContext.Provider>
      </ChartTitleContext.Provider>
      {table && (
        // Scrollable for long tables (the scatter lists every film); focusable so the keyboard can scroll it.
        <div id={tableId} className="chart-data-scroll" role="region" aria-label={`${title} data`} tabIndex={0}>
          <table className="chart-data-table">
            <caption>{title}</caption>
            <thead>
              <tr>{table.columns.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={`${row.label}-${i}`}>
                  <th scope="row">
                    {drillable(i) ? (
                      // The same drill-down as clicking the chart element.
                      <button type="button" className="movie-name-button" onClick={() => table.drill?.(i)}>
                        {row.label}
                      </button>
                    ) : row.label}
                  </th>
                  {row.display.map((d, j) => <td key={j}>{d}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ChartBlock;
