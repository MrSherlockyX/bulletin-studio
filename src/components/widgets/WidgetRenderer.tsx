'use client';

import React from 'react';
import {
  DEFAULT_THEME,
  type BulletinDataMap,
  type BulletinTheme,
  type BulletinWidget,
  type ColorRange,
  type SeriesItem,
  type TableColumnDef,
  type TextElementStyle,
} from '@/types/bulletin';
import {
  evaluateFmtState,
  evaluateVarTrend,
  parseBrazilianNumber,
  resolveComparisonColor,
  resolveMapColor,
  type FmtState,
} from '@/lib/markers/numberParser';
import {
  formatInlineValue,
  interpolateTextMarkers,
  resolveMarkerKey,
} from '@/lib/markers/resolveMarker';

function fontWeightToCss(w?: TextElementStyle['fontWeight']): number | undefined {
  if (w === 'bold') return 700;
  if (w === 'semibold') return 600;
  if (w === 'medium') return 500;
  if (w === 'normal') return 400;
  return undefined;
}

function resolveTextStyle(
  spec: TextElementStyle | undefined,
  fallbackColor: string,
  fallbackSize?: number,
  fallbackWeight?: number
): { fontSize?: number; color: string; fontWeight?: number; fontStyle?: 'italic' | 'normal' } {
  return {
    fontSize: spec?.fontSize ?? fallbackSize,
    color: spec?.color ?? fallbackColor,
    fontWeight: fontWeightToCss(spec?.fontWeight) ?? fallbackWeight,
    fontStyle: spec?.italic ? 'italic' : undefined,
  };
}

export interface WidgetRendererProps {
  widget: BulletinWidget;
  data?: BulletinDataMap;
  theme?: BulletinTheme;
  mode: 'editor' | 'review' | 'print';
  pageMarkerPrefix?: string;
  commentText?: string;
  editingBy?: string | null;
  onCommentChange?: (value: string) => void;
  onCommentFocus?: () => void;
  onCommentBlur?: () => void;
}

type RecordData = Record<string, string | number>;
type TableData = Array<RecordData>;

const DEFAULT_DEMO_SERIES: SeriesItem[] = [
  { key: 'atendimento', label: 'Atendimento', color: '#2563EB' },
  { key: 'resolutividade', label: 'Resolutividade', color: '#0EA5E9' },
  { key: 'agilidade', label: 'Agilidade', color: '#10B981' },
];

const DEFAULT_MAP_REGIONS = [
  'Centro',
  'Copacabana',
  'Tijuca',
  'Barra da Tijuca',
  'Botafogo',
  'Campo Grande',
  'Madureira',
  'Bangu',
];

const DEFAULT_MAP_RANGES: ColorRange[] = [
  { min: 0, max: 39, color: '#DBEAFE', label: 'Baixo (0–39)' },
  { min: 40, max: 74, color: '#3B82F6', label: 'Médio (40–74)' },
  { min: 75, max: 100, color: '#1E3A8A', label: 'Alto (75–100)' },
];

const DEMO_SERIES_VALUES = [84, 72, 91, 65, 78];
const DEMO_MAP_VALUES = [88, 76, 64, 82, 91, 34, 58, 45];

