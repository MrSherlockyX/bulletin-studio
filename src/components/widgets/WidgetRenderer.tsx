'use client';

import React from 'react';
import {
  DEFAULT_THEME,
  type BulletinWidget,
} from '@/types/bulletin';
import { resolveMarkerKey } from '@/lib/markers/resolveMarker';
import {
  renderFmt,
  renderKpi,
  renderRangeTxt,
  renderTxt,
  renderVar,
} from './renderers/MetricWidgets';
import { renderBar, renderPie, renderStack } from './renderers/ChartWidgets';
import { renderMap, renderTable } from './renderers/DataWidgets';
import { renderComment, renderImage, renderShape } from './renderers/MediaWidgets';
import type { WidgetRendererProps } from './renderers/shared';

export type { WidgetRendererProps };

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
