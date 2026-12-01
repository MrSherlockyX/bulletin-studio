'use client';

import { useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Gauge,
  Image as ImageIcon,
  Layers,
  Lock,
  Map as MapIcon,
  MessageSquareText,
  Palette,
  PieChart,
  Plus,
  Settings,
  Shapes,
  Table2,
  Trash2,
  TrendingUp,
  Type,
  Unlock,
} from 'lucide-react';
import type { WidgetType } from '@/types/bulletin';
import { useEditorStore } from '@/store/editorStore';

const MODULE_ITEMS: Array<{
  type: WidgetType;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: 'kpi', label: 'Cartão KPI', hint: 'Número + rótulo', icon: Gauge },
  { type: 'txt', label: 'Texto / Título', hint: 'Estático ou marcador', icon: Type },
  { type: 'fmt', label: 'Indicador Meta', hint: 'Cor condicional', icon: FileText },
  { type: 'range_txt', label: 'Texto por Intervalo', hint: 'Cor por faixa de valor', icon: Palette },
  { type: 'var', label: 'Tendência (A/B)', hint: 'Variação entre períodos', icon: TrendingUp },
  { type: 'bar', label: 'Gráfico Barras', hint: 'Séries simples ou @tier', icon: BarChart3 },
  { type: 'stack', label: 'Barras Empilhadas', hint: 'Composição 100%', icon: Layers },
  { type: 'pie', label: 'Pizza / Donut', hint: 'Proporção em fatias', icon: PieChart },
  { type: 'table', label: 'Tabela / Ranking', hint: 'Ex: Top 5 serviços', icon: Table2 },
  { type: 'map', label: 'Mapa Coroplético', hint: 'Regiões por faixa', icon: MapIcon },
  { type: 'comment', label: 'Comentário Equipe', hint: 'Edição simultânea', icon: MessageSquareText },
  { type: 'shape', label: 'Forma / Divisória', hint: 'Bloco ou link', icon: Shapes },
  { type: 'image', label: 'Imagem / SVG', hint: 'PNG, JPEG ou SVG colorido', icon: ImageIcon },
];

