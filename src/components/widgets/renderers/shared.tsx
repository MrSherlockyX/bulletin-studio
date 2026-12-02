import React from 'react';
import {
  type BulletinDataMap,
  type BulletinTheme,
  type BulletinWidget,
  type ColorRange,
  type SeriesItem,
  type TextElementStyle,
} from '@/types/bulletin';
import {
  parseBrazilianNumber,
  type FmtState,
} from '@/lib/markers/numberParser';
import { resolveMarkerKey } from '@/lib/markers/resolveMarker';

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

export type RecordData = Record<string, string | number>;
export type TableData = Array<RecordData>;

export const DEFAULT_DEMO_SERIES: SeriesItem[] = [
  { key: 'atendimento', label: 'Atendimento', color: '#2563EB' },
  { key: 'resolutividade', label: 'Resolutividade', color: '#0EA5E9' },
  { key: 'agilidade', label: 'Agilidade', color: '#10B981' },
];

export const DEFAULT_MAP_REGIONS = [
  'Centro',
  'Copacabana',
  'Tijuca',
  'Barra da Tijuca',
  'Botafogo',
  'Campo Grande',
  'Madureira',
  'Bangu',
];

export const DEFAULT_MAP_RANGES: ColorRange[] = [
  { min: 0, max: 39, color: '#DBEAFE', label: 'Baixo (0–39)' },
  { min: 40, max: 74, color: '#3B82F6', label: 'Médio (40–74)' },
  { min: 75, max: 100, color: '#1E3A8A', label: 'Alto (75–100)' },
];

export const DEMO_SERIES_VALUES = [84, 72, 91, 65, 78];
export const DEMO_MAP_VALUES = [88, 76, 64, 82, 91, 34, 58, 45];

export function fontWeightToCss(w?: TextElementStyle['fontWeight']): number | undefined {
  if (w === 'bold') return 700;
  if (w === 'semibold') return 600;
  if (w === 'medium') return 500;
  if (w === 'normal') return 400;
  return undefined;
}

export function resolveTextStyle(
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

export function isRecordData(val: unknown): val is RecordData {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function isTableData(val: unknown): val is TableData {
  return Array.isArray(val);
}

export function formatPtBr(num: number, decimals = 1): string {
  const isInt = Number.isInteger(num);
  return num.toLocaleString('pt-BR', {
    minimumFractionDigits: isInt ? 0 : decimals,
    maximumFractionDigits: isInt ? 0 : decimals,
  });
}

export function getStateColor(
  state: FmtState,
  widget: BulletinWidget,
  theme: BulletinTheme
): string {
  if (state === 'good') return widget.config.goodColor ?? theme.goodColor;
  if (state === 'bad') return widget.config.badColor ?? theme.badColor;
  return widget.config.neutralColor ?? theme.neutralColor;
}

export function WidgetHeader({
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

export function resolveSeriesData(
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
