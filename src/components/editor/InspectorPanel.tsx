'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceBetween,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceBetween,
  Group,
  HelpCircle,
  MapPin,
  Plus,
  Trash2,
  Ungroup,
  Upload,
} from 'lucide-react';
import type {
  ColorRange,
  ComparisonColorRule,
  ComparisonOperator,
  InlineValueFormat,
  SeriesItem,
  TableColumnDef,
  TextElementStyle,
  WidgetConfig,
} from '@/types/bulletin';
import { useEditorStore } from '@/store/editorStore';
import {
  buildGeoMapFeatures,
  getGeoPropertyValues,
  inspectGeoFile,
} from '@/lib/maps/geoParser';
import {
  extractInlineMarkerEntries,
  resolveMarkerKey,
} from '@/lib/markers/resolveMarker';

function FieldHint({ text }: { text: string }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const show = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setPos({
      top: Math.max(8, Math.min(window.innerHeight - 120, rect.top - 4)),
      right: window.innerWidth - rect.left + 8,
    });
  };

  return (
    <span className="ml-1 inline-flex items-center align-middle">
      <button
        ref={btnRef}
        type="button"
        tabIndex={-1}
        aria-label={text}
        onMouseEnter={show}
        onMouseLeave={() => setPos(null)}
        onFocus={show}
        onBlur={() => setPos(null)}
        className="text-slate-400 hover:text-blue-600 focus:outline-none"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {pos && (
        <span
          style={{
            position: 'fixed',
            top: pos.top,
            right: pos.right,
          }}
          className="pointer-events-none z-50 w-60 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-normal leading-snug text-white shadow-xl"
        >
          {text}
        </span>
      )}
    </span>
  );
}

