import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { stripEditorOnlyFieldsFromPages } from '@/lib/maps/geoParser';
import type { BulletinPage } from '@/types/bulletin';

function sanitizeSnapshotJson(rawJson: string): string {
  try {
    const parsed = JSON.parse(rawJson);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.pages)) {
      return JSON.stringify({
        ...parsed,
        pages: stripEditorOnlyFieldsFromPages(parsed.pages as BulletinPage[]),
      });
    }
  } catch {
    // mantém snapshot original em caso de fallback
  }
  return rawJson;
}

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.bulletin.findUnique({
      where: { id },
      include: { comments: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Boletim não encontrado' },
        { status: 404 }
      );
    }

    const duplicated = await prisma.bulletin.create({
      data: {
        title: `${existing.title} (Cópia)`,
        periodLabel: existing.periodLabel,
        status: 'DRAFT',
        templateId: existing.templateId,
        templateSnapshotJson: sanitizeSnapshotJson(existing.templateSnapshotJson),
        dataJson: existing.dataJson,
        comments: existing.comments.length
          ? {
              create: existing.comments.map((c) => ({
                widgetId: c.widgetId,
                authorName: c.authorName,
                teamName: c.teamName,
                authorId: c.authorId,
                content: c.content,
              })),
            }
          : undefined,
      },
      include: {
        template: {
          select: { id: true, name: true, pageSize: true },
        },
        _count: {
          select: { comments: true },
        },
      },
    });

    return NextResponse.json(duplicated, { status: 201 });
  } catch (error) {
    console.error('Erro ao duplicar boletim:', error);
    return NextResponse.json(
      { error: 'Erro ao duplicar boletim' },
      { status: 500 }
    );
  }
}
