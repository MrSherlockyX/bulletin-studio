'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { EditorToolbar } from '@/components/editor/EditorToolbar';
import { ModulePalette } from '@/components/editor/ModulePalette';
import { CanvasStage } from '@/components/editor/CanvasStage';
import { InspectorPanel } from '@/components/editor/InspectorPanel';

export default function TemplateEditorPage() {
  const params = useParams<{ id: string }>();
  const templateId = params?.id;
  const { loadTemplate, markClean, isDirty, templateName, pageSize, theme, pages } =
    useEditorStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!templateId) return;
    let active = true;
    setLoading(true);
    fetch(`/api/templates/${templateId}`)
      .then((res) => {
        if (!res.ok) throw new Error('Template não encontrado');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        loadTemplate({
          templateId: data.id,
          templateName: data.name,
          pageSize: data.pageSize,
          theme: data.theme,
          pages: data.pages,
        });
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Erro ao carregar');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [templateId, loadTemplate]);

  const handleSave = useCallback(async () => {
    if (!templateId) return;
    setSaving(true);
    setSavedAt(null);
    try {
      const res = await fetch(`/api/templates/${templateId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: templateName,
          pageSize,
          theme,
          pages,
        }),
      });
      if (!res.ok) throw new Error('Falha ao salvar');
      markClean();
      setSavedAt(new Date().toLocaleTimeString('pt-BR'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  }, [templateId, templateName, pageSize, theme, pages, markClean]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 text-slate-600 gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        Carregando Editor Visual...
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 text-red-600 text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50">
      <EditorToolbar saving={saving} savedAt={savedAt} onSave={handleSave} />
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <ModulePalette />
        <CanvasStage />
        <InspectorPanel />
      </div>
    </div>
  );
}
