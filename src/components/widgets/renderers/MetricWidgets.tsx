import React from 'react';
import type {
  BulletinDataMap,
  BulletinTheme,
  BulletinWidget,
} from '@/types/bulletin';
import {
  evaluateFmtState,
  evaluateVarTrend,
  parseBrazilianNumber,
  resolveComparisonColor,
  resolveMapColor,
} from '@/lib/markers/numberParser';
import {
  formatInlineValue,
  interpolateTextMarkers,
} from '@/lib/markers/resolveMarker';
import {
  WidgetHeader,
  fontWeightToCss,
  formatPtBr,
  getStateColor,
  isRecordData,
  isTableData,
  resolveTextStyle,
  type WidgetRendererProps,
} from './shared';

export function renderKpi(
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

export function renderTxt(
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

export function renderRangeTxt(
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

export function renderFmt(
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

export function renderVar(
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
