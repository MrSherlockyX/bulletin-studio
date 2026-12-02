'use client';

import { Plus, Trash2 } from 'lucide-react';
import type {
  ColorRange,
  ComparisonColorRule,
  ComparisonOperator,
  WidgetConfig,
} from '@/types/bulletin';
import { FieldHint } from './FieldHint';

interface RangeTxtInspectorSectionProps {
  cfg: WidgetConfig;
  applyWidgetConfig: (patch: Partial<WidgetConfig>) => void;
  updateColorRange: (idx: number, patch: Partial<ColorRange>) => void;
}

export function RangeTxtInspectorSection({
  cfg,
  applyWidgetConfig,
  updateColorRange,
}: RangeTxtInspectorSectionProps) {
  return (
    <div className="space-y-2.5 pt-2 border-t border-slate-100">
      <div>
        <span className="flex items-center font-medium text-slate-700 mb-1">
          <span>Modo de Regra</span>
          <FieldHint text="Escolha entre Intervalos (mínimo a máximo) ou Comparação direta (maior que, menor que, igual a)." />
        </span>
        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-md">
          <button
            type="button"
            onClick={() => applyWidgetConfig({ rangeMode: 'intervals' })}
            className={`py-1 px-2 rounded text-[11px] font-medium transition-colors ${
              (cfg.rangeMode ?? 'intervals') === 'intervals'
                ? 'bg-white text-blue-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Intervalos
          </button>
          <button
            type="button"
            onClick={() => {
              const hasRules = (cfg.comparisonRules?.length ?? 0) > 0;
              applyWidgetConfig({
                rangeMode: 'comparison',
                ...(!hasRules
                  ? {
                      comparisonRules: [
                        { operator: '>', value: 0, color: '#16A34A' },
                        { operator: '<', value: 0, color: '#DC2626' },
                        { operator: '=', value: 0, color: '#64748B' },
                      ],
                    }
                  : {}),
              });
            }}
            className={`py-1 px-2 rounded text-[11px] font-medium transition-colors ${
              cfg.rangeMode === 'comparison'
                ? 'bg-white text-blue-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Maior / Menor / Igual
          </button>
        </div>
      </div>

      {(cfg.rangeMode ?? 'intervals') === 'intervals' ? (
        <>
          <div className="flex items-center justify-between">
            <span className="flex items-center font-medium text-slate-700">
              <span>Intervalos de Cor</span>
              <FieldHint text="Define a cor do texto conforme o valor numérico importado cair entre mínimo e máximo." />
            </span>
            <button
              type="button"
              onClick={() => {
                const next = [
                  ...(cfg.colorRanges ?? []),
                  { min: 0, max: 100, color: '#2563EB' },
                ];
                applyWidgetConfig({ colorRanges: next });
              }}
              className="inline-flex items-center gap-1 text-blue-600 hover:underline"
            >
              <Plus className="w-3 h-3" />
              Add
            </button>
          </div>

          {(cfg.colorRanges ?? []).map((r, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <input
                type="color"
                value={r.color}
                onChange={(e) => updateColorRange(idx, { color: e.target.value })}
                className="w-6 h-6 rounded border border-slate-200 shrink-0"
              />
              <input
                type="number"
                value={r.min}
                onChange={(e) =>
                  updateColorRange(idx, { min: Number(e.target.value) })
                }
                className="w-14 border border-slate-200 rounded px-1.5 py-0.5 bg-white"
              />
              <span className="text-slate-400">a</span>
              <input
                type="number"
                value={r.max}
                onChange={(e) =>
                  updateColorRange(idx, { max: Number(e.target.value) })
                }
                className="w-14 border border-slate-200 rounded px-1.5 py-0.5 bg-white"
              />
              <button
                type="button"
                onClick={() => {
                  const next = (cfg.colorRanges ?? []).filter(
                    (_, i) => i !== idx
                  );
                  applyWidgetConfig({ colorRanges: next });
                }}
                className="text-slate-400 hover:text-red-600 ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <span className="flex items-center font-medium text-slate-700">
              <span>Regras de Comparação</span>
              <FieldHint text="Avaliadas de cima para baixo; a primeira regra que bater define a cor do texto." />
            </span>
            <button
              type="button"
              onClick={() => {
                const next: ComparisonColorRule[] = [
                  ...(cfg.comparisonRules ?? []),
                  { operator: '>', value: 0, color: '#2563EB' },
                ];
                applyWidgetConfig({ comparisonRules: next });
              }}
              className="inline-flex items-center gap-1 text-blue-600 hover:underline"
            >
              <Plus className="w-3 h-3" />
              Add
            </button>
          </div>

          {(cfg.comparisonRules ?? []).map((rule, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <input
                type="color"
                value={rule.color}
                onChange={(e) => {
                  const next = [...(cfg.comparisonRules ?? [])];
                  next[idx] = { ...next[idx], color: e.target.value };
                  applyWidgetConfig({ comparisonRules: next });
                }}
                className="w-6 h-6 rounded border border-slate-200 shrink-0"
              />
              <select
                value={rule.operator}
                onChange={(e) => {
                  const next = [...(cfg.comparisonRules ?? [])];
                  next[idx] = {
                    ...next[idx],
                    operator: e.target.value as ComparisonOperator,
                  };
                  applyWidgetConfig({ comparisonRules: next });
                }}
                className="border border-slate-200 rounded px-1.5 py-0.5 bg-white text-[11px]"
              >
                <option value=">">&gt; Maior que</option>
                <option value=">=">&ge; Maior ou igual</option>
                <option value="<">&lt; Menor que</option>
                <option value="<=">&le; Menor ou igual</option>
                <option value="=">= Igual a</option>
                <option value="!=">&ne; Diferente de</option>
              </select>
              <input
                type="number"
                value={rule.value}
                onChange={(e) => {
                  const next = [...(cfg.comparisonRules ?? [])];
                  next[idx] = {
                    ...next[idx],
                    value: Number(e.target.value),
                  };
                  applyWidgetConfig({ comparisonRules: next });
                }}
                className="w-16 border border-slate-200 rounded px-1.5 py-0.5 bg-white"
              />
              <button
                type="button"
                onClick={() => {
                  const next = (cfg.comparisonRules ?? []).filter(
                    (_, i) => i !== idx
                  );
                  applyWidgetConfig({ comparisonRules: next });
                }}
                className="text-slate-400 hover:text-red-600 ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
