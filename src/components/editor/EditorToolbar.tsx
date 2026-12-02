'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Download,
  FileSpreadsheet,
  Loader2,
  Redo2,
  Save,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PAGE_DIMENSIONS, type PageSize } from '@/types/bulletin';
import { useEditorStore } from '@/store/editorStore';

interface EditorToolbarProps {
  saving: boolean;
  savedAt: string | null;
  onSave: () => void;
}

export function EditorToolbar({ saving, savedAt, onSave }: EditorToolbarProps) {
  const [exportFormat, setExportFormat] = useState<'xlsx' | 'csv'>('xlsx');
  const [exportOrientation, setExportOrientation] = useState<'vertical' | 'horizontal'>('vertical');
  const {
    templateId,
    templateName,
    pageSize,
    zoom,
    history,
    isDirty,
    setTemplateName,
    setPageSize,
    setZoom,
    undo,
    redo,
  } = useEditorStore();

  return (
    <header className="h-13 shrink-0 border-b border-slate-200 bg-white px-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1.5 rounded-md hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Voltar
        </Link>

        <div className="h-5 w-px bg-slate-200" />

        <input
          type="text"
          value={templateName}
          onChange={(e) => setTemplateName(e.target.value)}
          placeholder="Nome do template..."
          className="text-sm font-semibold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-500 focus:bg-white rounded-md px-2 py-1 outline-none min-w-[200px] max-w-[320px]"
        />

        <select
          value={pageSize}
          onChange={(e) => setPageSize(e.target.value as PageSize)}
          className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 outline-none focus:border-blue-500"
        >
          {(Object.keys(PAGE_DIMENSIONS) as PageSize[]).map((size) => (
            <option key={size} value={size}>
              {PAGE_DIMENSIONS[size].label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center border border-slate-200 rounded-md bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={undo}
            disabled={history.past.length === 0}
            title="Desfazer"
            className="p-1.5 rounded text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-35 disabled:pointer-events-none"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={history.future.length === 0}
            title="Refazer"
            className="p-1.5 rounded text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-35 disabled:pointer-events-none"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center border border-slate-200 rounded-md bg-slate-50 px-1 py-0.5 gap-1">
          <button
            type="button"
            onClick={() => setZoom(Math.max(0.4, Number((zoom - 0.1).toFixed(2))))}
            title="Diminuir zoom"
            className="p-1 rounded text-slate-600 hover:bg-white"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-medium text-slate-700 tabular-nums w-10 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom(Math.min(1.5, Number((zoom + 0.1).toFixed(2))))}
            title="Aumentar zoom"
            className="p-1 rounded text-slate-600 hover:bg-white"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        {templateId && (
          <div className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 overflow-hidden">
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'xlsx' | 'csv')}
              title="Formato do arquivo"
              className="bg-transparent text-xs font-semibold text-emerald-800 px-2 py-1.5 outline-none border-r border-emerald-200 cursor-pointer"
            >
              <option value="xlsx">.XLSX</option>
              <option value="csv">.CSV</option>
            </select>
            <select
              value={exportOrientation}
              onChange={(e) => setExportOrientation(e.target.value as 'vertical' | 'horizontal')}
              title="Layout da planilha"
              className="bg-transparent text-xs font-medium text-emerald-800 px-2 py-1.5 outline-none border-r border-emerald-200 cursor-pointer"
            >
              <option value="vertical">Vertical</option>
              <option value="horizontal">Horizontal</option>
            </select>
            <a
              href={`/api/templates/${templateId}/excel?format=${exportFormat}&orientation=${exportOrientation}`}
              download
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 px-2.5 py-1.5 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Baixar Modelo</span>
              <Download className="w-3 h-3" />
            </a>
          </div>
        )}

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-3.5 py-1.5 rounded-md shadow-xs transition-colors"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : savedAt && !isDirty ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          {isDirty && !saving && (
            <span className="h-2 w-2 rounded-full bg-amber-300" title="Alterações não salvas" />
          )}
          {saving
            ? 'Salvando...'
            : isDirty
            ? 'Salvar alterações'
            : savedAt
            ? 'Salvo'
            : 'Salvar Template'}
        </button>
      </div>
    </header>
  );
}
