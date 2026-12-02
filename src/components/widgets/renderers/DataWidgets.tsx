import React from 'react';
import type {
  BulletinDataMap,
  BulletinTheme,
  BulletinWidget,
  TableColumnDef,
} from '@/types/bulletin';
import {
  parseBrazilianNumber,
  resolveMapColor,
} from '@/lib/markers/numberParser';
import {
  DEFAULT_MAP_RANGES,
  DEFAULT_MAP_REGIONS,
  DEMO_MAP_VALUES,
  WidgetHeader,
  fontWeightToCss,
  formatPtBr,
  isRecordData,
  isTableData,
  resolveTextStyle,
  type TableData,
  type WidgetRendererProps,
} from './shared';

export function renderTable(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode']
) {
  const columns: TableColumnDef[] = widget.config.columns?.length
    ? widget.config.columns
    : [
        { key: 'unidade', label: 'Unidade', align: 'left' },
        { key: 'total', label: 'Atendimentos', align: 'right' },
        { key: 'indice', label: 'Índice (%)', align: 'right' },
      ];

  const rawRows = widget.markerKey && data ? data[widget.markerKey] : undefined;
  const maxRows = widget.config.maxRows ?? 8;

  const demoRows: TableData = [
    { [columns[0]?.key ?? 'col1']: 'Região Central', [columns[1]?.key ?? 'col2']: '1.420', [columns[2]?.key ?? 'col3']: '91,2%' },
    { [columns[0]?.key ?? 'col1']: 'Zona Sul', [columns[1]?.key ?? 'col2']: '1.185', [columns[2]?.key ?? 'col3']: '88,7%' },
    { [columns[0]?.key ?? 'col1']: 'Zona Norte', [columns[1]?.key ?? 'col2']: '1.640', [columns[2]?.key ?? 'col3']: '84,5%' },
    { [columns[0]?.key ?? 'col1']: 'Zona Oeste', [columns[1]?.key ?? 'col2']: '1.910', [columns[2]?.key ?? 'col3']: '82,1%' },
  ];

  const rows = isTableData(rawRows)
    ? rawRows.slice(0, maxRows)
    : mode === 'editor'
    ? demoRows.slice(0, maxRows)
    : [];

  const thCss = resolveTextStyle(widget.config.labelStyle, theme.primaryColor, 11, 600);
  const tdCss = resolveTextStyle(widget.config.valueStyle, theme.secondaryColor, 11, 400);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <WidgetHeader widget={widget} theme={theme} />
      <div className="min-h-0 flex-1 overflow-auto rounded-md border border-slate-200">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="border-b border-slate-200 px-2.5 py-1.5"
                  style={{
                    textAlign: col.align ?? 'left',
                    ...thCss,
                  }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-2.5 py-4 text-center text-slate-400"
                >
                  Sem registros vinculados
                </td>
              </tr>
            ) : (
              rows.map((row, rIdx) => (
                <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className="border-b border-slate-100 px-2.5 py-1.5"
                      style={{
                        textAlign: col.align ?? 'left',
                        ...tdCss,
                      }}
                    >
                      {row[col.key] !== undefined ? String(row[col.key]) : '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function renderMap(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode']
) {
  const regions = widget.config.regions?.length
    ? widget.config.regions
    : DEFAULT_MAP_REGIONS;
  const colorRanges = widget.config.colorRanges?.length
    ? widget.config.colorRanges
    : DEFAULT_MAP_RANGES;
  const fallbackColor = widget.config.defaultRegionColor ?? '#E2E8F0';
  const rawRecord = widget.markerKey && data ? data[widget.markerKey] : undefined;
  const record = isRecordData(rawRecord) ? rawRecord : undefined;

  const geoFeatures = widget.config.geoFeatures;
  const geoViewBox = widget.config.geoViewBox ?? '0 0 1000 600';

  const cols = 4;
  const cellW = 74;
  const cellH = 54;
  const gap = 8;

  return (
    <div className="flex h-full flex-col">
      <WidgetHeader widget={widget} theme={theme} />
      <div className="min-h-0 flex-1">
        {geoFeatures && geoFeatures.length > 0 ? (
          <svg
            viewBox={geoViewBox}
            className="h-full w-full"
            preserveAspectRatio="xMidYMid meet"
          >
            {geoFeatures.map((feat, idx) => {
              const rawVal = record ? record[feat.label] : undefined;
              const parsed = parseBrazilianNumber(
                rawVal !== undefined
                  ? rawVal
                  : mode === 'editor'
                  ? DEMO_MAP_VALUES[idx % DEMO_MAP_VALUES.length]
                  : null
              );
              const fill = resolveMapColor(parsed, colorRanges, fallbackColor);
              return (
                <path
                  key={`${feat.label}-${idx}`}
                  d={feat.d}
                  fill={fill}
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                  vectorEffect="non-scaling-stroke"
                >
                  <title>
                    {feat.label}: {parsed !== null ? formatPtBr(parsed, 1) : 'Sem dado'}
                  </title>
                </path>
              );
            })}
          </svg>
        ) : (
          <svg viewBox="0 0 336 140" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
            {regions.map((region, idx) => {
              const col = idx % cols;
              const row = Math.floor(idx / cols);
              const x = 8 + col * (cellW + gap);
              const y = 8 + row * (cellH + gap);

              const rawVal = record ? record[region] : undefined;
              const parsed = parseBrazilianNumber(
                rawVal !== undefined
                  ? rawVal
                  : mode === 'editor'
                  ? DEMO_MAP_VALUES[idx % DEMO_MAP_VALUES.length]
                  : null
              );

              const fill = resolveMapColor(parsed, colorRanges, fallbackColor);
              const isDark = parsed !== null && parsed >= 40;

              return (
                <g key={region}>
                  <rect
                    x={x}
                    y={y}
                    width={cellW}
                    height={cellH}
                    rx={8}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x + cellW / 2}
                    y={y + 22}
                    textAnchor="middle"
                    fontSize={widget.config.labelStyle?.fontSize ?? 8.5}
                    fontWeight={fontWeightToCss(widget.config.labelStyle?.fontWeight) ?? 600}
                    fontStyle={widget.config.labelStyle?.italic ? 'italic' : undefined}
                    fill={widget.config.labelStyle?.color ?? (isDark ? '#FFFFFF' : theme.primaryColor)}
                  >
                    {region.length > 13 ? `${region.slice(0, 12)}…` : region}
                  </text>
                  <text
                    x={x + cellW / 2}
                    y={y + 38}
                    textAnchor="middle"
                    fontSize={widget.config.valueStyle?.fontSize ?? 11}
                    fontWeight={fontWeightToCss(widget.config.valueStyle?.fontWeight) ?? 700}
                    fontStyle={widget.config.valueStyle?.italic ? 'italic' : undefined}
                    fill={widget.config.valueStyle?.color ?? (isDark ? '#FFFFFF' : theme.primaryColor)}
                  >
                    {parsed !== null ? formatPtBr(parsed, 0) : '—'}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      {(widget.config.showLegend ?? true) && (
        <div className="mt-1.5 flex flex-wrap gap-3">
          {colorRanges.map((range, idx) => (
            <div
              key={idx}
              className="flex items-center gap-1.5"
              style={resolveTextStyle(widget.config.legendStyle, theme.secondaryColor, 10, 400)}
            >
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: range.color }} />
              <span>{range.label ?? `${range.min}–${range.max}`}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
