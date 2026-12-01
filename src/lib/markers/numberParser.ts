import type { ColorRange, ComparisonColorRule } from '@/types/bulletin';

/**
 * Converte strings numéricas no padrão brasileiro ou com sufixos
 * ("1,1", "93%", "-40%", "135.216", "1.234,56", "30dd", "5d") para number.
 */
export function parseBrazilianNumber(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }

  let cleaned = String(raw).trim();
  if (!cleaned) return null;

  // Remove sufixos comuns (%, dd, d, pts, etc.) mantendo sinal negativo e dígitos
  cleaned = cleaned.replace(/%|dd$|d$/gi, '').trim();

  // Caso possua vírgula e ponto: "1.234,56" -> "1234.56"
  if (cleaned.includes(',') && cleaned.includes('.')) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    // Apenas vírgula decimal: "1,1" -> "1.1"
    cleaned = cleaned.replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    // Separador de milhar brasileiro sem decimal: "135.216" -> "135216"
    cleaned = cleaned.replace(/\./g, '');
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export type FmtState = 'good' | 'bad' | 'neutral';

export function evaluateFmtState(
  value: number | null,
  threshold?: number | null,
  aboveIsGood = true
): FmtState {
  if (value === null) return 'neutral';

  if (threshold === null || threshold === undefined) {
    if (value > 0) return aboveIsGood ? 'good' : 'bad';
    if (value < 0) return aboveIsGood ? 'bad' : 'good';
    return 'neutral';
  }

  if (value === threshold) return 'neutral';
  const isAbove = value > threshold;
  if (aboveIsGood) {
    return isAbove ? 'good' : 'bad';
  }
  return isAbove ? 'bad' : 'good';
}

export function evaluateVarTrend(
  valA: number | null,
  valB: number | null,
  operation: 'difference' | 'percent_change' = 'difference',
  aboveIsGood = true
): { diff: number | null; state: FmtState } {
  if (valA === null || valB === null) {
    return { diff: null, state: 'neutral' };
  }

  let diff: number;
  if (operation === 'percent_change') {
    if (valB === 0) return { diff: null, state: 'neutral' };
    diff = ((valA - valB) / Math.abs(valB)) * 100;
  } else {
    diff = valA - valB;
  }

  let state: FmtState = 'neutral';
  if (diff > 0) state = aboveIsGood ? 'good' : 'bad';
  else if (diff < 0) state = aboveIsGood ? 'bad' : 'good';
  return { diff, state };
}

export function resolveMapColor(
  value: number | null,
  ranges?: ColorRange[],
  fallback = '#E2E8F0'
): string {
  if (value === null || !ranges || ranges.length === 0) {
    return fallback;
  }
  for (const range of ranges) {
    if (value >= range.min && value <= range.max) {
      return range.color;
    }
  }
  return fallback;
}

export function resolveComparisonColor(
  value: number | null,
  rules?: ComparisonColorRule[],
  fallback = '#0F172A'
): string {
  if (value === null || !rules || rules.length === 0) {
    return fallback;
  }
  for (const rule of rules) {
    const match =
      (rule.operator === '>' && value > rule.value) ||
      (rule.operator === '>=' && value >= rule.value) ||
      (rule.operator === '<' && value < rule.value) ||
      (rule.operator === '<=' && value <= rule.value) ||
      (rule.operator === '=' && value === rule.value) ||
      (rule.operator === '!=' && value !== rule.value);
    if (match) return rule.color;
  }
  return fallback;
}
