'use client';

import type { TextElementStyle, WidgetConfig } from '@/types/bulletin';

interface ElementTypographySectionProps {
  cfg: WidgetConfig;
  applyWidgetConfig: (patch: Partial<WidgetConfig>) => void;
}

const ELEMENT_ROWS = [
  ['titleStyle', 'Título'],
  ['subtitleStyle', 'Subtítulo'],
  ['valueStyle', 'Números / Valores'],
  ['labelStyle', 'Séries / Rótulos'],
  ['legendStyle', 'Legenda'],
] as const;

export function ElementTypographySection({
  cfg,
  applyWidgetConfig,
}: ElementTypographySectionProps) {
  return (
    <details className="rounded-lg border border-slate-200 bg-slate-50 p-2">
      <summary className="cursor-pointer text-[11px] font-semibold text-slate-700 select-none">
        Formatação por Elemento (Título, Subtítulo, Números, Rótulos, Legenda)
      </summary>
      <div className="mt-2 space-y-2">
        {ELEMENT_ROWS.map(([key, label]) => {
          const styleObj: TextElementStyle = cfg[key] ?? {};
          const updateEl = (patch: Partial<TextElementStyle>) =>
            applyWidgetConfig({
              [key]: { ...styleObj, ...patch },
            });
          return (
            <div
              key={key}
              className="rounded border border-slate-200 bg-white p-1.5 space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-700">
                  {label}
                </span>
                {cfg[key] && (
                  <button
                    type="button"
                    onClick={() => applyWidgetConfig({ [key]: undefined })}
                    className="text-[10px] text-slate-400 hover:text-red-600"
                  >
                    Resetar
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={6}
                  max={72}
                  placeholder="Tam."
                  value={styleObj.fontSize ?? ''}
                  onChange={(e) =>
                    updateEl({
                      fontSize:
                        e.target.value === ''
                          ? undefined
                          : Number(e.target.value),
                    })
                  }
                  className="w-12 border border-slate-200 rounded px-1 py-0.5 text-[11px]"
                  title="Tamanho da fonte (px)"
                />
                <input
                  type="color"
                  value={styleObj.color ?? '#0F172A'}
                  onChange={(e) => updateEl({ color: e.target.value })}
                  className="w-6 h-5 rounded border border-slate-200 shrink-0"
                  title="Cor do texto"
                />
                <select
                  value={styleObj.fontWeight ?? ''}
                  onChange={(e) =>
                    updateEl({
                      fontWeight:
                        e.target.value === ''
                          ? undefined
                          : (e.target.value as TextElementStyle['fontWeight']),
                    })
                  }
                  className="flex-1 min-w-0 border border-slate-200 rounded px-1 py-0.5 text-[11px] bg-white"
                >
                  <option value="">Peso padrão</option>
                  <option value="normal">Normal</option>
                  <option value="medium">Médio</option>
                  <option value="semibold">Semi-neg.</option>
                  <option value="bold">Negrito</option>
                </select>
                <button
                  type="button"
                  onClick={() => updateEl({ italic: !styleObj.italic })}
                  className={`px-1.5 py-0.5 rounded border text-[11px] italic ${
                    styleObj.italic
                      ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                      : 'border-slate-200 text-slate-500'
                  }`}
                  title="Itálico"
                >
                  I
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </details>
  );
}