function isRecordData(val: unknown): val is RecordData {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isTableData(val: unknown): val is TableData {
  return Array.isArray(val);
}

function formatPtBr(num: number, decimals = 1): string {
  const isInt = Number.isInteger(num);
  return num.toLocaleString('pt-BR', {
    minimumFractionDigits: isInt ? 0 : decimals,
    maximumFractionDigits: isInt ? 0 : decimals,
  });
}

function getStateColor(state: FmtState, widget: BulletinWidget, theme: BulletinTheme): string {
  if (state === 'good') return widget.config.goodColor ?? theme.goodColor;
  if (state === 'bad') return widget.config.badColor ?? theme.badColor;
  return widget.config.neutralColor ?? theme.neutralColor;
}

function WidgetHeader({
  widget,
  theme,
}: {
  widget: BulletinWidget;
  theme: BulletinTheme;
}) {
  const { title, subtitle, showHeader = true, frameless, titleStyle, subtitleStyle } = widget.config;
  if (frameless || !showHeader || (!title && !subtitle)) return null;

  const tStyle = resolveTextStyle(
    titleStyle,
    widget.config.textColor ?? theme.primaryColor,
    12,
    600
  );
  const sStyle = resolveTextStyle(subtitleStyle, theme.neutralColor, 11, 400);

  return (
    <div className="mb-2 flex items-start justify-between gap-2">
      <div className="min-w-0">
        {title && (
          <h3 className="truncate tracking-tight" style={tStyle}>
            {title}
          </h3>
        )}
        {subtitle && (
          <p className="truncate" style={sStyle}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function renderKpi(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode']
) {
  const raw = widget.markerKey && data ? data[widget.markerKey] : undefined;
  const hasReal = raw !== undefined && raw !== null && raw !== '' && !isRecordData(raw) && !isTableData(raw);
  const displayRaw = hasReal ? raw : mode === 'editor' ? '87,4' : '—';

  const parsed = typeof displayRaw === 'number' || typeof displayRaw === 'string'
    ? parseBrazilianNumber(displayRaw)
    : null;

  const formattedValue =
    parsed !== null
      ? formatPtBr(parsed, 1)
      : String(displayRaw);

  const accent = widget.config.accentColor ?? theme.accentColor;
  const valCss = resolveTextStyle(
    widget.config.valueStyle,
    widget.config.textColor ?? theme.primaryColor,
    widget.config.fontSize ?? 32,
    fontWeightToCss(widget.config.fontWeight) ?? 700
  );

  return (
    <div className="flex h-full flex-col justify-between">
      <WidgetHeader widget={widget} theme={theme} />
      <div className="flex items-baseline gap-1.5" style={{ justifyContent: widget.config.textAlign === 'center' ? 'center' : widget.config.textAlign === 'right' ? 'flex-end' : 'flex-start' }}>
        {widget.config.prefix && (
          <span className="text-sm font-medium" style={{ color: theme.secondaryColor }}>
            {widget.config.prefix}
          </span>
        )}
        <span
          className="leading-none tracking-tight"
          style={valCss}
        >
          {formattedValue}
        </span>
        {widget.config.unit && (
          <span className="text-xs font-medium" style={{ color: theme.neutralColor }}>
            {widget.config.unit}
          </span>
        )}
      </div>
      <div className="mt-2 h-1 w-10 rounded-full" style={{ backgroundColor: accent }} />
    </div>
  );
}

function renderTxt(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode'],
  pageMarkerPrefix?: string
) {
  const staticTemplate = widget.config.staticText;
  const hasInlineMarkers = Boolean(staticTemplate && /\{[^{}]+\}/.test(staticTemplate));
  const raw = widget.markerKey && data ? data[widget.markerKey] : undefined;
  const hasReal = typeof raw === 'string' || typeof raw === 'number';

  const text = hasInlineMarkers && staticTemplate
    ? interpolateTextMarkers(
        staticTemplate,
        data,
        pageMarkerPrefix,
        mode,
        widget.config.inlineFormats
      )
    : hasReal
    ? formatInlineValue(raw, widget.config.valueFormat ?? 'raw')
    : staticTemplate ??
      (mode === 'editor'
        ? 'Texto demonstrativo para visualização de conteúdo descritivo no boletim.'
        : '—');

  const vAlign = widget.config.verticalAlign ?? 'top';
  const justifyContent =
    vAlign === 'middle' ? 'center' : vAlign === 'bottom' ? 'flex-end' : 'flex-start';

  return (
    <div className="flex h-full flex-col">
      <WidgetHeader widget={widget} theme={theme} />
      <div
        className="flex flex-1 flex-col overflow-hidden"
        style={{ justifyContent }}
      >
        <p
          className="whitespace-pre-wrap"
          style={{
            fontSize: widget.config.fontSize ?? 13,
            lineHeight: widget.config.lineHeight ?? 1.5,
            fontWeight:
              widget.config.fontWeight === 'bold'
                ? 700
                : widget.config.fontWeight === 'semibold'
                ? 600
                : widget.config.fontWeight === 'medium'
                ? 500
                : 400,
            textAlign: widget.config.textAlign ?? 'left',
            color: widget.config.textColor ?? theme.secondaryColor,
          }}
        >
          {text}
        </p>
      </div>
    </div>
  );
}

function renderRangeTxt(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode']
) {
  const raw = widget.markerKey && data ? data[widget.markerKey] : undefined;
  const hasReal = typeof raw === 'string' || typeof raw === 'number';
  const parsed = parseBrazilianNumber(hasReal ? raw : mode === 'editor' ? 78 : null);
  const ranges = widget.config.colorRanges ?? [];
  const fallbackColor = widget.config.textColor ?? theme.primaryColor;
  const textColor =
    widget.config.rangeMode === 'comparison'
      ? resolveComparisonColor(parsed, widget.config.comparisonRules, fallbackColor)
      : resolveMapColor(parsed, ranges, fallbackColor);

  const display = hasReal
    ? `${widget.config.prefix ?? ''}${String(raw)}${widget.config.unit ?? ''}`
    : mode === 'editor'
    ? `${widget.config.prefix ?? ''}78${widget.config.unit ?? ''}`
    : '—';

  const hAlign = widget.config.textAlign ?? 'center';
  const vAlign = widget.config.verticalAlign ?? 'middle';
  const justifyContent =
    vAlign === 'middle' ? 'center' : vAlign === 'bottom' ? 'flex-end' : 'flex-start';

  return (
    <div className="flex h-full flex-col">
      <WidgetHeader widget={widget} theme={theme} />
      <div className="flex flex-1 flex-col overflow-hidden" style={{ justifyContent }}>
        <span
          className="leading-tight tracking-tight tabular-nums"
          style={{
            color: textColor,
            fontSize: widget.config.fontSize ?? 28,
            fontWeight:
              widget.config.fontWeight === 'normal'
                ? 400
                : widget.config.fontWeight === 'medium'
                ? 500
                : widget.config.fontWeight === 'semibold'
                ? 600
                : 700,
            textAlign: hAlign,
          }}
        >
          {display}
        </span>
      </div>
    </div>
  );
}

function renderFmt(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode']
) {
  const raw = widget.markerKey && data ? data[widget.markerKey] : undefined;
  const hasReal = typeof raw === 'string' || typeof raw === 'number';
  const effectiveRaw = hasReal ? raw : mode === 'editor' ? '84,5' : null;
  const num = parseBrazilianNumber(effectiveRaw);
  const threshold = widget.config.threshold ?? 80;
  const aboveIsGood = widget.config.aboveIsGood ?? true;
  const fmtState = evaluateFmtState(num, threshold, aboveIsGood);
  const stateColor = getStateColor(fmtState, widget, theme);

  const badgeLabel =
    fmtState === 'good'
      ? 'Dentro da meta'
      : fmtState === 'bad'
      ? 'Abaixo do esperado'
      : 'Neutro';

  return (
    <div className="flex h-full flex-col justify-between">
      <WidgetHeader widget={widget} theme={theme} />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-1">
          <span
            className="leading-none tracking-tight"
            style={{
              fontSize: widget.config.fontSize ?? 30,
              fontWeight: 700,
              color: stateColor,
            }}
          >
            {num !== null ? formatPtBr(num, 1) : '—'}
          </span>
          {widget.config.unit && (
            <span className="text-xs font-semibold" style={{ color: stateColor }}>
              {widget.config.unit}
            </span>
          )}
        </div>
        <span
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
          style={{
            backgroundColor: `${stateColor}18`,
            color: stateColor,
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: stateColor }}
          />
          {badgeLabel}
        </span>
      </div>
      {threshold !== null && threshold !== undefined && (
        <div className="mt-1 text-[11px]" style={{ color: theme.neutralColor }}>
          Meta: {aboveIsGood ? '≥' : '≤'} {formatPtBr(threshold, 1)}
          {widget.config.unit ?? ''}
        </div>
      )}
    </div>
  );
}

function renderVar(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode']
) {
  const keyA = widget.config.compareKeyA ?? widget.markerKey;
  const keyB = widget.config.compareKeyB;

  const rawA = keyA && data ? data[keyA] : undefined;
  const rawB = keyB && data ? data[keyB] : undefined;

  const hasA = typeof rawA === 'string' || typeof rawA === 'number';
  const hasB = typeof rawB === 'string' || typeof rawB === 'number';

  const valA = parseBrazilianNumber(hasA ? rawA : mode === 'editor' ? 92 : null);
  const valB = parseBrazilianNumber(hasB ? rawB : mode === 'editor' ? 81 : null);

  const operation = widget.config.varOperation ?? 'percent_change';
  const varStyle = widget.config.varStyle ?? 'trend_focus';
  const aboveIsGood = widget.config.aboveIsGood ?? true;
  const { diff, state } = evaluateVarTrend(valA, valB, operation, aboveIsGood);
  const stateColor = getStateColor(state, widget, theme);

  const arrow = diff !== null && diff > 0 ? '▲' : diff !== null && diff < 0 ? '▼' : '—';
  const sign = diff !== null && diff > 0 ? '+' : '';
  const suffix = operation === 'percent_change' ? '%' : widget.config.unit ?? '';
  const baseFontSize = widget.config.fontSize ?? 28;
  const iconBoxSize = Math.max(16, Math.round(baseFontSize * 1.15));
  const iconFontSize = Math.max(10, Math.round(baseFontSize * 0.5));
  const subFontSize = Math.max(9, Math.round(baseFontSize * 0.4));
  const showComparison = widget.config.showComparisonValues ?? true;

  const hAlign = widget.config.textAlign ?? 'left';
  const vAlign = widget.config.verticalAlign ?? 'middle';
  const justifyMain =
    hAlign === 'center' ? 'center' : hAlign === 'right' ? 'flex-end' : 'flex-start';
  const justifyOuter =
    vAlign === 'top' ? 'flex-start' : vAlign === 'bottom' ? 'flex-end' : 'space-between';

  if (varStyle === 'arrow_only') {
    return (
      <div className="flex h-full flex-col" style={{ justifyContent: justifyOuter }}>
        <WidgetHeader widget={widget} theme={theme} />
        <div className="flex items-center" style={{ justifyContent: justifyMain }}>
          <span
            className="inline-flex shrink-0 items-center justify-center rounded-lg font-bold"
            style={{
              width: iconBoxSize,
              height: iconBoxSize,
              fontSize: Math.max(12, Math.round(baseFontSize * 0.65)),
              backgroundColor: `${stateColor}18`,
              color: stateColor,
            }}
          >
            {arrow}
          </span>
        </div>
        {showComparison && (
          <div
            className="mt-1 flex items-center gap-3"
            style={{
              color: theme.neutralColor,
              fontSize: subFontSize,
              justifyContent: justifyMain,
            }}
          >
            <span>Atual: {valA !== null ? formatPtBr(valA, 1) : '—'}</span>
            <span>Anterior: {valB !== null ? formatPtBr(valB, 1) : '—'}</span>
          </div>
        )}
      </div>
    );
  }

  if (varStyle === 'numbers_focus') {
    return (
      <div className="flex h-full flex-col" style={{ justifyContent: justifyOuter }}>
        <WidgetHeader widget={widget} theme={theme} />
        <div
          className="flex flex-wrap items-start gap-2"
          style={{ justifyContent: justifyMain }}
        >
          <span
            className="leading-none tracking-tight tabular-nums font-bold"
            style={{
              fontSize: baseFontSize,
              color: widget.config.textColor ?? theme.primaryColor,
            }}
          >
            {valA !== null ? `${formatPtBr(valA, 1)}${widget.config.unit ?? ''}` : '—'}
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold tabular-nums"
            style={{
              fontSize: Math.max(10, Math.round(baseFontSize * 0.42)),
              backgroundColor: `${stateColor}18`,
              color: stateColor,
            }}
          >
            <span>{arrow}</span>
            <span>{diff !== null ? `${sign}${formatPtBr(diff, 1)}${suffix}` : '—'}</span>
          </span>
        </div>
        {showComparison && (
          <div
            className="mt-1 flex items-center gap-3"
            style={{
              color: theme.neutralColor,
              fontSize: subFontSize,
              justifyContent: justifyMain,
            }}
          >
            <span>Anterior: {valB !== null ? formatPtBr(valB, 1) : '—'}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col" style={{ justifyContent: justifyOuter }}>
      <WidgetHeader widget={widget} theme={theme} />
      <div
        className="flex items-center gap-2"
        style={{ justifyContent: justifyMain }}
      >
        <span
          className="inline-flex shrink-0 items-center justify-center rounded-lg font-bold"
          style={{
            width: iconBoxSize,
            height: iconBoxSize,
            fontSize: iconFontSize,
            backgroundColor: `${stateColor}18`,
            color: stateColor,
          }}
        >
          {arrow}
        </span>
        <div className="flex items-baseline gap-1">
          <span
            className="leading-none tracking-tight tabular-nums"
            style={{
              fontSize: baseFontSize,
              fontWeight: 700,
              color: stateColor,
            }}
          >
            {diff !== null ? `${sign}${formatPtBr(diff, 1)}${suffix}` : '—'}
          </span>
        </div>
      </div>
      {showComparison && (
        <div
          className="mt-1 flex items-center gap-3"
          style={{
            color: theme.neutralColor,
            fontSize: subFontSize,
            justifyContent: justifyMain,
          }}
        >
          <span>Atual: {valA !== null ? formatPtBr(valA, 1) : '—'}</span>
          <span>Anterior: {valB !== null ? formatPtBr(valB, 1) : '—'}</span>
        </div>
      )}
    </div>
  );
}

function resolveSeriesData(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  mode: WidgetRendererProps['mode'],
  pageMarkerPrefix?: string
): Array<{ key: string; label: string; color: string; value: number }> {
  const series = widget.config.series?.length ? widget.config.series : DEFAULT_DEMO_SERIES;
  const rawRecord = widget.markerKey && data ? data[widget.markerKey] : undefined;
  const record = isRecordData(rawRecord) ? rawRecord : undefined;

  return series.map((item, idx) => {
    const resolvedItemMarker = resolveMarkerKey(item.markerKey, pageMarkerPrefix);
    const scalarVal =
      resolvedItemMarker && data ? data[resolvedItemMarker] : undefined;
    const rawVal =
      scalarVal !== undefined && !isRecordData(scalarVal) && !Array.isArray(scalarVal)
        ? scalarVal
        : record
        ? record[item.key]
        : undefined;
    const parsed = parseBrazilianNumber(rawVal);
    const fallback = mode === 'editor' ? DEMO_SERIES_VALUES[idx % DEMO_SERIES_VALUES.length] : 0;
    return {
      ...item,
      value: parsed ?? fallback,
    };
  });
}

function renderBar(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode'],
  pageMarkerPrefix?: string
) {
  const items = resolveSeriesData(widget, data, mode, pageMarkerPrefix);
  const orientation = widget.config.orientation ?? 'vertical';
  const showValues = widget.config.showValues ?? true;
  const showLabels = widget.config.showLabels ?? true;
  const showLegend = widget.config.showLegend ?? true;
  const frameless = Boolean(widget.config.frameless);
  const barRadius = widget.config.borderRadius ?? 4;
  const maxVal = Math.max(widget.config.tierMax ?? 0, ...items.map((i) => i.value), 1);

  const valCss = resolveTextStyle(
    widget.config.valueStyle,
    widget.config.textColor ?? theme.primaryColor,
    10,
    600
  );
  const lblCss = resolveTextStyle(
    widget.config.labelStyle,
    orientation === 'horizontal' ? (widget.config.textColor ?? theme.secondaryColor) : theme.neutralColor,
    9.5,
    400
  );
  const legCss = resolveTextStyle(
    widget.config.legendStyle,
    theme.secondaryColor,
    10,
    400
  );

  if (frameless) {
    return (
      <div className="flex h-full w-full flex-col">
        <div className="min-h-0 flex-1 w-full">
          {orientation === 'vertical' ? (
            <div className="flex h-full w-full items-end gap-1.5">
              {items.map((item) => {
                const pct = Math.max(3, (Math.max(0, item.value) / maxVal) * 100);
                return (
                  <div
                    key={item.key}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                  >
                    {showValues && (
                      <span
                        className="shrink-0 tabular-nums leading-none"
                        style={valCss}
                      >
                        {formatPtBr(item.value, 1)}
                      </span>
                    )}
                    <div className="flex min-h-0 w-full flex-1 items-end">
                      <div
                        className="w-full"
                        style={{
                          height: `${pct}%`,
                          backgroundColor: item.color,
                          borderRadius: barRadius,
                        }}
                      />
                    </div>
                    {showLabels && (
                      <span
                        className="w-full shrink-0 truncate text-center leading-tight"
                        style={lblCss}
                      >
                        {item.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-full w-full flex-col justify-between gap-1.5">
              {items.map((item) => {
                const pct = Math.max(3, (Math.max(0, item.value) / maxVal) * 100);
                return (
                  <div key={item.key} className="flex min-h-0 flex-1 items-center gap-2">
                    {showLabels && (
                      <span
                        className="w-20 shrink-0 truncate"
                        style={lblCss}
                      >
                        {item.label}
                      </span>
                    )}
                    <div className="flex h-full min-w-0 flex-1 items-center">
                      <div
                        className="h-full max-h-6"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: item.color,
                          borderRadius: barRadius,
                        }}
                      />
                    </div>
                    {showValues && (
                      <span
                        className="shrink-0 tabular-nums"
                        style={valCss}
                      >
                        {formatPtBr(item.value, 1)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {showLegend && (
          <div className="mt-1 flex flex-wrap gap-3">
            {items.map((item) => (
              <div
                key={item.key}
                className="flex items-center gap-1.5"
                style={legCss}
              >
                <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: item.color }} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <WidgetHeader widget={widget} theme={theme} />
      <div className="min-h-0 flex-1">
        {orientation === 'vertical' ? (
          <svg viewBox="0 0 320 150" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
            {[0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = 122 - ratio * 98;
              return (
                <line
                  key={ratio}
                  x1="20"
                  y1={y}
                  x2="306"
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              );
            })}
            <line x1="20" y1="122" x2="306" y2="122" stroke="#CBD5E1" strokeWidth="1" />
            {items.map((item, idx) => {
              const slotWidth = 270 / Math.max(items.length, 1);
              const barWidth = Math.min(44, slotWidth * 0.58);
              const x = 28 + idx * slotWidth + (slotWidth - barWidth) / 2;
              const barHeight = Math.max(2, (item.value / maxVal) * 96);
              const y = 122 - barHeight;
              return (
                <g key={item.key}>
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx={Math.min(16, barRadius)}
                    fill={item.color}
                  />
                  {showValues && (
                    <text
                      x={x + barWidth / 2}
                      y={y - 5}
                      textAnchor="middle"
                      fontSize={valCss.fontSize}
                      fontWeight={valCss.fontWeight}
                      fontStyle={valCss.fontStyle}
                      fill={valCss.color}
                    >
                      {formatPtBr(item.value, 1)}
                    </text>
                  )}
                  {showLabels && (
                    <text
                      x={x + barWidth / 2}
                      y={137}
                      textAnchor="middle"
                      fontSize={lblCss.fontSize}
                      fontWeight={lblCss.fontWeight}
                      fontStyle={lblCss.fontStyle}
                      fill={lblCss.color}
                    >
                      {item.label.slice(0, 12)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        ) : (
          <svg viewBox="0 0 320 140" className="h-full w-full" preserveAspectRatio="xMidYMid meet">
            {items.map((item, idx) => {
              const rowHeight = 120 / Math.max(items.length, 1);
              const barHeight = Math.min(20, rowHeight * 0.56);
              const y = 10 + idx * rowHeight + (rowHeight - barHeight) / 2;
              const barX = showLabels ? 92 : 8;
              const maxBarW = showLabels ? 175 : 258;
              const barWidth = Math.max(4, (item.value / maxVal) * maxBarW);
              return (
                <g key={item.key}>
                  {showLabels && (
                    <text
                      x="4"
                      y={y + barHeight / 2 + 3}
                      fontSize={lblCss.fontSize}
                      fontWeight={lblCss.fontWeight}
                      fontStyle={lblCss.fontStyle}
                      fill={lblCss.color}
                    >
                      {item.label.slice(0, 14)}
                    </text>
                  )}
                  <rect
                    x={barX}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx={Math.min(16, barRadius)}
                    fill={item.color}
                  />
                  {showValues && (
                    <text
                      x={barX + barWidth + 6}
                      y={y + barHeight / 2 + 3}
                      fontSize={valCss.fontSize}
                      fontWeight={valCss.fontWeight}
                      fontStyle={valCss.fontStyle}
                      fill={valCss.color}
                    >
                      {formatPtBr(item.value, 1)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>
      {showLegend && (
        <div className="mt-1.5 flex flex-wrap gap-3">
          {items.map((item) => (
            <div key={item.key} className="flex items-center gap-1.5" style={legCss}>
              <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: item.color }} />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function renderStack(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode'],
  pageMarkerPrefix?: string
) {
  const items = resolveSeriesData(widget, data, mode, pageMarkerPrefix);
  const total = items.reduce((acc, item) => acc + Math.max(0, item.value), 0) || 1;
  const showValues = widget.config.showValues ?? true;
  const showLegend = widget.config.showLegend ?? true;
  const showTotal = widget.config.showTotal ?? true;
  const frameless = Boolean(widget.config.frameless);
  const stackValCss = resolveTextStyle(widget.config.valueStyle, '#FFFFFF', 11, 700);
  const stackSvgValCss = resolveTextStyle(widget.config.valueStyle, '#FFFFFF', 10, 700);
  const stackLegCss = resolveTextStyle(widget.config.legendStyle, theme.secondaryColor, 10, 400);

  if (frameless) {
    return (
      <div className="flex h-full w-full flex-col">
        <div
          className="flex min-h-0 flex-1 w-full overflow-hidden bg-slate-100"
          style={{ borderRadius: widget.config.borderRadius ?? 6 }}
        >
          {items.map((item) => {
            const pct = (Math.max(0, item.value) / total) * 100;
            return (
              <div
                key={item.key}
                style={{ width: `${pct}%`, backgroundColor: item.color }}
                className="flex h-full items-center justify-center overflow-hidden"
              >
                {showValues && pct >= 8 && (
                  <span className="leading-none select-none" style={stackValCss}>
                    {Math.round(pct)}%
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {showLegend && (
          <div className="mt-1 flex flex-wrap gap-3">
            {items.map((item) => {
              const pct = Math.round((Math.max(0, item.value) / total) * 100);
              return (
                <div key={item.key} className="flex items-center gap-1.5" style={stackLegCss}>
                  <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: item.color }} />
                  <span>
                    {item.label} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  let currentX = 12;
  const totalBarWidth = 296;
  const barY = showTotal ? 20 : 14;

  return (
    <div className="flex h-full flex-col justify-between">
      <WidgetHeader widget={widget} theme={theme} />
      <div className="my-auto">
        <svg
          viewBox={showTotal ? '0 0 320 76' : '0 0 320 56'}
          className={showTotal ? 'h-24 w-full' : 'h-16 w-full'}
          preserveAspectRatio="xMidYMid meet"
        >
          <rect x="12" y={barY} width={totalBarWidth} height="28" rx="6" fill="#F1F5F9" />
          {items.map((item) => {
            const pct = (Math.max(0, item.value) / total) * 100;
            const segWidth = (Math.max(0, item.value) / total) * totalBarWidth;
            const x = currentX;
            currentX += segWidth;
            return (
              <g key={item.key}>
                <rect
                  x={x}
                  y={barY}
                  width={Math.max(0, segWidth)}
                  height="28"
                  fill={item.color}
                />
                {showValues && segWidth > 34 && (
                  <text
                    x={x + segWidth / 2}
                    y={barY + 18}
                    textAnchor="middle"
                    fontSize={stackSvgValCss.fontSize}
                    fontWeight={stackSvgValCss.fontWeight}
                    fontStyle={stackSvgValCss.fontStyle}
                    fill={stackSvgValCss.color}
                  >
                    {Math.round(pct)}%
                  </text>
                )}
              </g>
            );
          })}
          {showTotal && showValues && (
            <text x="12" y="64" fontSize={stackLegCss.fontSize} fill={theme.neutralColor}>
              Total acumulado: {formatPtBr(total, 1)}
            </text>
          )}
        </svg>
      </div>
      {showLegend && (
        <div className="mt-1 flex flex-wrap gap-3">
          {items.map((item) => {
            const pct = Math.round((Math.max(0, item.value) / total) * 100);
            return (
              <div key={item.key} className="flex items-center gap-1.5" style={stackLegCss}>
                <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: item.color }} />
                <span>
                  {item.label} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
): string {
  const startRad = ((startAngle - 90) * Math.PI) / 180;
  const endRad = ((endAngle - 90) * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(endRad);
  const y1 = cy + radius * Math.sin(endRad);
  const x2 = cx + radius * Math.cos(startRad);
  const y2 = cy + radius * Math.sin(startRad);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${x2} ${y2} A ${radius} ${radius} 0 ${largeArc} 1 ${x1} ${y1} Z`;
}

function renderPie(
  widget: BulletinWidget,
  data: BulletinDataMap | undefined,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode'],
  pageMarkerPrefix?: string
) {
  const items = resolveSeriesData(widget, data, mode, pageMarkerPrefix);
  const total = items.reduce((acc, item) => acc + Math.max(0, item.value), 0) || 1;
  const donut = widget.config.donut ?? true;
  const showLegend = widget.config.showLegend ?? true;
  const showValues = widget.config.showValues ?? true;
  const showTotal = widget.config.showTotal ?? true;
  const legendPosition = widget.config.legendPosition ?? 'right';
  const isVerticalLegend = legendPosition === 'top' || legendPosition === 'bottom';
  const pieSliceValCss = resolveTextStyle(widget.config.valueStyle, '#FFFFFF', 8.5, 700);
  const pieTotalCss = resolveTextStyle(widget.config.valueStyle, theme.primaryColor, 11, 700);
  const pieLegCss = resolveTextStyle(
    widget.config.legendStyle,
    theme.secondaryColor,
    isVerticalLegend ? 10 : 11,
    400
  );

  let cumulativeAngle = 0;

  const containerDirectionClass =
    legendPosition === 'left'
      ? 'flex-row-reverse'
      : legendPosition === 'top'
      ? 'flex-col-reverse'
      : legendPosition === 'bottom'
      ? 'flex-col'
      : 'flex-row';

  return (
    <div className="flex h-full flex-col">
      <WidgetHeader widget={widget} theme={theme} />
      <div className={`flex min-h-0 flex-1 items-center gap-3 ${containerDirectionClass}`}>
        <div
          className={
            isVerticalLegend || !showLegend
              ? 'flex min-h-0 w-full flex-1 items-center justify-center'
              : 'flex h-full shrink-0 items-center justify-center'
          }
        >
          <svg
            viewBox="0 0 120 120"
            className={
              isVerticalLegend || !showLegend
                ? 'h-full max-h-full w-auto max-w-full aspect-square'
                : 'h-full max-h-36 w-36 shrink-0'
            }
          >
            {items.map((item) => {
              const sliceAngle = (Math.max(0, item.value) / total) * 360;
              const start = cumulativeAngle;
              const end = cumulativeAngle + Math.min(sliceAngle, 359.99);
              const midAngle = start + sliceAngle / 2;
              cumulativeAngle += sliceAngle;
              if (sliceAngle <= 0) return null;

              const pct = Math.round((Math.max(0, item.value) / total) * 100);
              const labelRadius = donut ? 39 : 31;
              const midRad = ((midAngle - 90) * Math.PI) / 180;
              const lx = 60 + labelRadius * Math.cos(midRad);
              const ly = 60 + labelRadius * Math.sin(midRad);

              return (
                <g key={item.key}>
                  <path
                    d={describeArc(60, 60, 50, start, end)}
                    fill={item.color}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  {showValues && sliceAngle >= 22 && (
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={pieSliceValCss.fontSize}
                      fontWeight={pieSliceValCss.fontWeight}
                      fontStyle={pieSliceValCss.fontStyle}
                      fill={pieSliceValCss.color}
                    >
                      {pct}%
                    </text>
                  )}
                </g>
              );
            })}
            {donut && (
              <>
                <circle cx="60" cy="60" r="28" fill={widget.config.backgroundColor ?? '#FFFFFF'} />
                {showTotal && (
                  <>
                    <text
                      x="60"
                      y="58"
                      textAnchor="middle"
                      fontSize={pieTotalCss.fontSize}
                      fontWeight={pieTotalCss.fontWeight}
                      fontStyle={pieTotalCss.fontStyle}
                      fill={pieTotalCss.color}
                    >
                      {formatPtBr(total, 0)}
                    </text>
                    <text
                      x="60"
                      y="70"
                      textAnchor="middle"
                      fontSize="7.5"
                      fill={theme.neutralColor}
                    >
                      Total
                    </text>
                  </>
                )}
              </>
            )}
          </svg>
        </div>

        {showLegend && (
          <div
            className={
              isVerticalLegend
                ? 'flex w-full shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1'
                : 'flex min-w-0 flex-1 flex-col gap-1.5'
            }
          >
            {items.map((item) => {
              const pct = Math.round((Math.max(0, item.value) / total) * 100);
              return (
                <div
                  key={item.key}
                  className={
                    isVerticalLegend
                      ? 'flex items-center gap-1.5'
                      : 'flex items-center justify-between gap-2'
                  }
                  style={pieLegCss}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">
                      {item.label}
                    </span>
                  </div>
                  <span className="shrink-0 font-semibold" style={{ color: widget.config.legendStyle?.color ?? theme.primaryColor }}>
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function renderTable(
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

function renderMap(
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

function renderComment(
  widget: BulletinWidget,
  theme: BulletinTheme,
  props: WidgetRendererProps
) {
  const {
    mode,
    commentText = '',
    editingBy,
    onCommentChange,
    onCommentFocus,
    onCommentBlur,
  } = props;
  const maxChars = widget.config.maxChars ?? 500;
  const unlimitedChars = Boolean(widget.config.unlimitedChars);
  const placeholder =
    widget.config.placeholder ?? 'Escreva aqui os comentários e observações...';
  const teamLabel = widget.config.teamLabel ?? 'Equipe Técnica';

  const displayText =
    commentText ||
    (mode === 'editor'
      ? 'Espaço reservado para parecer técnico colaborativo na etapa de revisão.'
      : '');

  const titleCss = resolveTextStyle(
    widget.config.titleStyle,
    widget.config.textColor ?? theme.primaryColor,
    12,
    600
  );
  const labelCss = resolveTextStyle(
    widget.config.labelStyle,
    widget.config.accentColor ?? theme.accentColor,
    10,
    500
  );
  const bodyStyle: React.CSSProperties = {
    fontSize: widget.config.fontSize ?? 12,
    lineHeight: widget.config.lineHeight ?? 1.5,
    fontWeight: fontWeightToCss(widget.config.fontWeight) ?? 400,
    fontStyle: widget.config.fontItalic ? 'italic' : 'normal',
    textAlign: widget.config.textAlign ?? 'left',
    color: widget.config.textColor ?? '#1E293B',
  };

  return (
    <div className="flex h-full flex-col">
      {(widget.config.showHeader ?? true) && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            {widget.config.title && (
              <h3 className="truncate" style={titleCss}>
                {widget.config.title}
              </h3>
            )}
          </div>
          {teamLabel && (
            <span
              className="shrink-0 rounded-full px-2 py-0.5"
              style={{
                backgroundColor: `${widget.config.accentColor ?? theme.accentColor}15`,
                ...labelCss,
              }}
            >
              {teamLabel}
            </span>
          )}
        </div>
      )}

      {mode === 'review' ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <textarea
            value={commentText}
            maxLength={unlimitedChars ? undefined : maxChars}
            placeholder={placeholder}
            onChange={(e) => onCommentChange?.(e.target.value)}
            onFocus={() => onCommentFocus?.()}
            onBlur={() => onCommentBlur?.()}
            style={bodyStyle}
            className="min-h-0 flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50/60 p-2 outline-none focus:border-blue-500 focus:bg-white"
          />
          {(editingBy || !unlimitedChars) && (
            <div className="mt-1.5 flex items-center justify-between text-[10px]">
              <span className="font-medium text-amber-600">
                {editingBy ? `● ${editingBy} está digitando...` : ''}
              </span>
              {!unlimitedChars && (
                <span style={{ color: theme.neutralColor }}>
                  {commentText.length}/{maxChars}
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-2.5">
          <p className="min-h-0 flex-1 overflow-hidden whitespace-pre-wrap break-words" style={bodyStyle}>
            {displayText || placeholder}
          </p>
          {mode === 'editor' && !unlimitedChars && (
            <span className="mt-1 shrink-0 self-end text-[10px]" style={{ color: theme.neutralColor }}>
              Limite: {maxChars} caracteres
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function renderShape(widget: BulletinWidget, theme: BulletinTheme) {
  const kind = widget.config.shapeKind ?? 'rect';
  const accent = widget.config.accentColor ?? theme.accentColor;
  const showBorder = widget.config.showBorder ?? true;
  const fillColor = widget.config.transparentBackground
    ? 'transparent'
    : widget.config.backgroundColor ?? accent;
  const strokeColor = showBorder ? (widget.config.borderColor ?? accent) : 'none';
  const strokeWidth = showBorder ? 2.5 : 0;

  if (kind === 'line') {
    const lineThickness = Math.max(1, Math.min(40, widget.config.strokeWidth ?? 3));
    return (
      <div className="flex h-full w-full items-center">
        <div
          style={{
            width: '100%',
            height: `${lineThickness}px`,
            backgroundColor: widget.config.borderColor ?? accent,
            borderRadius: 9999,
          }}
        />
      </div>
    );
  }

  if (kind === 'circle') {
    const label = widget.config.staticText || (widget.config.showHeader ? widget.config.title : '') || '';
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 200 200" className="h-full w-full" preserveAspectRatio="none">
          <ellipse
            cx="100"
            cy="100"
            rx="94"
            ry="94"
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {label && (
          <span
            className="pointer-events-none absolute inset-0 flex items-center justify-center p-2 text-center"
            style={{
              color: widget.config.textColor ?? theme.primaryColor,
              fontSize: widget.config.fontSize ?? 14,
              fontWeight: widget.config.fontWeight === 'bold' ? 700 : 600,
            }}
          >
            {label}
          </span>
        )}
      </div>
    );
  }

  if (kind === 'polygon') {
    const sides = Math.min(12, Math.max(3, Math.round(widget.config.polygonSides ?? 6)));
    const rotation = widget.config.polygonRotation ?? 0;
    const cx = 100;
    const cy = 100;
    const radius = 88;
    const points = Array.from({ length: sides }, (_, idx) => {
      const angleDeg = -90 + rotation + (360 * idx) / sides;
      const angleRad = (angleDeg * Math.PI) / 180;
      const px = cx + radius * Math.cos(angleRad);
      const py = cy + radius * Math.sin(angleRad);
      return `${px.toFixed(2)},${py.toFixed(2)}`;
    }).join(' ');
    const label = widget.config.staticText || (widget.config.showHeader ? widget.config.title : '') || '';

    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 200 200" className="h-full w-full" preserveAspectRatio="none">
          <polygon
            points={points}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {label && (
          <span
            className="pointer-events-none absolute inset-0 flex items-center justify-center p-2 text-center"
            style={{
              color: widget.config.textColor ?? theme.primaryColor,
              fontSize: widget.config.fontSize ?? 14,
              fontWeight: widget.config.fontWeight === 'bold' ? 700 : 600,
            }}
          >
            {label}
          </span>
        )}
      </div>
    );
  }

  if (kind === 'arrow') {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 200 100" className="h-full w-full" preserveAspectRatio="none">
          <polygon
            points="8,35 130,35 130,12 192,50 130,88 130,65 8,65"
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    );
  }

  if (kind === 'badge') {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <span
          className="inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold"
          style={{
            backgroundColor: widget.config.backgroundColor ?? `${accent}18`,
            color: widget.config.textColor ?? accent,
            border: `1px solid ${widget.config.borderColor ?? accent}`,
          }}
        >
          {widget.config.staticText ?? widget.config.title ?? 'Destaque'}
        </span>
      </div>
    );
  }

  const hAlign = widget.config.textAlign ?? 'center';
  const vAlign = widget.config.verticalAlign ?? 'middle';
  return (
    <div
      className="flex h-full w-full p-2"
      style={{
        justifyContent:
          hAlign === 'left' ? 'flex-start' : hAlign === 'right' ? 'flex-end' : 'center',
        alignItems:
          vAlign === 'top' ? 'flex-start' : vAlign === 'bottom' ? 'flex-end' : 'center',
        textAlign: hAlign,
        color: widget.config.textColor ?? theme.primaryColor,
        fontSize: widget.config.fontSize ?? 14,
        fontWeight: widget.config.fontWeight === 'bold' ? 700 : 600,
      }}
    >
      {widget.config.staticText || (widget.config.showHeader ? widget.config.title : '') || ''}
    </div>
  );
}

function prepareSvgMarkup(
  rawSvg: string,
  fit: 'contain' | 'cover' | 'fill',
  overrideColor?: boolean,
  targetColor?: string
): string {
  let clean = rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '');

  const preserveAspectRatio =
    fit === 'fill'
      ? 'none'
      : fit === 'cover'
      ? 'xMidYMid slice'
      : 'xMidYMid meet';

  clean = clean.replace(/<svg\b([^>]*)>/i, (_full, attrs: string) => {
    const cleanedAttrs = attrs
      .replace(/\s(width|height|preserveAspectRatio)\s*=\s*(['"]).*?\2/gi, '')
      .trim();
    return `<svg ${cleanedAttrs} width="100%" height="100%" preserveAspectRatio="${preserveAspectRatio}">`;
  });

  if (overrideColor && targetColor) {
    clean = clean
      .replace(/fill\s*=\s*(['"])(?!none|transparent)([^'"]*)\1/gi, `fill="${targetColor}"`)
      .replace(/stroke\s*=\s*(['"])(?!none|transparent)([^'"]*)\1/gi, `stroke="${targetColor}"`)
      .replace(
        /<svg\b([^>]*)>/i,
        `<svg$1 style="color:${targetColor};fill:${targetColor};">`
      );
  }

  return clean;
}

function renderImage(
  widget: BulletinWidget,
  theme: BulletinTheme,
  mode: WidgetRendererProps['mode']
) {
  const fit = widget.config.imageFit ?? 'contain';
  const { svgContent, imageDataUrl, svgOverrideColor, svgColor } = widget.config;

  if (svgContent) {
    const markup = prepareSvgMarkup(
      svgContent,
      fit,
      svgOverrideColor,
      svgColor ?? theme.primaryColor
    );
    return (
      <div className="flex h-full w-full flex-col">
        <WidgetHeader widget={widget} theme={theme} />
        <div
          className="min-h-0 flex-1 overflow-hidden [&_svg]:h-full [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: markup }}
        />
      </div>
    );
  }

  if (imageDataUrl) {
    return (
      <div className="flex h-full w-full flex-col">
        <WidgetHeader widget={widget} theme={theme} />
        <div className="min-h-0 flex-1 overflow-hidden">
          <img
            src={imageDataUrl}
            alt={widget.name}
            className="h-full w-full"
            style={{ objectFit: fit }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-3 text-center">
      <p className="text-xs font-medium text-slate-600">
        {mode === 'editor' ? 'Importe PNG, JPEG ou SVG' : 'Sem imagem'}
      </p>
      {mode === 'editor' && (
        <p className="mt-0.5 text-[10px] text-slate-400">
          Use a aba Dados no Inspetor à direita
        </p>
      )}
    </div>
  );
}

function WidgetRendererInner(props: WidgetRendererProps) {
  const { widget: rawWidget, data, theme = DEFAULT_THEME, mode, pageMarkerPrefix } = props;

  if (rawWidget.visible === false && mode !== 'editor') {
    return null;
  }

  const widget: BulletinWidget = pageMarkerPrefix
    ? {
        ...rawWidget,
        markerKey: resolveMarkerKey(rawWidget.markerKey, pageMarkerPrefix),
        config: {
          ...rawWidget.config,
          compareKeyA: resolveMarkerKey(rawWidget.config.compareKeyA, pageMarkerPrefix),
          compareKeyB: resolveMarkerKey(rawWidget.config.compareKeyB, pageMarkerPrefix),
        },
      }
    : rawWidget;

  const isVectorShape =
    widget.type === 'shape' &&
    (widget.config.shapeKind === 'line' ||
      widget.config.shapeKind === 'circle' ||
      widget.config.shapeKind === 'polygon' ||
      widget.config.shapeKind === 'arrow');
  const frameless = Boolean(widget.config.frameless);
  const showBorder = frameless ? false : (widget.config.showBorder ?? true);
  const bgColor =
    frameless || widget.config.transparentBackground
      ? 'transparent'
      : widget.config.backgroundColor ?? '#FFFFFF';
  const fallbackRadius = widget.config.borderRadius ?? 12;

  const opacityVal =
    widget.config.opacity !== undefined
      ? Math.min(100, Math.max(0, widget.config.opacity)) / 100
      : 1;

  const containerStyle: React.CSSProperties = isVectorShape
    ? {
        fontFamily: theme.fontFamily,
        opacity: opacityVal,
      }
    : {
        backgroundColor: bgColor,
        borderColor: widget.config.borderColor ?? '#E2E8F0',
        borderWidth: showBorder ? 1 : 0,
        borderStyle: 'solid',
        borderTopLeftRadius: widget.config.borderTopLeftRadius ?? fallbackRadius,
        borderTopRightRadius: widget.config.borderTopRightRadius ?? fallbackRadius,
        borderBottomRightRadius: widget.config.borderBottomRightRadius ?? fallbackRadius,
        borderBottomLeftRadius: widget.config.borderBottomLeftRadius ?? fallbackRadius,
        fontFamily: theme.fontFamily,
        opacity: opacityVal,
      };

  const isPlainTextMode =
    frameless || (!showBorder && Boolean(widget.config.transparentBackground));
  const paddingClass =
    frameless || (widget.type === 'image' && isPlainTextMode)
      ? 'p-0'
      : isPlainTextMode
      ? 'p-1'
      : 'p-3';

  return (
    <div
      className={`h-full w-full overflow-hidden ${paddingClass}`}
      style={containerStyle}
    >
      {widget.type === 'kpi' && renderKpi(widget, data, theme, mode)}
      {widget.type === 'txt' && renderTxt(widget, data, theme, mode, pageMarkerPrefix)}
      {widget.type === 'fmt' && renderFmt(widget, data, theme, mode)}
      {widget.type === 'range_txt' && renderRangeTxt(widget, data, theme, mode)}
      {widget.type === 'var' && renderVar(widget, data, theme, mode)}
      {widget.type === 'bar' && renderBar(widget, data, theme, mode, pageMarkerPrefix)}
      {widget.type === 'stack' && renderStack(widget, data, theme, mode, pageMarkerPrefix)}
      {widget.type === 'pie' && renderPie(widget, data, theme, mode, pageMarkerPrefix)}
      {widget.type === 'table' && renderTable(widget, data, theme, mode)}
      {widget.type === 'map' && renderMap(widget, data, theme, mode)}
      {widget.type === 'comment' && renderComment(widget, theme, props)}
      {widget.type === 'shape' && renderShape(widget, theme)}
      {widget.type === 'image' && renderImage(widget, theme, mode)}
    </div>
  );
}

export const WidgetRenderer = React.memo(WidgetRendererInner);
export default WidgetRenderer;