export function InspectorPanel() {
  const {
    pages,
    activePageId,
    selectedWidgetId,
    selectedWidgetIds,
    theme,
    setTheme,
    updateWidget,
    updateWidgetConfig,
    updateWidgetsConfig,
    groupSelectedWidgets,
    ungroupSelectedWidgets,
    alignSelectedWidgets,
    distributeSelectedWidgets,
  } = useEditorStore();

  const [tab, setTab] = useState<'data' | 'visual'>('data');
  const [geoError, setGeoError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const geoInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];
  const widget = activePage?.widgets.find((w) => w.id === selectedWidgetId) ?? null;

  const geoRawJson = widget?.config.geoRawJson;
  const geoObjectKey = widget?.config.geoObjectKey;
  const mapFilterProperty = widget?.config.mapFilterProperty;

  const parsedGeoRaw = useMemo(() => {
    if (!geoRawJson) return null;
    try {
      return JSON.parse(geoRawJson);
    } catch {
      return null;
    }
  }, [geoRawJson]);

  const mapFilterValues = useMemo(() => {
    if (!parsedGeoRaw || !mapFilterProperty) return [];
    try {
      return getGeoPropertyValues(parsedGeoRaw, geoObjectKey, mapFilterProperty);
    } catch {
      return [];
    }
  }, [parsedGeoRaw, geoObjectKey, mapFilterProperty]);

  const selectedUnitsCount = (() => {
    const keys = new Set<string>();
    for (const w of activePage?.widgets ?? []) {
      if (selectedWidgetIds.includes(w.id)) {
        keys.add(w.groupId ? `grp:${w.groupId}` : `w:${w.id}`);
      }
    }
    return keys.size;
  })();

  const anchorWidget =
    selectedUnitsCount >= 2
      ? activePage?.widgets.find((w) => w.id === selectedWidgetIds[0])
      : null;

  const multiSelectSection = (
      <div className="p-3 border-b border-slate-200 bg-slate-50/80 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
            Alinhar & Distribuir
          </span>
          <span className="text-[10px] font-medium text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded truncate max-w-[130px]">
            {selectedUnitsCount >= 2
              ? `Guia: ${anchorWidget?.groupId ? '1º Grupo' : anchorWidget?.name ?? '1º sel.'}`
              : 'Guia: Página'}
          </span>
        </div>

        <div className="grid grid-cols-6 gap-1">
          <button
            type="button"
            onClick={() => alignSelectedWidgets('left')}
            title="Alinhar à Esquerda"
            className="flex items-center justify-center p-1.5 rounded border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700"
          >
            <AlignStartVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => alignSelectedWidgets('centerX')}
            title="Alinhar ao Centro Horizontal"
            className="flex items-center justify-center p-1.5 rounded border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700"
          >
            <AlignCenterVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => alignSelectedWidgets('right')}
            title="Alinhar à Direita"
            className="flex items-center justify-center p-1.5 rounded border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700"
          >
            <AlignEndVertical className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => alignSelectedWidgets('top')}
            title="Alinhar ao Topo"
            className="flex items-center justify-center p-1.5 rounded border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700"
          >
            <AlignStartHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => alignSelectedWidgets('centerY')}
            title="Alinhar ao Centro Vertical"
            className="flex items-center justify-center p-1.5 rounded border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700"
          >
            <AlignCenterHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => alignSelectedWidgets('bottom')}
            title="Alinhar à Base"
            className="flex items-center justify-center p-1.5 rounded border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700"
          >
            <AlignEndHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={selectedUnitsCount < 2}
            onClick={() => distributeSelectedWidgets('horizontal')}
            title="Distribuir Horizontalmente (requer 2+ módulos ou grupos)"
            className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700 disabled:opacity-40 disabled:pointer-events-none"
          >
            <AlignHorizontalSpaceBetween className="w-3.5 h-3.5" />
            <span>Distribuir H</span>
          </button>
          <button
            type="button"
            disabled={selectedUnitsCount < 2}
            onClick={() => distributeSelectedWidgets('vertical')}
            title="Distribuir Verticalmente (requer 2+ módulos ou grupos)"
            className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700 disabled:opacity-40 disabled:pointer-events-none"
          >
            <AlignVerticalSpaceBetween className="w-3.5 h-3.5" />
            <span>Distribuir V</span>
          </button>
        </div>

        {selectedWidgetIds.length >= 2 && (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={groupSelectedWidgets}
              className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-slate-700 font-medium"
            >
              <Group className="w-3.5 h-3.5" />
              <span>Agrupar</span>
            </button>
            <button
              type="button"
              onClick={ungroupSelectedWidgets}
              className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium"
            >
              <Ungroup className="w-3.5 h-3.5" />
              <span>Desagrupar</span>
            </button>
          </div>
        )}
      </div>
    );

  if (!widget) {
    return (
      <aside className="w-76 shrink-0 border-l border-slate-200 bg-white flex flex-col overflow-hidden">
        {multiSelectSection}
        <div className="p-4 overflow-y-auto flex-1">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            Tema Global do Boletim
          </h3>
          <div className="space-y-3 text-xs">
            {(
              [
                ['primaryColor', 'Cor Primária'],
                ['accentColor', 'Cor de Destaque'],
                ['goodColor', 'Cor Positiva (Good)'],
                ['badColor', 'Cor Negativa (Bad)'],
                ['neutralColor', 'Cor Neutra'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-2">
                <span className="text-slate-700 font-medium">{label}</span>
                <input
                  type="color"
                  value={theme[key]}
                  onChange={(e) => setTheme({ [key]: e.target.value })}
                  className="w-8 h-7 rounded border border-slate-200 cursor-pointer"
                />
              </label>
            ))}
          </div>
          <p className="mt-6 text-[11px] text-slate-400 leading-relaxed">
            Selecione qualquer módulo na página para editar sua chave de marcador, séries e estilo visual.
          </p>
        </div>
      </aside>
    );
  }

  const cfg = widget.config;

  const COMMON_VISUAL_KEYS = new Set<keyof WidgetConfig>([
    'showHeader',
    'showBorder',
    'showLegend',
    'legendPosition',
    'showValues',
    'showLabels',
    'showTotal',
    'frameless',
    'transparentBackground',
    'backgroundColor',
    'borderColor',
    'borderRadius',
    'borderTopLeftRadius',
    'borderTopRightRadius',
    'borderBottomRightRadius',
    'borderBottomLeftRadius',
    'textColor',
    'accentColor',
    'fontSize',
    'lineHeight',
    'fontWeight',
    'fontItalic',
    'textAlign',
    'verticalAlign',
    'titleStyle',
    'subtitleStyle',
    'valueStyle',
    'labelStyle',
    'legendStyle',
  ]);

  const applyWidgetConfig = (configPatch: Partial<WidgetConfig>) => {
    if (selectedWidgetIds.length > 1) {
      const selectedWidgets = (activePage?.widgets ?? []).filter((w) =>
        selectedWidgetIds.includes(w.id)
      );
      const patchKeys = Object.keys(configPatch) as Array<keyof WidgetConfig>;
      const isCommon =
        patchKeys.length > 0 && patchKeys.every((k) => COMMON_VISUAL_KEYS.has(k));
      const targetIds = selectedWidgets
        .filter((w) => (isCommon ? true : w.type === widget.type))
        .map((w) => w.id);
      updateWidgetsConfig(targetIds, configPatch);
    } else {
      updateWidgetConfig(widget.id, configPatch);
    }
  };

  const updateSeries = (idx: number, patch: Partial<SeriesItem>) => {
    const next = [...(cfg.series ?? [])];
    next[idx] = { ...next[idx], ...patch };
    applyWidgetConfig( { series: next });
  };

  const updateColumn = (idx: number, patch: Partial<TableColumnDef>) => {
    const next = [...(cfg.columns ?? [])];
    next[idx] = { ...next[idx], ...patch };
    applyWidgetConfig( { columns: next });
  };

  const updateColorRange = (idx: number, patch: Partial<ColorRange>) => {
    const next = [...(cfg.colorRanges ?? [])];
    next[idx] = { ...next[idx], ...patch };
    applyWidgetConfig( { colorRanges: next });
  };

  return (
    <aside className="w-76 shrink-0 border-l border-slate-200 bg-white flex flex-col overflow-hidden">
      {multiSelectSection}
      <div className="px-4 pt-3 pb-2 border-b border-slate-200">
        <div className="text-xs font-semibold text-slate-900 truncate">
          {widget.name}
        </div>
        <div className="text-[11px] text-slate-500 uppercase">
          {widget.type}
          {selectedWidgetIds.length > 1 && (
            <span className="ml-1.5 text-blue-600 normal-case font-medium">
              • Aplicando em {selectedWidgetIds.length} selecionados
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-md mt-2.5">
          <button
            type="button"
            onClick={() => setTab('data')}
            className={`text-xs font-medium py-1 rounded ${
              tab === 'data' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Dados
          </button>
          <button
            type="button"
            onClick={() => setTab('visual')}
            className={`text-xs font-medium py-1 rounded ${
              tab === 'visual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Visual
          </button>
        </div>
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-3.5 text-xs">
        {tab === 'data' ? (
          <>
            <div>
              <label className="flex items-center font-medium text-slate-700 mb-1">
                <span>Nome do Módulo</span>
                <FieldHint text="Identificação interna do módulo na lista de Camadas e nos badges de seleção. Não aparece no boletim final." />
              </label>
              <input
                type="text"
                value={widget.name}
                onChange={(e) => updateWidget(widget.id, { name: e.target.value })}
                className="w-full border border-slate-200 rounded-md px-2.5 py-1.5 outline-none focus:border-blue-500"
              />
            </div>

            {widget.type !== 'shape' &&
              widget.type !== 'comment' &&
              widget.type !== 'var' &&
              widget.type !== 'image' &&
              widget.type !== 'stack' && (
              <div>
                <label className="flex items-center font-medium text-slate-700 mb-1">
                  <span>Chave do Marcador (Planilha)</span>
                  <FieldHint text="Código único usado para gerar a planilha (.xlsx/.csv) e puxar o valor correspondente no upload. Use * para herdar o marcador global da página (ex: *.total_chamados)." />
                </label>
                <input
                  type="text"
                  value={widget.markerKey ?? ''}
                  onChange={(e) =>
                    updateWidget(widget.id, { markerKey: e.target.value })
                  }
                  placeholder="ex: *.total_chamados ou fca.nota"
                  className="w-full font-mono border border-slate-200 rounded-md px-2.5 py-1.5 outline-none focus:border-blue-500"
                />
                {widget.markerKey?.includes('*') && (
                  <p className="mt-1 text-[11px] text-blue-700 font-mono">
                    → {resolveMarkerKey(widget.markerKey, activePage?.markerPrefix)}
                    {!activePage?.markerPrefix && ' (defina o marcador na página)'}
                  </p>
                )}
              </div>
            )}

            {widget.type === 'image' && (
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <span className="flex items-center font-medium text-slate-700">
                  <span>Arquivo (PNG, JPEG ou SVG)</span>
                  <FieldHint text="Imagem estática ou vetor SVG exibido no boletim (ex: logotipos, ícones, selos). SVGs permitem trocar a cor diretamente abaixo." />
                </span>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setImageError(null);
                    try {
                      const lower = file.name.toLowerCase();
                      if (lower.endsWith('.svg') || file.type === 'image/svg+xml') {
                        const text = await file.text();
                        if (!text.toLowerCase().includes('<svg')) {
                          throw new Error('Arquivo SVG inválido.');
                        }
                        applyWidgetConfig( {
                          svgContent: text,
                          imageDataUrl: undefined,
                          imageFormat: 'svg',
                        });
                      } else {
                        const dataUrl = await new Promise<string>((resolve, reject) => {
                          const reader = new FileReader();
                          reader.onload = () => resolve(String(reader.result || ''));
                          reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
                          reader.readAsDataURL(file);
                        });
                        applyWidgetConfig( {
                          imageDataUrl: dataUrl,
                          svgContent: undefined,
                          imageFormat: lower.endsWith('.png') ? 'png' : 'jpeg',
                        });
                      }
                    } catch (err) {
                      setImageError(
                        err instanceof Error ? err.message : 'Erro ao importar imagem'
                      );
                    }
                    e.target.value = '';
                  }}
                />

                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-blue-300 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100/70 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Importar PNG / JPEG / SVG
                </button>

                {imageError && (
                  <p className="text-[11px] text-red-600 font-medium">{imageError}</p>
                )}

                {(cfg.svgContent || cfg.imageDataUrl) && (
                  <div className="flex items-center justify-between rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px]">
                    <span className="font-medium text-emerald-700 uppercase">
                      {cfg.imageFormat ?? 'imagem'} carregado
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        applyWidgetConfig( {
                          svgContent: undefined,
                          imageDataUrl: undefined,
                          imageFormat: undefined,
                        })
                      }
                      className="text-slate-400 hover:text-red-600"
                    >
                      Remover
                    </button>
                  </div>
                )}

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Ajuste na Caixa
                  </label>
                  <select
                    value={cfg.imageFit ?? 'contain'}
                    onChange={(e) =>
                      applyWidgetConfig( {
                        imageFit: e.target.value as 'contain' | 'cover' | 'fill',
                      })
                    }
                    className="w-full border border-slate-200 rounded-md px-2 py-1.5 bg-white"
                  >
                    <option value="contain">Conter (sem cortar)</option>
                    <option value="cover">Preencher (cover)</option>
                    <option value="fill">Esticar (fill)</option>
                  </select>
                </div>

                {cfg.svgContent && (
                  <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                    <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={cfg.svgOverrideColor ?? false}
                        onChange={(e) =>
                          applyWidgetConfig( {
                            svgOverrideColor: e.target.checked,
                          })
                        }
                      />
                      Alterar cor do SVG
                    </label>

                    {cfg.svgOverrideColor && (
                      <label className="flex items-center justify-between text-xs">
                        <span className="text-slate-600">Cor do SVG</span>
                        <input
                          type="color"
                          value={cfg.svgColor ?? '#0F172A'}
                          onChange={(e) =>
                            applyWidgetConfig( {
                              svgColor: e.target.value,
                            })
                          }
                          className="w-8 h-6 rounded border border-slate-200"
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}

            {widget.type === 'txt' && (
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div>
                  <span className="flex items-center font-medium text-slate-700 mb-1">
                    <span>Formato do Módulo</span>
                    <FieldHint text="Alterna rapidamente entre texto puro transparente (sem borda/título) ou um card completo com cabeçalho." />
                  </span>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-md">
                    <button
                      type="button"
                      onClick={() =>
                        applyWidgetConfig( {
                          showHeader: false,
                          showBorder: false,
                          transparentBackground: true,
                        })
                      }
                      className={`py-1 px-2 rounded text-[11px] font-medium transition-colors ${
                        cfg.showHeader === false &&
                        cfg.showBorder === false &&
                        cfg.transparentBackground
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Apenas Texto
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        applyWidgetConfig( {
                          showHeader: true,
                          showBorder: true,
                          transparentBackground: false,
                        })
                      }
                      className={`py-1 px-2 rounded text-[11px] font-medium transition-colors ${
                        !(
                          cfg.showHeader === false &&
                          cfg.showBorder === false &&
                          cfg.transparentBackground
                        )
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Card com Título
                    </button>
                  </div>
                </div>

                <div>
                  <label className="flex items-center font-medium text-slate-700 mb-1">
                    <span>
                      Texto / Template com <code className="font-mono text-blue-700">{'{marcador}'}</code>
                    </span>
                    <FieldHint text="Texto exibido no módulo. Use {chave} para inserir dados da planilha dentro da frase (ex: Total: {*.qtd}). Sem dados, mostra '...' no editor." />
                  </label>
                  <textarea
                    rows={3}
                    value={cfg.staticText ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( { staticText: e.target.value })
                    }
                    placeholder="Ex: Serviços + Ouvidoria: {*.serv-dado1} ({*.serv-dado2})"
                    className="w-full border border-slate-200 rounded-md p-2 text-xs bg-white outline-none focus:border-blue-500"
                  />
                  {(() => {
                    const detected = extractInlineMarkerEntries(
                      cfg.staticText,
                      activePage?.markerPrefix
                    );
                    if (detected.length === 0) return null;
                    return (
                      <div className="mt-2 space-y-1.5">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Formato das tags detectadas
                        </span>
                        {detected.map(({ rawKey, resolvedKey }) => (
                          <div
                            key={rawKey}
                            className="flex items-center justify-between gap-1.5 rounded border border-slate-200 bg-slate-50 px-2 py-1"
                          >
                            <span
                              title={resolvedKey}
                              className="truncate font-mono text-[10px] font-medium text-blue-700"
                            >
                              {resolvedKey}
                            </span>
                            <select
                              value={
                                cfg.inlineFormats?.[rawKey] ??
                                cfg.inlineFormats?.[resolvedKey] ??
                                'raw'
                              }
                              onChange={(e) =>
                                applyWidgetConfig( {
                                  inlineFormats: {
                                    ...(cfg.inlineFormats ?? {}),
                                    [rawKey]: e.target.value as InlineValueFormat,
                                  },
                                })
                              }
                              className="shrink-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] outline-none focus:border-blue-500"
                            >
                              <option value="raw">Original</option>
                              <option value="integer">Inteiro (1234)</option>
                              <option value="thousands">Milhar (1.234)</option>
                              <option value="decimal_1">Decimal (1,2)</option>
                              <option value="decimal_2">Decimal (1,23)</option>
                              <option value="percent">Porcentagem (45%)</option>
                              <option value="percent_1">Porcentagem (45,2%)</option>
                              <option value="currency">Moeda (R$)</option>
                              <option value="ordinal">Ordinal (1º)</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {widget.markerKey && (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Formato do Marcador Principal
                    </label>
                    <select
                      value={cfg.valueFormat ?? 'raw'}
                      onChange={(e) =>
                        applyWidgetConfig({
                          valueFormat: e.target.value as InlineValueFormat,
                        })
                      }
                      className="w-full border border-slate-200 rounded-md px-2 py-1.5 bg-white"
                    >
                      <option value="raw">Original</option>
                      <option value="integer">Inteiro (1234)</option>
                      <option value="thousands">Milhar (1.234)</option>
                      <option value="decimal_1">Decimal (1,2)</option>
                      <option value="decimal_2">Decimal (1,23)</option>
                      <option value="percent">Porcentagem (45%)</option>
                      <option value="percent_1">Porcentagem (45,2%)</option>
                      <option value="currency">Moeda (R$)</option>
                      <option value="ordinal">Ordinal (1º)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Peso da Fonte
                  </label>
                  <select
                    value={cfg.fontWeight ?? 'normal'}
                    onChange={(e) =>
                      applyWidgetConfig( {
                        fontWeight: e.target.value as
                          | 'normal'
                          | 'medium'
                          | 'semibold'
                          | 'bold',
                      })
                    }
                    className="w-full border border-slate-200 rounded-md px-2 py-1.5 bg-white"
                  >
                    <option value="normal">Normal</option>
                    <option value="medium">Médio</option>
                    <option value="semibold">Semi-negrito</option>
                    <option value="bold">Negrito</option>
                  </select>
                </div>
              </div>
            )}

            {(widget.type === 'kpi' ||
              widget.type === 'fmt' ||
              widget.type === 'range_txt') && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="flex items-center font-medium text-slate-700 mb-1">
                    <span>Prefixo</span>
                    <FieldHint text="Texto exibido imediatamente antes do valor numérico (ex: R$, +, Nº)." />
                  </label>
                  <input
                    type="text"
                    value={cfg.prefix ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( { prefix: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-md px-2 py-1"
                  />
                </div>
                <div>
                  <label className="flex items-center font-medium text-slate-700 mb-1">
                    <span>Unidade</span>
                    <FieldHint text="Sufixo exibido logo após o valor numérico (ex: %, pts, dd, mil)." />
                  </label>
                  <input
                    type="text"
                    value={cfg.unit ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( { unit: e.target.value })
                    }
                    placeholder="%, pts, dd"
                    className="w-full border border-slate-200 rounded-md px-2 py-1"
                  />
                </div>
              </div>
            )}

            {widget.type === 'range_txt' && (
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
            )}

            {widget.type === 'fmt' && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="flex items-center font-medium text-slate-700">
                  <span>Threshold (Meta)</span>
                  <FieldHint text="Valor de corte para colorir o indicador como bom (verde) ou ruim (vermelho). Se ficar vazio, valores > 0 são positivos e < 0 negativos." />
                </label>
                <input
                  type="number"
                  value={cfg.threshold ?? ''}
                  onChange={(e) =>
                    applyWidgetConfig( {
                      threshold: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  placeholder="Vazio = positivo/negativo"
                  className="w-full border border-slate-200 rounded-md px-2.5 py-1.5"
                />
                <label className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={cfg.aboveIsGood ?? true}
                    onChange={(e) =>
                      applyWidgetConfig( { aboveIsGood: e.target.checked })
                    }
                  />
                  Acima da meta é positivo (verde)
                </label>
              </div>
            )}

            {widget.type === 'var' && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div>
                  <label className="flex items-center font-medium text-slate-700 mb-1">
                    <span>Chave Atual (A)</span>
                    <FieldHint text="Marcador da planilha referente ao período atual. Entra na comparação com a Chave Anterior (B)." />
                  </label>
                  <input
                    type="text"
                    value={cfg.compareKeyA ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( { compareKeyA: e.target.value })
                    }
                    className="w-full font-mono border border-slate-200 rounded-md px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="flex items-center font-medium text-slate-700 mb-1">
                    <span>Chave Anterior (B)</span>
                    <FieldHint text="Marcador da planilha referente ao período de comparação (ex: bimestre anterior)." />
                  </label>
                  <input
                    type="text"
                    value={cfg.compareKeyB ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( { compareKeyB: e.target.value })
                    }
                    className="w-full font-mono border border-slate-200 rounded-md px-2 py-1.5"
                  />
                </div>
                <div>
                  <label className="flex items-center font-medium text-slate-700 mb-1">
                    <span>Operação</span>
                    <FieldHint text="Define como A e B são comparados: Variação % calcula ((A - B) / |B|) × 100; Diferença calcula (A - B)." />
                  </label>
                  <select
                    value={cfg.varOperation ?? 'percent_change'}
                    onChange={(e) =>
                      applyWidgetConfig( {
                        varOperation: e.target.value as 'difference' | 'percent_change',
                      })
                    }
                    className="w-full border border-slate-200 rounded-md px-2 py-1.5"
                  >
                    <option value="percent_change">Variação % ((A-B)/B)</option>
                    <option value="difference">Diferença (A - B)</option>
                  </select>
                </div>
                <div>
                  <label className="flex items-center font-medium text-slate-700 mb-1">
                    <span>Estilo da Variação</span>
                    <FieldHint text="Padrão: seta + % em destaque. Apenas seta: oculta o texto da variação. Foco nos números: valor atual grande com % em segundo plano." />
                  </label>
                  <select
                    value={cfg.varStyle ?? 'trend_focus'}
                    onChange={(e) =>
                      applyWidgetConfig({
                        varStyle: e.target.value as
                          | 'trend_focus'
                          | 'arrow_only'
                          | 'numbers_focus',
                      })
                    }
                    className="w-full border border-slate-200 rounded-md px-2 py-1.5 bg-white"
                  >
                    <option value="trend_focus">Padrão (Seta + Variação)</option>
                    <option value="arrow_only">Apenas Seta (sem %)</option>
                    <option value="numbers_focus">Foco nos Números (% secundária)</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 text-slate-700 pt-1">
                  <input
                    type="checkbox"
                    checked={cfg.aboveIsGood ?? true}
                    onChange={(e) =>
                      applyWidgetConfig({ aboveIsGood: e.target.checked })
                    }
                  />
                  <span>Aumentar é positivo (verde)</span>
                  <FieldHint text="Marcado: aumentar fica verde e diminuir fica vermelho. Desmarcado: aumentar fica vermelho e diminuir fica verde (ex: estoque/reclamações)." />
                </label>
              </div>
            )}

            {(widget.type === 'bar' || widget.type === 'stack' || widget.type === 'pie') && (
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
                      applyWidgetConfig( { series: next });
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
                          applyWidgetConfig( { series: next });
                        }}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {widget.type !== 'stack' && (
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
                      onChange={(e) =>
                        updateSeries(idx, { markerKey: e.target.value })
                      }
                      placeholder="Marcador da seção (ex: *.noprazo)"
                      className="w-full font-mono text-[11px] border border-slate-200 rounded px-1.5 py-0.5 bg-white"
                    />
                    {s.markerKey?.includes('*') && (
                      <p className="text-[10px] font-mono text-blue-700">
                        → {resolveMarkerKey(s.markerKey, activePage?.markerPrefix)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {widget.type === 'table' && (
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
                      applyWidgetConfig( { columns: next });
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
                      applyWidgetConfig( { maxRows: Number(e.target.value) })
                    }
                    className="w-full border border-slate-200 rounded-md px-2 py-1"
                  />
                </div>
              </div>
            )}

            {widget.type === 'map' && (
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="flex items-center font-medium text-slate-700">
                    <span>Arquivo Geográfico (TopoJSON / GeoJSON)</span>
                    <FieldHint text="Importe um mapa vetorial .topojson ou .geojson para desenhar polígonos reais e escolher qual propriedade divide e filtra as regiões." />
                  </span>
                </div>

                <input
                  ref={geoInputRef}
                  type="file"
                  accept=".json,.geojson,.topojson"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setGeoError(null);
                    try {
                      const text = await file.text();
                      const raw = JSON.parse(text);
                      const info = inspectGeoFile(raw);
                      const built = buildGeoMapFeatures(
                        raw,
                        info.selectedObjectKey,
                        info.suggestedPropertyKey
                      );
                      applyWidgetConfig( {
                        geoRawJson: text,
                        geoAvailableObjects: info.objectKeys,
                        geoObjectKey: info.selectedObjectKey,
                        geoAvailableProperties: info.propertyKeys,
                        geoPropertyKey: info.suggestedPropertyKey,
                        geoFeatures: built.features,
                        geoViewBox: built.viewBox,
                        regions: built.regions,
                      });
                    } catch (err) {
                      setGeoError(
                        err instanceof Error ? err.message : 'Erro ao ler arquivo'
                      );
                    }
                    e.target.value = '';
                  }}
                />

                <button
                  type="button"
                  onClick={() => geoInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-blue-300 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100/70 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Importar TopoJSON / GeoJSON
                </button>

                {geoError && (
                  <p className="text-[11px] text-red-600 font-medium">{geoError}</p>
                )}

                {cfg.geoFeatures && cfg.geoFeatures.length > 0 && (
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <MapPin className="w-3 h-3" />
                        {cfg.geoFeatures.length} polígonos • {cfg.regions?.length ?? 0} divisões
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          applyWidgetConfig( {
                            geoRawJson: undefined,
                            geoFeatures: undefined,
                            geoAvailableObjects: undefined,
                            geoAvailableProperties: undefined,
                            geoObjectKey: undefined,
                            geoPropertyKey: undefined,
                          })
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        Limpar
                      </button>
                    </div>

                    {cfg.geoAvailableObjects && cfg.geoAvailableObjects.length > 1 && (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">
                          Camada / Objeto do TopoJSON
                        </label>
                        <select
                          value={cfg.geoObjectKey ?? ''}
                          onChange={(e) => {
                            if (!cfg.geoRawJson) return;
                            const raw = JSON.parse(cfg.geoRawJson);
                            const nextObj = e.target.value;
                            const info = inspectGeoFile(raw, nextObj);
                            const built = buildGeoMapFeatures(
                              raw,
                              nextObj,
                              info.suggestedPropertyKey
                            );
                            applyWidgetConfig( {
                              geoObjectKey: nextObj,
                              geoAvailableProperties: info.propertyKeys,
                              geoPropertyKey: info.suggestedPropertyKey,
                              geoFeatures: built.features,
                              geoViewBox: built.viewBox,
                              regions: built.regions,
                            });
                          }}
                          className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                        >
                          {cfg.geoAvailableObjects.map((objKey) => (
                            <option key={objKey} value={objKey}>
                              {objKey}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {cfg.geoAvailableProperties && cfg.geoAvailableProperties.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700 mb-1">
                          Como dividir (Campo / Propriedade)
                        </label>
                        <select
                          value={cfg.geoPropertyKey ?? ''}
                          onChange={(e) => {
                            if (!cfg.geoRawJson) return;
                            const raw = JSON.parse(cfg.geoRawJson);
                            const nextProp = e.target.value;
                            const built = buildGeoMapFeatures(
                              raw,
                              cfg.geoObjectKey,
                              nextProp
                            );
                            applyWidgetConfig( {
                              geoPropertyKey: nextProp,
                              geoFeatures: built.features,
                              geoViewBox: built.viewBox,
                              regions: built.regions,
                            });
                          }}
                          className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                        >
                          {cfg.geoAvailableProperties.map((prop) => (
                            <option key={prop} value={prop}>
                              {prop}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {cfg.geoAvailableProperties && cfg.geoAvailableProperties.length > 0 && cfg.geoRawJson && (
                      <div className="pt-2 border-t border-slate-200 space-y-2">
                        <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={cfg.mapFilterEnabled ?? false}
                            onChange={(e) => {
                              const enabled = e.target.checked;
                              const raw = JSON.parse(cfg.geoRawJson!);
                              if (!enabled) {
                                const built = buildGeoMapFeatures(
                                  raw,
                                  cfg.geoObjectKey,
                                  cfg.geoPropertyKey
                                );
                                applyWidgetConfig( {
                                  mapFilterEnabled: false,
                                  geoFeatures: built.features,
                                  geoViewBox: built.viewBox,
                                  regions: built.regions,
                                });
                              } else {
                                const filterProp =
                                  cfg.mapFilterProperty || cfg.geoAvailableProperties![0];
                                const values = getGeoPropertyValues(
                                  raw,
                                  cfg.geoObjectKey,
                                  filterProp
                                );
                                const filterVal = cfg.mapFilterValue && values.includes(cfg.mapFilterValue)
                                  ? cfg.mapFilterValue
                                  : values[0] ?? '';
                                const built = buildGeoMapFeatures(
                                  raw,
                                  cfg.geoObjectKey,
                                  cfg.geoPropertyKey,
                                  filterVal ? { property: filterProp, value: filterVal } : undefined
                                );
                                applyWidgetConfig( {
                                  mapFilterEnabled: true,
                                  mapFilterProperty: filterProp,
                                  mapFilterValue: filterVal,
                                  geoFeatures: built.features,
                                  geoViewBox: built.viewBox,
                                  regions: built.regions,
                                });
                              }
                            }}
                          />
                          Exibir apenas uma seleção (ex: Subprefeitura)
                        </label>

                        {cfg.mapFilterEnabled && (
                          <div className="space-y-1.5">
                            <div>
                              <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                                Campo de Filtro
                              </label>
                              <select
                                value={cfg.mapFilterProperty ?? ''}
                                onChange={(e) => {
                                  if (!parsedGeoRaw) return;
                                  const filterProp = e.target.value;
                                  const values = getGeoPropertyValues(
                                    parsedGeoRaw,
                                    cfg.geoObjectKey,
                                    filterProp
                                  );
                                  const filterVal = values[0] ?? '';
                                  const built = buildGeoMapFeatures(
                                    parsedGeoRaw,
                                    cfg.geoObjectKey,
                                    cfg.geoPropertyKey,
                                    filterVal ? { property: filterProp, value: filterVal } : undefined
                                  );
                                  applyWidgetConfig( {
                                    mapFilterProperty: filterProp,
                                    mapFilterValue: filterVal,
                                    geoFeatures: built.features,
                                    geoViewBox: built.viewBox,
                                    regions: built.regions,
                                  });
                                }}
                                className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                              >
                                {cfg.geoAvailableProperties.map((prop) => (
                                  <option key={prop} value={prop}>
                                    {prop}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                                Valor Ativo (Zoom automático)
                              </label>
                              <select
                                value={cfg.mapFilterValue ?? ''}
                                onChange={(e) => {
                                  if (!parsedGeoRaw) return;
                                  const filterVal = e.target.value;
                                  const built = buildGeoMapFeatures(
                                    parsedGeoRaw,
                                    cfg.geoObjectKey,
                                    cfg.geoPropertyKey,
                                    filterVal && cfg.mapFilterProperty
                                      ? { property: cfg.mapFilterProperty, value: filterVal }
                                      : undefined
                                  );
                                  applyWidgetConfig( {
                                    mapFilterValue: filterVal,
                                    geoFeatures: built.features,
                                    geoViewBox: built.viewBox,
                                    regions: built.regions,
                                  });
                                }}
                                className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                              >
                                {mapFilterValues.map((v) => (
                                  <option key={v} value={v}>
                                    {v}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <label className="flex items-center font-medium text-slate-700">
                  <span>Regiões / Divisões (1 por linha)</span>
                  <FieldHint text="Lista exata dos nomes de bairros/regiões que serão gerados na aba Mapa da planilha para colorir cada polígono." />
                </label>
                <textarea
                  rows={4}
                  value={(cfg.regions ?? []).join('\n')}
                  onChange={(e) =>
                    applyWidgetConfig( {
                      regions: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full border border-slate-200 rounded-md p-2 font-mono text-[11px] bg-white"
                />
                <div className="flex items-center justify-between pt-1">
                  <span className="flex items-center font-medium text-slate-700">
                    <span>Faixas de Cor</span>
                    <FieldHint text="Intervalos numéricos (mínimo a máximo) que definem a cor de preenchimento de cada região no mapa." />
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const current = cfg.colorRanges ?? [];
                      const lastMax = current.length > 0 ? current[current.length - 1].max : 0;
                      const nextMax = lastMax + 25;
                      applyWidgetConfig({
                        colorRanges: [
                          ...current,
                          {
                            min: current.length > 0 ? lastMax : 0,
                            max: nextMax,
                            color: '#2563EB',
                            label: `${current.length > 0 ? lastMax : 0}–${nextMax}`,
                          },
                        ],
                      });
                    }}
                    className="inline-flex items-center gap-1 text-blue-600 hover:underline text-[11px]"
                  >
                    <Plus className="w-3 h-3" />
                    Adicionar
                  </button>
                </div>

                {(cfg.colorRanges ?? []).length === 0 && (
                  <p className="text-[10px] text-slate-400">
                    Usando faixas padrão. Clique em Adicionar para personalizar.
                  </p>
                )}

                {(cfg.colorRanges ?? []).map((r, idx) => (
                  <div key={idx} className="space-y-1 rounded border border-slate-200 bg-white p-1.5">
                    <div className="flex items-center gap-1.5">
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
                        className="w-14 border border-slate-200 rounded px-1.5 py-0.5 bg-white text-xs"
                      />
                      <span className="text-slate-400 text-[11px]">a</span>
                      <input
                        type="number"
                        value={r.max}
                        onChange={(e) =>
                          updateColorRange(idx, { max: Number(e.target.value) })
                        }
                        className="w-14 border border-slate-200 rounded px-1.5 py-0.5 bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (cfg.colorRanges ?? []).filter((_, i) => i !== idx);
                          applyWidgetConfig({ colorRanges: next });
                        }}
                        className="text-slate-400 hover:text-red-600 ml-auto"
                        title="Remover intervalo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={r.label ?? ''}
                      onChange={(e) =>
                        updateColorRange(idx, { label: e.target.value || undefined })
                      }
                      placeholder={`Legenda (ex: ${r.min}–${r.max})`}
                      className="w-full border border-slate-200 rounded px-1.5 py-0.5 text-[11px] bg-slate-50"
                    />
                  </div>
                ))}

                <label className="flex items-center justify-between border border-slate-200 rounded-md px-2 py-1 bg-white">
                  <span className="text-[11px] text-slate-600">Cor padrão (sem dado)</span>
                  <input
                    type="color"
                    value={cfg.defaultRegionColor ?? '#E2E8F0'}
                    onChange={(e) =>
                      applyWidgetConfig({ defaultRegionColor: e.target.value })
                    }
                    className="w-6 h-5"
                  />
                </label>
              </div>
            )}

            {widget.type === 'comment' && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div>
                  <label className="flex items-center font-medium text-slate-700 mb-1">
                    <span>Equipe Responsável</span>
                    <FieldHint text="Rótulo exibido no bloco para indicar qual área/equipe deve preencher este parecer durante a revisão simultânea." />
                  </label>
                  <input
                    type="text"
                    value={cfg.teamLabel ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( { teamLabel: e.target.value })
                    }
                    placeholder="Ex: Ouvidoria / 1746"
                    className="w-full border border-slate-200 rounded-md px-2 py-1.5"
                  />
                </div>
                <label className="flex items-center gap-2 text-slate-700 text-xs">
                  <input
                    type="checkbox"
                    checked={cfg.unlimitedChars ?? false}
                    onChange={(e) =>
                      applyWidgetConfig({ unlimitedChars: e.target.checked })
                    }
                  />
                  Sem limite de caracteres (limitado pela caixa)
                </label>
                {!(cfg.unlimitedChars ?? false) && (
                  <div>
                    <label className="flex items-center font-medium text-slate-700 mb-1">
                      <span>Limite de Caracteres</span>
                      <FieldHint text="Quantidade máxima de caracteres permitida na revisão para evitar que o texto estoure o tamanho da caixa no PDF." />
                    </label>
                    <input
                      type="number"
                      value={cfg.maxChars ?? 350}
                      onChange={(e) =>
                        applyWidgetConfig( { maxChars: Number(e.target.value) })
                      }
                      className="w-full border border-slate-200 rounded-md px-2 py-1.5"
                    />
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                Exibição do Módulo
              </span>
              <label className="flex items-center gap-2 text-slate-700 font-medium">
                <input
                  type="checkbox"
                  checked={cfg.frameless ?? false}
                  onChange={(e) =>
                    applyWidgetConfig({
                      frameless: e.target.checked,
                      ...(e.target.checked
                        ? {
                            showHeader: false,
                            showBorder: false,
                            transparentBackground: true,
                          }
                        : {}),
                    })
                  }
                />
                Sem caixa (rente ao conteúdo)
              </label>

              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={cfg.showHeader ?? true}
                  onChange={(e) =>
                    applyWidgetConfig( { showHeader: e.target.checked })
                  }
                />
                Exibir título e subtítulo
              </label>

              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={cfg.showBorder ?? true}
                  onChange={(e) =>
                    applyWidgetConfig( { showBorder: e.target.checked })
                  }
                />
                Exibir borda do módulo
              </label>

              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={cfg.transparentBackground ?? false}
                  onChange={(e) =>
                    applyWidgetConfig( {
                      transparentBackground: e.target.checked,
                    })
                  }
                />
                Fundo transparente
              </label>

              {(widget.type === 'bar' ||
                widget.type === 'stack' ||
                widget.type === 'pie' ||
                widget.type === 'map') && (
                <label className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={cfg.showLegend ?? true}
                    onChange={(e) =>
                      applyWidgetConfig( { showLegend: e.target.checked })
                    }
                  />
                  Exibir legenda
                </label>
              )}

              {(widget.type === 'bar' ||
                widget.type === 'stack' ||
                widget.type === 'pie') && (
                <label className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={cfg.showValues ?? true}
                    onChange={(e) =>
                      applyWidgetConfig( { showValues: e.target.checked })
                    }
                  />
                  Exibir valores no gráfico
                </label>
              )}

              {widget.type === 'bar' && (
                <label className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={cfg.showLabels ?? true}
                    onChange={(e) =>
                      applyWidgetConfig({ showLabels: e.target.checked })
                    }
                  />
                  Exibir nome das séries
                </label>
              )}

              {widget.type === 'var' && (
                <label className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={cfg.showComparisonValues ?? true}
                    onChange={(e) =>
                      applyWidgetConfig({ showComparisonValues: e.target.checked })
                    }
                  />
                  Exibir Atual / Anterior
                </label>
              )}

              {widget.type === 'stack' && (
                <label className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={cfg.showTotal ?? true}
                    onChange={(e) =>
                      applyWidgetConfig( { showTotal: e.target.checked })
                    }
                  />
                  Exibir total acumulado
                </label>
              )}

              {widget.type === 'pie' && (cfg.donut ?? true) && (
                <label className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={cfg.showTotal ?? true}
                    onChange={(e) =>
                      applyWidgetConfig({ showTotal: e.target.checked })
                    }
                  />
                  Exibir valor no centro do donut
                </label>
              )}

              {widget.type === 'pie' && (cfg.showLegend ?? true) && (
                <div className="pt-1">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Posição da legenda
                  </label>
                  <select
                    value={cfg.legendPosition ?? 'right'}
                    onChange={(e) =>
                      applyWidgetConfig({
                        legendPosition: e.target.value as 'right' | 'left' | 'top' | 'bottom',
                      })
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
                  >
                    <option value="right">Direita</option>
                    <option value="left">Esquerda</option>
                    <option value="top">Em cima</option>
                    <option value="bottom">Em baixo</option>
                  </select>
                </div>
              )}
            </div>

            {(cfg.showHeader ?? true) && (
              <>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Título</label>
                  <input
                    type="text"
                    value={cfg.title ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( { title: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-md px-2.5 py-1.5"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Subtítulo</label>
                  <input
                    type="text"
                    value={cfg.subtitle ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( { subtitle: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-md px-2.5 py-1.5"
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-2">
              {!cfg.transparentBackground && (
                <label className="flex items-center justify-between border border-slate-200 rounded-md px-2 py-1">
                  <span>Fundo</span>
                  <input
                    type="color"
                    value={cfg.backgroundColor ?? '#FFFFFF'}
                    onChange={(e) =>
                      applyWidgetConfig( { backgroundColor: e.target.value })
                    }
                    className="w-6 h-5"
                  />
                </label>
              )}
              <label className="flex items-center justify-between border border-slate-200 rounded-md px-2 py-1">
                <span>Texto</span>
                <input
                  type="color"
                  value={cfg.textColor ?? '#0F172A'}
                  onChange={(e) =>
                    applyWidgetConfig( { textColor: e.target.value })
                  }
                  className="w-6 h-5"
                />
              </label>
              {(cfg.showBorder ?? true) && (
                <label className="flex items-center justify-between border border-slate-200 rounded-md px-2 py-1">
                  <span>Borda</span>
                  <input
                    type="color"
                    value={cfg.borderColor ?? '#E2E8F0'}
                    onChange={(e) =>
                      applyWidgetConfig( { borderColor: e.target.value })
                    }
                    className="w-6 h-5"
                  />
                </label>
              )}
              <label className="flex items-center justify-between border border-slate-200 rounded-md px-2 py-1">
                <span>Raio</span>
                <input
                  type="number"
                  min={0}
                  max={32}
                  value={cfg.borderRadius ?? 12}
                  onChange={(e) =>
                    applyWidgetConfig( { borderRadius: Number(e.target.value) })
                  }
                  className="w-12 text-right outline-none"
                />
              </label>
            </div>

            <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <span className="block text-[11px] font-semibold text-slate-600">
                Cantos Individuais
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Sup. Esq
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    placeholder={String(cfg.borderRadius ?? 12)}
                    value={cfg.borderTopLeftRadius ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( {
                        borderTopLeftRadius:
                          e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Sup. Dir
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    placeholder={String(cfg.borderRadius ?? 12)}
                    value={cfg.borderTopRightRadius ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( {
                        borderTopRightRadius:
                          e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Inf. Dir
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    placeholder={String(cfg.borderRadius ?? 12)}
                    value={cfg.borderBottomRightRadius ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( {
                        borderBottomRightRadius:
                          e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Inf. Esq
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    placeholder={String(cfg.borderRadius ?? 12)}
                    value={cfg.borderBottomLeftRadius ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig( {
                        borderBottomLeftRadius:
                          e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                  />
                </div>
              </div>
            </div>

            {widget.type === 'shape' && (
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Tipo de Forma
                  </label>
                  <select
                    value={cfg.shapeKind ?? 'rect'}
                    onChange={(e) =>
                      applyWidgetConfig( {
                        shapeKind: e.target.value as
                          | 'rect'
                          | 'circle'
                          | 'polygon'
                          | 'arrow'
                          | 'line'
                          | 'badge',
                      })
                    }
                    className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                  >
                    <option value="rect">Retângulo</option>
                    <option value="circle">Círculo / Elipse</option>
                    <option value="polygon">Polígono</option>
                    <option value="arrow">Seta</option>
                    <option value="line">Linha</option>
                    <option value="badge">Badge / Selo</option>
                  </select>
                </div>

                {cfg.shapeKind === 'line' && (
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">
                      Espessura da Linha (px)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={cfg.strokeWidth ?? 3}
                      onChange={(e) =>
                        applyWidgetConfig( {
                          strokeWidth: Math.min(40, Math.max(1, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                    />
                  </div>
                )}

                {(cfg.shapeKind ?? 'rect') === 'polygon' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">
                        Lados (3–12)
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={12}
                        value={cfg.polygonSides ?? 6}
                        onChange={(e) =>
                          applyWidgetConfig( {
                            polygonSides: Math.min(
                              12,
                              Math.max(3, Number(e.target.value) || 3)
                            ),
                          })
                        }
                        className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">
                        Rotação (°)
                      </label>
                      <input
                        type="number"
                        min={-360}
                        max={360}
                        value={cfg.polygonRotation ?? 0}
                        onChange={(e) =>
                          applyWidgetConfig( {
                            polygonRotation: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Texto Interno (opcional)
                  </label>
                  <input
                    type="text"
                    value={cfg.staticText ?? ''}
                    onChange={(e) =>
                      applyWidgetConfig({ staticText: e.target.value })
                    }
                    placeholder="Deixe vazio para apenas forma"
                    className="w-full border border-slate-200 rounded bg-white px-2 py-1 text-xs"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 mb-0.5">
                    <span>Opacidade</span>
                    <span className="font-mono font-semibold text-slate-700">
                      {cfg.opacity ?? 100}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={cfg.opacity ?? 100}
                    onChange={(e) =>
                      applyWidgetConfig({ opacity: Number(e.target.value) })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              </div>
            )}

            {(widget.type === 'kpi' ||
              widget.type === 'txt' ||
              widget.type === 'fmt' ||
              widget.type === 'var' ||
              widget.type === 'range_txt' ||
              widget.type === 'comment' ||
              widget.type === 'shape') && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Tamanho Fonte
                    </label>
                    <input
                      type="number"
                      min={8}
                      max={72}
                      value={cfg.fontSize ?? (widget.type === 'comment' ? 12 : 24)}
                      onChange={(e) =>
                        applyWidgetConfig( { fontSize: Number(e.target.value) })
                      }
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Entrelinha
                    </label>
                    <input
                      type="number"
                      min={0.8}
                      max={3}
                      step={0.05}
                      value={cfg.lineHeight ?? 1.5}
                      onChange={(e) =>
                        applyWidgetConfig({ lineHeight: Number(e.target.value) })
                      }
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </div>
                </div>
                {widget.type === 'comment' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">
                        Peso da Fonte
                      </label>
                      <select
                        value={cfg.fontWeight ?? 'normal'}
                        onChange={(e) =>
                          applyWidgetConfig({
                            fontWeight: e.target.value as
                              | 'normal'
                              | 'medium'
                              | 'semibold'
                              | 'bold',
                          })
                        }
                        className="w-full border border-slate-200 rounded px-2 py-1 bg-white"
                      >
                        <option value="normal">Normal</option>
                        <option value="medium">Médio</option>
                        <option value="semibold">Semi-negrito</option>
                        <option value="bold">Negrito</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 self-end pb-1 text-[11px] text-slate-700">
                      <input
                        type="checkbox"
                        checked={cfg.fontItalic ?? false}
                        onChange={(e) =>
                          applyWidgetConfig({ fontItalic: e.target.checked })
                        }
                      />
                      Itálico
                    </label>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Alinh. Horizontal
                    </label>
                    <select
                      value={cfg.textAlign ?? 'left'}
                      onChange={(e) =>
                        applyWidgetConfig( {
                          textAlign: e.target.value as 'left' | 'center' | 'right',
                        })
                      }
                      className="w-full border border-slate-200 rounded px-2 py-1 bg-white"
                    >
                      <option value="left">Esquerda</option>
                      <option value="center">Centro</option>
                      <option value="right">Direita</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Alinh. Vertical
                    </label>
                    <select
                      value={cfg.verticalAlign ?? 'top'}
                      onChange={(e) =>
                        applyWidgetConfig( {
                          verticalAlign: e.target.value as 'top' | 'middle' | 'bottom',
                        })
                      }
                      className="w-full border border-slate-200 rounded px-2 py-1 bg-white"
                    >
                      <option value="top">Topo</option>
                      <option value="middle">Meio</option>
                      <option value="bottom">Base</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            <details className="rounded-lg border border-slate-200 bg-slate-50 p-2">
              <summary className="cursor-pointer text-[11px] font-semibold text-slate-700 select-none">
                Formatação por Elemento (Título, Subtítulo, Números, Rótulos, Legenda)
              </summary>
              <div className="mt-2 space-y-2">
                {(
                  [
                    ['titleStyle', 'Título'],
                    ['subtitleStyle', 'Subtítulo'],
                    ['valueStyle', 'Números / Valores'],
                    ['labelStyle', 'Séries / Rótulos'],
                    ['legendStyle', 'Legenda'],
                  ] as const
                ).map(([key, label]) => {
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

            {(widget.type === 'bar' || widget.type === 'stack') && (
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Orientação
                </label>
                <select
                  value={cfg.orientation ?? 'vertical'}
                  onChange={(e) =>
                    applyWidgetConfig( {
                      orientation: e.target.value as 'vertical' | 'horizontal',
                    })
                  }
                  className="w-full border border-slate-200 rounded-md px-2 py-1.5"
                >
                  <option value="vertical">Vertical</option>
                  <option value="horizontal">Horizontal</option>
                </select>
              </div>
            )}

            {widget.type === 'pie' && (
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={cfg.donut ?? false}
                  onChange={(e) =>
                    applyWidgetConfig( { donut: e.target.checked })
                  }
                />
                Modo Donut (Rosca)
              </label>
            )}

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-[11px] text-slate-500">X</label>
                <input
                  type="number"
                  value={widget.x}
                  onChange={(e) =>
                    updateWidget(widget.id, { x: Number(e.target.value) })
                  }
                  className="w-full border border-slate-200 rounded px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Y</label>
                <input
                  type="number"
                  value={widget.y}
                  onChange={(e) =>
                    updateWidget(widget.id, { y: Number(e.target.value) })
                  }
                  className="w-full border border-slate-200 rounded px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Largura</label>
                <input
                  type="number"
                  value={widget.width}
                  onChange={(e) =>
                    updateWidget(widget.id, { width: Number(e.target.value) })
                  }
                  className="w-full border border-slate-200 rounded px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500">Altura</label>
                <input
                  type="number"
                  value={widget.height}
                  onChange={(e) =>
                    updateWidget(widget.id, { height: Number(e.target.value) })
                  }
                  className="w-full border border-slate-200 rounded px-2 py-1"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
