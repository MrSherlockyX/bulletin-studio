'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Printer,
  Upload,
  Users,
} from 'lucide-react';
import {
  DEFAULT_THEME,
  PAGE_DIMENSIONS,
  type BulletinDataMap,
  type BulletinPage,
  type BulletinTheme,
  type PageSize,
  type ValidationReport,
} from '@/types/bulletin';
import { WidgetRenderer } from '@/components/widgets/WidgetRenderer';

interface BulletinDetail {
  id: string;
  title: string;
  periodLabel: string;
  status: 'DRAFT' | 'IN_REVIEW' | 'FINALIZED';
  template: {
    id: string;
    name: string;
    pageSize: PageSize;
  };
  templateSnapshot: {
    pageSize?: PageSize;
    theme?: BulletinTheme;
    pages?: BulletinPage[];
  };
  data: BulletinDataMap;
  comments: Array<{
    widgetId: string;
    content: string;
    authorName: string;
    teamName: string;
    updatedAt: string;
  }>;
}

export default function BulletinReviewPage() {
  const params = useParams<{ id: string }>();
  const bulletinId = params?.id;

  const [bulletin, setBulletin] = useState<BulletinDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [authorName, setAuthorName] = useState('Analista');
  const [teamName, setTeamName] = useState('Equipe 1746');
  const [commentsMap, setCommentsMap] = useState<Record<string, string>>({});
  const [presenceMap, setPresenceMap] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [sheetOrientation, setSheetOrientation] = useState<'vertical' | 'horizontal'>('vertical');
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [activePageIdx, setActivePageIdx] = useState(0);

  const saveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const savedName = localStorage.getItem('bs_author_name');
    const savedTeam = localStorage.getItem('bs_team_name');
    if (savedName) setAuthorName(savedName);
    if (savedTeam) setTeamName(savedTeam);
  }, []);

  const loadBulletin = useCallback(async () => {
    if (!bulletinId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/bulletins/${bulletinId}`);
      if (!res.ok) throw new Error('Boletim não encontrado');
      const json: BulletinDetail = await res.json();
      setBulletin(json);
      const initialComments: Record<string, string> = {};
      for (const c of json.comments ?? []) {
        initialComments[c.widgetId] = c.content;
      }
      setCommentsMap(initialComments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar boletim');
    } finally {
      setLoading(false);
    }
  }, [bulletinId]);

  useEffect(() => {
    loadBulletin();
  }, [loadBulletin]);

  // SSE para comentários simultâneos
  useEffect(() => {
    if (!bulletinId) return;
    const es = new EventSource(`/api/bulletins/${bulletinId}/events`);

    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'presence_snapshot') {
          setPresenceMap(msg.presence ?? {});
        } else if (msg.type === 'comment_updated') {
          setCommentsMap((prev) => ({
            ...prev,
            [msg.widgetId]: msg.content ?? '',
          }));
        } else if (msg.type === 'presence_updated') {
          setPresenceMap((prev) => {
            const next = { ...prev };
            if (msg.active) {
              next[msg.widgetId] = msg.teamName
                ? `${msg.authorName} (${msg.teamName})`
                : msg.authorName;
            } else {
              delete next[msg.widgetId];
            }
            return next;
          });
        }
      } catch {
        // Ignora mensagens malformadas
      }
    };

    return () => {
      es.close();
    };
  }, [bulletinId]);

  const handleCommentChange = (widgetId: string, value: string) => {
    setCommentsMap((prev) => ({ ...prev, [widgetId]: value }));

    if (saveTimersRef.current[widgetId]) {
      clearTimeout(saveTimersRef.current[widgetId]);
    }
    saveTimersRef.current[widgetId] = setTimeout(() => {
      fetch(`/api/bulletins/${bulletinId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          widgetId,
          content: value,
          authorName,
          teamName,
        }),
      }).catch(() => {});
    }, 350);
  };

  const sendPresence = (widgetId: string, active: boolean) => {
    fetch(`/api/bulletins/${bulletinId}/comments`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        widgetId,
        authorName,
        teamName,
        active,
      }),
    }).catch(() => {});
  };

  const handleExcelUpload = async (file: File) => {
    if (!bulletinId) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('orientation', sheetOrientation);
      const res = await fetch(`/api/bulletins/${bulletinId}`, {
        method: 'PATCH',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao processar planilha');
      setReport(json.validationReport ?? null);
      await loadBulletin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no upload');
    } finally {
      setUploading(false);
    }
  };

  const handleStatusChange = async (status: 'DRAFT' | 'IN_REVIEW' | 'FINALIZED') => {
    if (!bulletinId) return;
    await fetch(`/api/bulletins/${bulletinId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    setBulletin((prev) => (prev ? { ...prev, status } : prev));
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 text-slate-600 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        Carregando Boletim...
      </div>
    );
  }

  if (error || !bulletin) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 text-red-600 text-sm">
        {error ?? 'Boletim não encontrado'}
      </div>
    );
  }

  const pages = bulletin.templateSnapshot.pages ?? [];
  const pageSize = bulletin.templateSnapshot.pageSize ?? bulletin.template.pageSize ?? 'A4_LANDSCAPE';
  const theme = bulletin.templateSnapshot.theme ?? DEFAULT_THEME;
  const dims = PAGE_DIMENSIONS[pageSize];
  const currentPage = pages[activePageIdx] ?? pages[0];

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1.5 rounded-md hover:bg-slate-100"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar
          </Link>
          <div>
            <h1 className="text-sm font-bold text-slate-900">{bulletin.title}</h1>
            <p className="text-[11px] text-slate-500">
              {bulletin.template.name} {bulletin.periodLabel ? `• ${bulletin.periodLabel}` : ''}
            </p>
          </div>
        </div>

        {/* Identificação simples (sem login na V1) */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
          <Users className="w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            value={authorName}
            onChange={(e) => {
              setAuthorName(e.target.value);
              localStorage.setItem('bs_author_name', e.target.value);
            }}
            placeholder="Seu nome"
            className="text-xs bg-transparent w-24 outline-none font-medium text-slate-800"
          />
          <span className="text-slate-300">|</span>
          <input
            type="text"
            value={teamName}
            onChange={(e) => {
              setTeamName(e.target.value);
              localStorage.setItem('bs_team_name', e.target.value);
            }}
            placeholder="Equipe"
            className="text-xs bg-transparent w-28 outline-none text-slate-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={bulletin.status}
            onChange={(e) =>
              handleStatusChange(e.target.value as 'DRAFT' | 'IN_REVIEW' | 'FINALIZED')
            }
            className="text-xs font-medium border border-slate-200 rounded-md px-2.5 py-1.5 bg-white"
          >
            <option value="DRAFT">Rascunho</option>
            <option value="IN_REVIEW">Em Revisão</option>
            <option value="FINALIZED">Finalizado</option>
          </select>

          <select
            value={sheetOrientation}
            onChange={(e) =>
              setSheetOrientation(e.target.value as 'vertical' | 'horizontal')
            }
            title="Layout da planilha para interpretação e download"
            className="text-xs border border-slate-200 rounded-md px-2 py-1.5 bg-white text-slate-700"
          >
            <option value="vertical">Planilha: Vertical (ao lado)</option>
            <option value="horizontal">Planilha: Horizontal (abaixo)</option>
          </select>

          <a
            href={`/api/templates/${bulletin.template.id}/excel?orientation=${sheetOrientation}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-md"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Baixar Template .xlsx
          </a>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleExcelUpload(f);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-md"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            Subir Planilha (.xlsx / .csv)
          </button>

          <a
            href={`/api/bulletins/${bulletin.id}/pdf`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-md"
          >
            <Printer className="w-3.5 h-3.5" />
            Exportar PDF
          </a>
        </div>
      </header>

      {report && (
        <div className="mx-auto mt-4 w-full max-w-5xl px-4">
          <div className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between text-xs shadow-xs">
            <div className="flex items-center gap-2">
              {report.missingKeys.length === 0 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              )}
              <span className="font-semibold text-slate-800">
                Planilha processada: {report.filledCount}/{report.totalMarkers} marcadores preenchidos
              </span>
              {report.missingKeys.length > 0 && (
                <span className="text-slate-500">
                  (Faltantes: {report.missingKeys.slice(0, 5).join(', ')}
                  {report.missingKeys.length > 5 ? '...' : ''})
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setReport(null)}
              className="text-slate-400 hover:text-slate-700"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* Navegador de páginas */}
      {pages.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-4">
          {pages.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePageIdx(idx)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                idx === activePageIdx
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {idx + 1}. {p.title}
            </button>
          ))}
        </div>
      )}

      {/* Folha do boletim */}
      <div className="flex-1 overflow-auto p-6 flex justify-center items-start">
        {currentPage && (
          <div
            style={{
              width: dims.width,
              height: dims.height,
              backgroundColor: currentPage.backgroundColor || '#FFFFFF',
            }}
            className="relative shadow-lg border border-slate-300 shrink-0 overflow-hidden"
          >
            {currentPage.widgets.map((widget) => (
              <div
                key={widget.id}
                style={{
                  position: 'absolute',
                  left: widget.x,
                  top: widget.y,
                  width: widget.width,
                  height: widget.height,
                  zIndex: widget.zIndex,
                }}
              >
                <WidgetRenderer
                  widget={widget}
                  data={bulletin.data}
                  theme={theme}
                  mode="review"
                  pageMarkerPrefix={currentPage.markerPrefix}
                  commentText={commentsMap[widget.id] ?? ''}
                  editingBy={presenceMap[widget.id]}
                  onCommentChange={(val) => handleCommentChange(widget.id, val)}
                  onCommentFocus={() => sendPresence(widget.id, true)}
                  onCommentBlur={() => sendPresence(widget.id, false)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
