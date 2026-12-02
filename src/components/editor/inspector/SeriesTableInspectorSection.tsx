'use client';

import { Plus, Trash2 } from 'lucide-react';
import type {
  SeriesItem,
  TableColumnDef,
  WidgetConfig,
  WidgetType,
} from '@/types/bulletin';
import { resolveMarkerKey } from '@/lib/markers/resolveMarker';
import { FieldHint } from './FieldHint';

interface SeriesInspectorSectionProps {
  widgetType: WidgetType;
  cfg: WidgetConfig;
  pageMarkerPrefix?: string;
  applyWidgetConfig: (patch: Partial<WidgetConfig>) => void;
  updateSeries: (idx: number, patch: Partial<SeriesItem>) => void;
}

export function SeriesInspectorSection({
  widgetType,
  cfg,
  pageMarkerPrefix,
  applyWidgetConfig,
  updateSeries,
}: SeriesInspectorSectionProps) {
  return (
    <div className="space-y-2 pt-2 border-t border-slate-100">
      <div className="flex items-center justify-between">
        <span className="flex items-center font-medium text-slate-700">
          <span>Séries</span>
          <FieldHint text="Cada série representa uma barra, fatia ou seção empilhada. Você pode usar a chave da série na aba Graficos ou definir um Marcador da seção independente (vai para a aba Geral)." />
        </span>
        <button
          type="button"
          onClick={() => {
            const next = [
              ...(cfg.series ?? []),
              {
                key: `serie_${(cfg.series?.length ?? 0) + 1}`,
                label: `Série ${(cfg.series?.length ?? 0) + 1}`,
                color: '#3B82F6',
              },
            ];
            applyWidgetConfig({ series: next });
          }}
          className="inline-flex items-center gap-1 text-blue-600 hover:underline"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      </div>
      {(cfg.series ?? []).map((s, idx) => (
        <div
          key={idx}
          className="p-2 rounded border border-slate-200 bg-slate-50 space-y-1.5"
        >
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={s.color}
              onChange={(e) => updateSeries(idx, { color: e.target.value })}
              className="w-6 h-6 rounded border border-slate-200 shrink-0"
            />
            <input
              type="text"
              value={s.label}
              onChange={(e) => updateSeries(idx, { label: e.target.value })}
              placeholder="Rótulo"
              className="flex-1 border border-slate-200 rounded px-1.5 py-0.5 bg-white"
            />
            <button
              type="button"
              onClick={() => {
                const next = (cfg.series ?? []).filter((_, i) => i !== idx);
                applyWidgetConfig({ series: next });
              }}
              className="text-slate-400 hover:text-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          {widgetType !== 'stack' && (
            <input
              type="text"
              value={s.key}
              onChange={(e) => updateSeries(idx, { key: e.target.value })}
              placeholder="chave_serie"
              className="w-full font-mono text-[11px] border border-slate-200 rounded px-1.5 py-0.5 bg-white"
            />
          )}
          <input
            type="text"
            value={s.markerKey ?? ''}
            onChange={(e) => updateSeries(idx, { markerKey: e.target.value })}
            placeholder="Marcador da seção (ex: *.noprazo)"
            className="w-full font-mono text-[11px] border border-slate-200 rounded px-1.5 py-0.5 bg-white"
          />
          {s.markerKey?.includes('*') && (
            <p className="text-[10px] font-mono text-blue-700">
              → {resolveMarkerKey(s.markerKey, pageMarkerPrefix)}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

interface TableInspectorSectionProps {
  cfg: WidgetConfig;
  applyWidgetConfig: (patch: Partial<WidgetConfig>) => void;
  updateColumn: (idx: number, patch: Partial<TableColumnDef>) => void;
}

export function TableInspectorSection({
  cfg,
  applyWidgetConfig,
  updateColumn,
}: TableInspectorSectionProps) {
  return (
    <div className="space-y-2 pt-2 border-t border-slate-100">
      <div className="flex items-center justify-between">
        <span className="flex items-center font-medium text-slate-700">
          <span>Colunas</span>
          <FieldHint text="Define o título visível e a chave de cada coluna da tabela na aba Tabelas da planilha." />
        </span>
        <button
          type="button"
          onClick={() => {
            const next = [
              ...(cfg.columns ?? []),
              {
                key: `col_${(cfg.columns?.length ?? 0) + 1}`,
                label: `Coluna ${(cfg.columns?.length ?? 0) + 1}`,
                align: 'left' as const,
              },
            ];
            applyWidgetConfig({ columns: next });
          }}
          className="inline-flex items-center gap-1 text-blue-600 hover:underline"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      </div>
      {(cfg.columns ?? []).map((c, idx) => (
        <div key={idx} className="flex items-center gap-1.5">
          <input
            type="text"
            value={c.label}
            onChange={(e) => updateColumn(idx, { label: e.target.value })}
            className="flex-1 border border-slate-200 rounded px-1.5 py-1"
          />
          <input
            type="text"
            value={c.key}
            onChange={(e) => updateColumn(idx, { key: e.target.value })}
            className="w-20 font-mono text-[11px] border border-slate-200 rounded px-1.5 py-1"
          />
        </div>
      ))}
      <div>
        <label className="flex items-center font-medium text-slate-700 mb-1">
          <span>Máx. de Linhas na Planilha</span>
          <FieldHint text="Quantidade de linhas pré-geradas para esta tabela quando você baixar o modelo .xlsx/.csv." />
        </label>
        <input
          type="number"
          min={1}
          max={50}
          value={cfg.maxRows ?? 5}
          onChange={(e) =>
            applyWidgetConfig({ maxRows: Number(e.target.value) })
          }
          className="w-full border border-slate-200 rounded-md px-2 py-1"
        />
      </div>
    </div>
  );
}
