export type PageSize = 'A4_LANDSCAPE' | 'A4_PORTRAIT' | 'SLIDE_16_9';

export const PAGE_DIMENSIONS: Record<PageSize, { width: number; height: number; label: string }> = {
  A4_LANDSCAPE: { width: 1123, height: 794, label: 'A4 Paisagem (297×210mm)' },
  A4_PORTRAIT: { width: 794, height: 1123, label: 'A4 Retrato (210×297mm)' },
  SLIDE_16_9: { width: 1280, height: 720, label: 'Slide 16:9 (1280×720px)' },
};

export type WidgetType =
  | 'kpi'
  | 'txt'
  | 'fmt'
  | 'var'
  | 'bar'
  | 'stack'
  | 'pie'
  | 'table'
  | 'map'
  | 'comment'
  | 'shape'
  | 'image'
  | 'range_txt';

export interface ColorRange {
  min: number;
  max: number;
  color: string;
  label?: string;
}

export type ComparisonOperator = '>' | '>=' | '<' | '<=' | '=' | '!=';

export interface ComparisonColorRule {
  operator: ComparisonOperator;
  value: number;
  color: string;
}

export interface SeriesItem {
  key: string;
  label: string;
  color: string;
  /** Marcador independente para esta seção/série (ex: "*.mes1-noprazo-por") */
  markerKey?: string;
}

export interface TableColumnDef {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
}

export type InlineValueFormat =
  | 'raw'
  | 'integer'
  | 'thousands'
  | 'decimal_1'
  | 'decimal_2'
  | 'percent'
  | 'percent_1'
  | 'currency'
  | 'ordinal';

export interface TextElementStyle {
  fontSize?: number;
  color?: string;
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
  italic?: boolean;
}

export interface GeoMapFeature {
  label: string;
  d: string;
}

export interface WidgetConfig {
  // Visual & Tipografia (estilo Power BI)
  title?: string;
  subtitle?: string;
  showHeader?: boolean;
  showBorder?: boolean;
  transparentBackground?: boolean;
  frameless?: boolean;
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  borderTopLeftRadius?: number;
  borderTopRightRadius?: number;
  borderBottomRightRadius?: number;
  borderBottomLeftRadius?: number;
  opacity?: number;
  textColor?: string;
  accentColor?: string;
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
  fontItalic?: boolean;
  textAlign?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  titleStyle?: TextElementStyle;
  subtitleStyle?: TextElementStyle;
  valueStyle?: TextElementStyle;
  labelStyle?: TextElementStyle;
  legendStyle?: TextElementStyle;

  // KPI / TXT
  staticText?: string;
  inlineFormats?: Record<string, InlineValueFormat>;
  valueFormat?: InlineValueFormat;
  unit?: string;
  prefix?: string;

  // FMT (Formatação Condicional)
  threshold?: number | null;
  aboveIsGood?: boolean;
  goodColor?: string;
  badColor?: string;
  neutralColor?: string;

  // VAR (Comparação / Tendência)
  compareKeyA?: string;
  compareKeyB?: string;
  varOperation?: 'difference' | 'percent_change';
  varStyle?: 'trend_focus' | 'arrow_only' | 'numbers_focus';
  showComparisonValues?: boolean;

  // BAR / STACK / PIE
  orientation?: 'vertical' | 'horizontal';
  tierMax?: number; // ex: 5 para estrelas 0-5
  showValues?: boolean;
  showLabels?: boolean;
  showLegend?: boolean;
  legendPosition?: 'right' | 'left' | 'top' | 'bottom';
  showTotal?: boolean;
  donut?: boolean;
  series?: SeriesItem[];

  // TABLE
  columns?: TableColumnDef[];
  maxRows?: number;

  // MAP (Coroplético)
  mapRegionPreset?: 'rio_bairros' | 'custom';
  regions?: string[];
  colorRanges?: ColorRange[];
  defaultRegionColor?: string;
  geoRawJson?: string;
  geoObjectKey?: string;
  geoPropertyKey?: string;
  geoAvailableObjects?: string[];
  geoAvailableProperties?: string[];
  geoFeatures?: GeoMapFeature[];
  geoViewBox?: string;
  mapFilterEnabled?: boolean;
  mapFilterProperty?: string;
  mapFilterValue?: string;

  // RANGE_TXT (Intervalos ou Comparação)
  rangeMode?: 'intervals' | 'comparison';
  comparisonRules?: ComparisonColorRule[];

  // COMMENT (Colaborativo)
  placeholder?: string;
  maxChars?: number;
  unlimitedChars?: boolean;
  teamLabel?: string;

  // SHAPE / LINK
  shapeKind?: 'rect' | 'line' | 'badge' | 'circle' | 'polygon' | 'arrow';
  strokeWidth?: number;
  polygonSides?: number;
  polygonRotation?: number;
  linkUrl?: string;

  // IMAGE / SVG
  imageDataUrl?: string;
  imageFormat?: 'png' | 'jpeg' | 'svg';
  svgContent?: string;
  imageFit?: 'contain' | 'cover' | 'fill';
  svgOverrideColor?: boolean;
  svgColor?: string;
}

export interface BulletinWidget {
  id: string;
  type: WidgetType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  groupId?: string;
  visible?: boolean;
  locked?: boolean;
  /** Chave principal na planilha (ex: "fca.nota_media"). Opcional para shape/comment */
  markerKey?: string;
  config: WidgetConfig;
}

export interface BulletinPage {
  id: string;
  title: string;
  order: number;
  backgroundColor: string;
  /** Prefixo/marcador global da página para substituir `*` nos módulos (ex: "bdt", "jcp", "tjc") */
  markerPrefix?: string;
  widgets: BulletinWidget[];
}

export interface BulletinTheme {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  goodColor: string;
  badColor: string;
  neutralColor: string;
  fontFamily: string;
}

export const DEFAULT_THEME: BulletinTheme = {
  primaryColor: '#0F172A',
  secondaryColor: '#334155',
  accentColor: '#2563EB',
  goodColor: '#16A34A',
  badColor: '#DC2626',
  neutralColor: '#64748B',
  fontFamily: 'Inter, system-ui, sans-serif',
};

/**
 * Mapa de dados importados da planilha:
 * - Escalares (kpi, txt, fmt, var): string | number
 * - Séries/Mapas (bar, stack, pie, map): Record<string, string | number>
 * - Tabelas (table): Array<Record<string, string | number>>
 */
export type BulletinDataMap = Record<
  string,
  string | number | Record<string, string | number> | Array<Record<string, string | number>>
>;

export interface ValidationIssue {
  sheet: string;
  markerKey: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ValidationReport {
  totalMarkers: number;
  filledCount: number;
  missingKeys: string[];
  issues: ValidationIssue[];
}
