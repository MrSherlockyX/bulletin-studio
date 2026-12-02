import React from 'react';
import type {
  BulletinDataMap,
  BulletinTheme,
  BulletinWidget,
} from '@/types/bulletin';
import {
  WidgetHeader,
  formatPtBr,
  resolveSeriesData,
  resolveTextStyle,
  type WidgetRendererProps,
} from './shared';

export function renderBar(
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

export function renderStack(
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

export function describeArc(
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

export function renderPie(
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