export function ModulePalette() {
  const {
    pages,
    activePageId,
    selectedWidgetIds,
    addPage,
    updatePage,
    duplicatePage,
    deletePage,
    reorderPages,
    setActivePage,
    addWidget,
    selectWidget,
    updateWidget,
    reorderWidgetLayer,
  } = useEditorStore();

  const [configPageId, setConfigPageId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftPrefix, setDraftPrefix] = useState('');
  const [paletteTab, setPaletteTab] = useState<'modules' | 'layers'>('modules');
  const [dragPageIdx, setDragPageIdx] = useState<number | null>(null);

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];
  const sortedLayers = [...(activePage?.widgets ?? [])].sort(
    (a, b) => b.zIndex - a.zIndex
  );

  return (
    <aside className="w-64 shrink-0 border-r border-slate-200 bg-white flex flex-col overflow-hidden">
      {/* Páginas */}
      <div className="p-3 border-b border-slate-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Páginas ({pages.length})
          </span>
          <button
            type="button"
            onClick={addPage}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 px-1.5 py-0.5 rounded hover:bg-blue-50"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova
          </button>
        </div>

        <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
          {pages.map((page, idx) => {
            const active = page.id === activePageId;
            const isConfigOpen = configPageId === page.id;

            return (
              <div key={page.id} className="space-y-1">
                <div
                  draggable={pages.length > 1}
                  onDragStart={() => setDragPageIdx(idx)}
                  onDragOver={(e) => {
                    if (dragPageIdx !== null) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragPageIdx !== null && dragPageIdx !== idx) {
                      reorderPages(dragPageIdx, idx);
                    }
                    setDragPageIdx(null);
                  }}
                  onDragEnd={() => setDragPageIdx(null)}
                  onClick={() => setActivePage(page.id)}
                  className={`group flex items-center justify-between gap-1 px-2 py-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200'
                      : 'text-slate-700 hover:bg-slate-100 border border-transparent'
                  } ${dragPageIdx === idx ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="truncate">
                      {idx + 1}. {page.title}
                    </span>
                    {page.markerPrefix && (
                      <span className="shrink-0 rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        {page.markerPrefix}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    {pages.length > 1 && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            reorderPages(idx, idx - 1);
                          }}
                          title="Mover página para cima"
                          className="p-0.5 rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === pages.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            reorderPages(idx, idx + 1);
                          }}
                          title="Mover página para baixo"
                          className="p-0.5 rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isConfigOpen) {
                          setConfigPageId(null);
                        } else {
                          setDraftTitle(page.title);
                          setDraftPrefix(page.markerPrefix ?? '');
                          setConfigPageId(page.id);
                        }
                      }}
                      title="Configurar página"
                      className={`p-1 rounded transition-colors ${
                        isConfigOpen
                          ? 'bg-blue-100 text-blue-700'
                          : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'
                      }`}
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicatePage(page.id);
                        setConfigPageId(null);
                      }}
                      title="Duplicar página"
                      className="p-1 rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    {pages.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deletePage(page.id);
                          if (isConfigOpen) setConfigPageId(null);
                        }}
                        title="Excluir página"
                        className="p-1 rounded text-slate-400 hover:bg-red-100 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isConfigOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2 text-xs"
                  >
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                        Nome da Página
                      </label>
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                        Marcador Global (<code className="font-mono text-blue-700">*</code>)
                      </label>
                      <input
                        type="text"
                        value={draftPrefix}
                        onChange={(e) => setDraftPrefix(e.target.value)}
                        placeholder="ex: bdt, jcp, tjc"
                        className="w-full rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs outline-none focus:border-blue-500"
                      />
                      <p className="mt-1 text-[10px] text-slate-500 leading-tight">
                        Módulos com <code className="font-mono">*.campo</code> usam este marcador.
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          updatePage(page.id, {
                            title: draftTitle.trim() || page.title,
                            markerPrefix: draftPrefix.trim(),
                          });
                          setConfigPageId(null);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded bg-blue-600 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfigPageId(null)}
                        className="inline-flex items-center justify-center rounded border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Abas Módulos / Camadas */}
      <div className="px-3 pt-2.5 pb-1.5 border-b border-slate-200 bg-slate-50/70">
        <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-0.5 rounded-md">
          <button
            type="button"
            onClick={() => setPaletteTab('modules')}
            className={`text-xs font-medium py-1 rounded transition-colors ${
              paletteTab === 'modules'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Módulos
          </button>
          <button
            type="button"
            onClick={() => setPaletteTab('layers')}
            className={`text-xs font-medium py-1 rounded transition-colors ${
              paletteTab === 'layers'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Camadas ({sortedLayers.length})
          </button>
        </div>
      </div>

      {/* Conteúdo da Aba */}
      <div className="p-3 flex-1 overflow-y-auto">
        {paletteTab === 'modules' ? (
          <>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Módulos (Clique para adicionar)
            </span>
            <div className="grid grid-cols-1 gap-1.5">
              {MODULE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => addWidget(item.type)}
                    className="flex items-center gap-2.5 w-full text-left px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-blue-50/70 hover:border-blue-300 transition-colors group"
                  >
                    <div className="w-7 h-7 rounded-md bg-white border border-slate-200 group-hover:border-blue-200 flex items-center justify-center shrink-0 text-slate-600 group-hover:text-blue-600">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-800 truncate">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{item.hint}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="space-y-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Camadas (Topo → Fundo)
            </span>
            {sortedLayers.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                Nenhum módulo nesta página.
              </p>
            ) : (
              sortedLayers.map((widget) => {
                const isSelected = selectedWidgetIds.includes(widget.id);
                const isVisible = widget.visible !== false;
                const isLocked = Boolean(widget.locked);

                return (
                  <div
                    key={widget.id}
                    onClick={(e) =>
                      selectWidget(widget.id, {
                        additive: e.shiftKey,
                        ignoreGroup: true,
                      })
                    }
                    className={`group flex items-center justify-between gap-1 px-2 py-1.5 rounded-md text-xs cursor-pointer border transition-colors ${
                      isSelected
                        ? 'bg-blue-50 text-blue-800 border-blue-300 font-medium'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    } ${!isVisible ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <span className="truncate">{widget.name}</span>
                      {widget.groupId && (
                        <span className="shrink-0 rounded bg-purple-100 px-1 py-0.5 text-[9px] font-semibold text-purple-700">
                          Grupo
                        </span>
                      )}
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-0.5 shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => reorderWidgetLayer(widget.id, 'up')}
                        title="Subir camada"
                        className="p-0.5 rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderWidgetLayer(widget.id, 'down')}
                        title="Descer camada"
                        className="p-0.5 rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateWidget(widget.id, { visible: !isVisible })
                        }
                        title={isVisible ? 'Ocultar' : 'Mostrar'}
                        className={`p-0.5 rounded ${
                          isVisible
                            ? 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'
                            : 'text-slate-600 bg-slate-200'
                        }`}
                      >
                        {isVisible ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateWidget(widget.id, { locked: !isLocked })
                        }
                        title={isLocked ? 'Desbloquear' : 'Bloquear'}
                        className={`p-0.5 rounded ${
                          isLocked
                            ? 'text-amber-600 bg-amber-100 hover:bg-amber-200'
                            : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'
                        }`}
                      >
                        {isLocked ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
