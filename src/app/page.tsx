'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Copy,
  FileSpreadsheet,
  FileText,
  LayoutTemplate,
  MessageSquare,
  Pencil,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { PAGE_DIMENSIONS, type PageSize } from '@/types/bulletin';

interface TemplateItem {
  id: string;
  name: string;
  description: string;
  pageSize: PageSize | string;
  pagesJson: string;
  updatedAt: string;
  _count?: {
    bulletins: number;
  };
}

interface BulletinItem {
  id: string;
  title: string;
  periodLabel: string;
  status: 'DRAFT' | 'IN_REVIEW' | 'FINALIZED' | string;
  updatedAt: string;
  template: {
    id: string;
    name: string;
    pageSize: string;
  };
  _count?: {
    comments: number;
  };
}

const STATUS_META: Record<string, { label: string; className: string }> = {
  DRAFT: {
    label: 'Rascunho',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  IN_REVIEW: {
    label: 'Em Revisão',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  FINALIZED: {
    label: 'Finalizado',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

function formatDatePt(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

function countPages(pagesJson: string): number {
  try {
    const parsed = JSON.parse(pagesJson);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export default function HomePage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [bulletins, setBulletins] = useState<BulletinItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyTemplateId, setBusyTemplateId] = useState<string | null>(null);
  const [busyBulletinId, setBusyBulletinId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [tplRes, bulRes] = await Promise.all([
        fetch('/api/templates', { cache: 'no-store' }),
        fetch('/api/bulletins', { cache: 'no-store' }),
      ]);

      if (!tplRes.ok || !bulRes.ok) {
        throw new Error('Falha ao carregar dados do servidor.');
      }

      const [tplData, bulData] = await Promise.all([
        tplRes.json(),
        bulRes.json(),
      ]);

      setTemplates(Array.isArray(tplData) ? tplData : []);
      setBulletins(Array.isArray(bulData) ? bulData : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro inesperado ao carregar dados.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreateBlankTemplate() {
    if (creating) return;
    setCreating(true);
    setError(null);

    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Novo Template ${templates.length + 1}`,
        }),
      });

      if (!res.ok) {
        throw new Error('Não foi possível criar o template.');
      }

      const created: TemplateItem = await res.json();
      setTemplates((prev) => [created, ...prev]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao criar template em branco.'
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleDuplicateTemplate(templateId: string) {
    if (busyTemplateId) return;
    setBusyTemplateId(templateId);
    setError(null);
    try {
      const res = await fetch(`/api/templates/${templateId}/duplicate`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Não foi possível duplicar o template.');
      const duplicated: TemplateItem = await res.json();
      setTemplates((prev) => [duplicated, ...prev]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao duplicar template.'
      );
    } finally {
      setBusyTemplateId(null);
    }
  }

  async function handleDeleteTemplate(template: TemplateItem) {
    if (busyTemplateId) return;
    const bulletinsCount = template._count?.bulletins ?? 0;
    const msg =
      bulletinsCount > 0
        ? `Excluir o template "${template.name}"? Isso também removerá ${bulletinsCount} boletim(ns) vinculado(s).`
        : `Excluir o template "${template.name}"?`;
    if (!window.confirm(msg)) return;

    setBusyTemplateId(template.id);
    setError(null);
    try {
      const res = await fetch(`/api/templates/${template.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Não foi possível excluir o template.');
      setTemplates((prev) => prev.filter((t) => t.id !== template.id));
      if (bulletinsCount > 0) {
        void loadData();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao excluir template.'
      );
    } finally {
      setBusyTemplateId(null);
    }
  }

  async function handleDuplicateBulletin(bulletinId: string) {
    if (busyBulletinId) return;
    setBusyBulletinId(bulletinId);
    setError(null);
    try {
      const res = await fetch(`/api/bulletins/${bulletinId}/duplicate`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Não foi possível duplicar o boletim.');
      const duplicated: BulletinItem = await res.json();
      setBulletins((prev) => [duplicated, ...prev]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao duplicar boletim.'
      );
    } finally {
      setBusyBulletinId(null);
    }
  }

  async function handleDeleteBulletin(bulletin: BulletinItem) {
    if (busyBulletinId) return;
    if (!window.confirm(`Excluir o boletim "${bulletin.title}"?`)) return;

    setBusyBulletinId(bulletin.id);
    setError(null);
    try {
      const res = await fetch(`/api/bulletins/${bulletin.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Não foi possível excluir o boletim.');
      setBulletins((prev) => prev.filter((b) => b.id !== bulletin.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao excluir boletim.'
      );
    } finally {
      setBusyBulletinId(null);
    }
  }

  async function handleGenerateBulletin(template: TemplateItem) {
    if (busyTemplateId) return;
    setBusyTemplateId(template.id);
    setError(null);
    try {
      const res = await fetch('/api/bulletins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId: template.id,
          title: `${template.name} — Nova Edição`,
        }),
      });
      if (!res.ok) throw new Error('Não foi possível gerar o boletim.');
      const created: { id: string } = await res.json();
      router.push(`/bulletins/${created.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao gerar boletim.'
      );
      setBusyTemplateId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <LayoutTemplate className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Bulletin Studio
              </h1>
              <p className="text-sm text-slate-500">
                Crie templates visuais, exporte planilhas .xlsx e gere boletins revisáveis
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/docs"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
            >
              <BookOpen className="h-4 w-4 text-blue-600" />
              Documentação
            </Link>

            <button
              type="button"
              onClick={handleCreateBlankTemplate}
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Novo Template em Branco
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-6 py-8">
        {error && (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Templates Section */}
        <section aria-labelledby="templates-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2
                id="templates-heading"
                className="text-lg font-semibold text-slate-900"
              >
                Templates
              </h2>
              <p className="text-sm text-slate-500">
                Estruturas reutilizáveis com páginas, widgets e marcadores de dados
              </p>
            </div>
            <span className="rounded-full bg-slate-200/70 px-3 py-1 text-xs font-medium text-slate-700">
              {templates.length} {templates.length === 1 ? 'template' : 'templates'}
            </span>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                />
              ))}
            </div>
          ) : templates.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <LayoutTemplate className="mb-3 h-10 w-10 text-slate-400" />
              <h3 className="text-base font-medium text-slate-900">
                Nenhum template criado ainda
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Comece criando um template em branco para configurar suas páginas e baixar a planilha de dados.
              </p>
              <button
                type="button"
                onClick={handleCreateBlankTemplate}
                disabled={creating}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Novo Template em Branco
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((template) => {
                const pageDim =
                  PAGE_DIMENSIONS[template.pageSize as PageSize]?.label ??
                  template.pageSize;
                const pagesCount = countPages(template.pagesJson);

                return (
                  <article
                    key={template.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-sm"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="line-clamp-1 text-base font-semibold text-slate-900">
                          {template.name}
                        </h3>
                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                          {pagesCount} {pagesCount === 1 ? 'página' : 'páginas'}
                        </span>
                      </div>

                      <p className="line-clamp-2 min-h-10 text-sm text-slate-500">
                        {template.description || 'Sem descrição adicionada.'}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                        <span>{pageDim}</span>
                        <span>•</span>
                        <span>Atualizado em {formatDatePt(template.updatedAt)}</span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                      <Link
                        href={`/templates/${template.id}/edit`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </Link>

                      <a
                        href={`/api/templates/${template.id}/excel`}
                        download
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                        .xlsx
                      </a>

                      <button
                        type="button"
                        onClick={() => handleDuplicateTemplate(template.id)}
                        disabled={busyTemplateId === template.id}
                        title="Duplicar template"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Duplicar
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteTemplate(template)}
                        disabled={busyTemplateId === template.id}
                        title="Excluir template"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-red-600 transition hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleGenerateBulletin(template)}
                        disabled={busyTemplateId === template.id}
                        className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Gerar Boletim
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Bulletins Section */}
        <section aria-labelledby="bulletins-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2
                id="bulletins-heading"
                className="text-lg font-semibold text-slate-900"
              >
                Boletins
              </h2>
              <p className="text-sm text-slate-500">
                Edições geradas a partir de templates com dados importados e revisão colaborativa
              </p>
            </div>
            <span className="rounded-full bg-slate-200/70 px-3 py-1 text-xs font-medium text-slate-700">
              {bulletins.length} {bulletins.length === 1 ? 'boletim' : 'boletins'}
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : bulletins.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
              <FileText className="mb-3 h-9 w-9 text-slate-400" />
              <h3 className="text-base font-medium text-slate-900">
                Nenhum boletim gerado ainda
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Escolha um template acima e clique em &ldquo;Gerar Boletim&rdquo; para importar os dados da planilha.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <ul className="divide-y divide-slate-100">
                {bulletins.map((bulletin) => {
                  const statusInfo = STATUS_META[bulletin.status] ?? {
                    label: bulletin.status,
                    className: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                  const commentsCount = bulletin._count?.comments ?? 0;

                  return (
                    <li
                      key={bulletin.id}
                      className="flex flex-col gap-4 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="truncate text-sm font-semibold text-slate-900">
                            {bulletin.title}
                          </h3>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusInfo.className}`}
                          >
                            {statusInfo.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span>Template: {bulletin.template?.name}</span>
                          {bulletin.periodLabel && (
                            <>
                              <span>•</span>
                              <span>Período: {bulletin.periodLabel}</span>
                            </>
                          )}
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                            {commentsCount}{' '}
                            {commentsCount === 1 ? 'comentário' : 'comentários'}
                          </span>
                          <span>•</span>
                          <span>Atualizado em {formatDatePt(bulletin.updatedAt)}</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Link
                          href={`/bulletins/${bulletin.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Abrir Revisão
                        </Link>

                        <a
                          href={`/api/bulletins/${bulletin.id}/pdf`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Exportar PDF
                        </a>

                        <button
                          type="button"
                          onClick={() => handleDuplicateBulletin(bulletin.id)}
                          disabled={busyBulletinId === bulletin.id}
                          title="Duplicar boletim"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Duplicar
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteBulletin(bulletin)}
                          disabled={busyBulletinId === bulletin.id}
                          title="Excluir boletim"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-red-600 transition hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
