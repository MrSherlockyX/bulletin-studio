'use client';

import { useMemo, useRef, useState } from 'react';
import { MapPin, Plus, Trash2, Upload } from 'lucide-react';
import type { ColorRange, WidgetConfig } from '@/types/bulletin';
import {
  buildGeoMapFeatures,
  getGeoPropertyValues,
  inspectGeoFile,
} from '@/lib/maps/geoParser';
import { FieldHint } from './FieldHint';

interface MapInspectorSectionProps {
  cfg: WidgetConfig;
  applyWidgetConfig: (patch: Partial<WidgetConfig>) => void;
  updateColorRange: (idx: number, patch: Partial<ColorRange>) => void;
}

export function MapInspectorSection({
  cfg,
  applyWidgetConfig,
  updateColorRange,
}: MapInspectorSectionProps) {
  const [geoError, setGeoError] = useState<string | null>(null);
  const geoInputRef = useRef<HTMLInputElement | null>(null);

  const parsedGeoRaw = useMemo(() => {
    if (!cfg.geoRawJson) return null;
    try {
      return JSON.parse(cfg.geoRawJson);
    } catch {
      return null;
    }
  }, [cfg.geoRawJson]);

  const mapFilterValues = useMemo(() => {
    if (!parsedGeoRaw || !cfg.mapFilterProperty) return [];
    try {
      return getGeoPropertyValues(
        parsedGeoRaw,
        cfg.geoObjectKey,
        cfg.mapFilterProperty
      );
    } catch {
      return [];
    }
  }, [parsedGeoRaw, cfg.geoObjectKey, cfg.mapFilterProperty]);

  return (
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
            applyWidgetConfig({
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
                applyWidgetConfig({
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
                  if (!parsedGeoRaw) return;
                  const nextObj = e.target.value;
                  const info = inspectGeoFile(parsedGeoRaw, nextObj);
                  const built = buildGeoMapFeatures(
                    parsedGeoRaw,
                    nextObj,
                    info.suggestedPropertyKey
                  );
                  applyWidgetConfig({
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
                  if (!parsedGeoRaw) return;
                  const nextProp = e.target.value;
                  const built = buildGeoMapFeatures(
                    parsedGeoRaw,
                    cfg.geoObjectKey,
                    nextProp
                  );
                  applyWidgetConfig({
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

          {cfg.geoAvailableProperties && cfg.geoAvailableProperties.length > 0 && parsedGeoRaw && (
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={cfg.mapFilterEnabled ?? false}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    if (!enabled) {
                      const built = buildGeoMapFeatures(
                        parsedGeoRaw,
                        cfg.geoObjectKey,
                        cfg.geoPropertyKey
                      );
                      applyWidgetConfig({
                        mapFilterEnabled: false,
                        geoFeatures: built.features,
                        geoViewBox: built.viewBox,
                        regions: built.regions,
                      });
                    } else {
                      const filterProp =
                        cfg.mapFilterProperty || cfg.geoAvailableProperties![0];
                      const values = getGeoPropertyValues(
                        parsedGeoRaw,
                        cfg.geoObjectKey,
                        filterProp
                      );
                      const filterVal =
                        cfg.mapFilterValue && values.includes(cfg.mapFilterValue)
                          ? cfg.mapFilterValue
                          : values[0] ?? '';
                      const built = buildGeoMapFeatures(
                        parsedGeoRaw,
                        cfg.geoObjectKey,
                        cfg.geoPropertyKey,
                        filterVal ? { property: filterProp, value: filterVal } : undefined
                      );
                      applyWidgetConfig({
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
                        applyWidgetConfig({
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
                        const filterVal = e.target.value;
                        const built = buildGeoMapFeatures(
                          parsedGeoRaw,
                          cfg.geoObjectKey,
                          cfg.geoPropertyKey,
                          filterVal && cfg.mapFilterProperty
                            ? { property: cfg.mapFilterProperty, value: filterVal }
                            : undefined
                        );
                        applyWidgetConfig({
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
          applyWidgetConfig({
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
  );
}
