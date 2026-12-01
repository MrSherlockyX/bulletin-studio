import type { BulletinDataMap, InlineValueFormat } from '@/types/bulletin';
import { parseBrazilianNumber } from '@/lib/markers/numberParser';

/**
 * Resolve uma chave de marcador substituindo o curinga `*` pelo
 * `markerPrefix` configurado na página (ex: `*.total_chamados` + `bdt` -> `bdt.total_chamados`).
 */
export function resolveMarkerKey(
  rawKey?: string,
  pageMarkerPrefix?: string
): string | undefined {
  if (!rawKey) return undefined;
  const trimmed = rawKey.trim();
  if (!trimmed) return undefined;

  const prefix = pageMarkerPrefix?.trim();
  if (prefix && trimmed.includes('*')) {
    return trimmed.replace(/\*/g, prefix);
  }
  return trimmed;
}

const INLINE_MARKER_RE = /\{([^{}]+)\}/g;

/**
 * Extrai todas as chaves `{marcador}` de dentro de um texto,
 * já resolvendo o curinga `*` pelo prefixo da página.
 */
export function extractInlineMarkers(
  templateText?: string,
  pageMarkerPrefix?: string
): string[] {
  if (!templateText) return [];
  const keys: string[] = [];
  const seen = new Set<string>();
  for (const match of templateText.matchAll(INLINE_MARKER_RE)) {
    const resolved = resolveMarkerKey(match[1], pageMarkerPrefix);
    if (resolved && !seen.has(resolved)) {
      seen.add(resolved);
      keys.push(resolved);
    }
  }
  return keys;
}

/**
 * Extrai pares { rawKey, resolvedKey } para exibição e configuração no Inspetor.
 */
export function extractInlineMarkerEntries(
  templateText?: string,
  pageMarkerPrefix?: string
): Array<{ rawKey: string; resolvedKey: string }> {
  if (!templateText) return [];
  const entries: Array<{ rawKey: string; resolvedKey: string }> = [];
  const seen = new Set<string>();
  for (const match of templateText.matchAll(INLINE_MARKER_RE)) {
    const rawKey = match[1].trim();
    const resolvedKey = resolveMarkerKey(rawKey, pageMarkerPrefix);
    if (rawKey && resolvedKey && !seen.has(rawKey)) {
      seen.add(rawKey);
      entries.push({ rawKey, resolvedKey });
    }
  }
  return entries;
}

export function formatInlineValue(
  rawValue: string | number,
  format: InlineValueFormat = 'raw'
): string {
  if (format === 'raw') return String(rawValue);
  const num = parseBrazilianNumber(rawValue);
  if (num === null) return String(rawValue);

  switch (format) {
    case 'integer':
      return String(Math.round(num));
    case 'thousands':
      return Math.round(num).toLocaleString('pt-BR');
    case 'decimal_1':
      return num.toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
    case 'decimal_2':
      return num.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    case 'percent':
      return `${Math.round(num).toLocaleString('pt-BR')}%`;
    case 'percent_1':
      return `${num.toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })}%`;
    case 'currency':
      return num.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      });
    case 'ordinal':
      return `${Math.round(num)}º`;
    default:
      return String(rawValue);
  }
}

/**
 * Substitui `{marcador}` dentro de um texto pelos valores importados da planilha.
 * No modo editor (sem dados), exibe `...`.
 */
export function interpolateTextMarkers(
  templateText: string,
  data?: BulletinDataMap,
  pageMarkerPrefix?: string,
  mode: 'editor' | 'review' | 'print' = 'review',
  inlineFormats?: Record<string, InlineValueFormat>
): string {
  return templateText.replace(INLINE_MARKER_RE, (_full, rawKey: string) => {
    const trimmedRaw = rawKey.trim();
    const resolved = resolveMarkerKey(trimmedRaw, pageMarkerPrefix);
    if (!resolved) return '';
    const val = data ? data[resolved] : undefined;
    if (typeof val === 'string' || typeof val === 'number') {
      const str = String(val);
      if (str !== '') {
        const fmt =
          inlineFormats?.[trimmedRaw] ?? inlineFormats?.[resolved] ?? 'raw';
        return formatInlineValue(val, fmt);
      }
    }
    return mode === 'editor' ? '...' : '—';
  });
}
