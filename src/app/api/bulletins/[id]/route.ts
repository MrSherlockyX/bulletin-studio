import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseBulletinFile } from '@/lib/excel/dataParser';
import type { BulletinPage, ValidationReport } from '@/types/bulletin';

const VALID_STATUSES = ['DRAFT', 'IN_REVIEW', 'FINALIZED'] as const;

function safeParseJson<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const bulletin = await prisma.bulletin.findUnique({
      where: { id },
      include: {
        template: {
          select: {
            id: true,
            name: true,
            pageSize: true,
          },
        },
        comments: {
          orderBy: { updatedAt: 'desc' },
        },
      },
    });

    if (!bulletin) {
      return NextResponse.json(
        { error: 'Boletim não encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ...bulletin,
      templateSnapshot: safeParseJson(bulletin.templateSnapshotJson, {}),
      data: safeParseJson(bulletin.dataJson, {}),
    });
  } catch (error) {
    console.error('Erro ao buscar boletim:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar boletim' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.bulletin.findUnique({
      where: { id },
      include: { template: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Boletim não encontrado' },
        { status: 404 }
      );
    }

    const contentType = req.headers.get('content-type') || '';
    const updateData: {
      title?: string;
      periodLabel?: string;
      status?: string;
      dataJson?: string;
    } = {};
    let validationReport: ValidationReport | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const title = formData.get('title');
      const periodLabel = formData.get('periodLabel');
      const status = formData.get('status');
      const file = formData.get('file');

      if (typeof title === 'string' && title.trim()) {
        updateData.title = title.trim();
      }
      if (typeof periodLabel === 'string') {
        updateData.periodLabel = periodLabel.trim();
      }
      if (typeof status === 'string' && status.trim()) {
        if (!VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
          return NextResponse.json(
            { error: 'Status inválido' },
            { status: 400 }
          );
        }
        updateData.status = status;
      }

      if (file instanceof File && file.size > 0) {
        const snapshot = safeParseJson<{ pages?: BulletinPage[] }>(
          existing.templateSnapshotJson,
          {}
        );
        const pages = Array.isArray(snapshot.pages)
          ? snapshot.pages
          : safeParseJson<BulletinPage[]>(existing.template.pagesJson, []);

        const orientation =
          formData.get('orientation') === 'horizontal' ? 'horizontal' : 'vertical';
        const arrayBuffer = await file.arrayBuffer();
        const { data, report } = await parseBulletinFile(
          arrayBuffer,
          file.name,
          pages,
          orientation
        );
        updateData.dataJson = JSON.stringify(data);
        validationReport = report;
      }
    } else {
      const body = await req.json();
      if (typeof body.title === 'string' && body.title.trim()) {
        updateData.title = body.title.trim();
      }
      if (typeof body.periodLabel === 'string') {
        updateData.periodLabel = body.periodLabel.trim();
      }
      if (typeof body.status === 'string') {
        if (!VALID_STATUSES.includes(body.status as (typeof VALID_STATUSES)[number])) {
          return NextResponse.json(
            { error: 'Status inválido' },
            { status: 400 }
          );
        }
        updateData.status = body.status;
      }
      if (body.dataJson !== undefined) {
        updateData.dataJson =
          typeof body.dataJson === 'string'
            ? body.dataJson
            : JSON.stringify(body.dataJson);
      }
    }

    const updated = await prisma.bulletin.update({
      where: { id },
      data: updateData,
      include: {
        template: {
          select: {
            id: true,
            name: true,
            pageSize: true,
          },
        },
        comments: {
          orderBy: { updatedAt: 'desc' },
        },
      },
    });

    return NextResponse.json({
      ...updated,
      templateSnapshot: safeParseJson(updated.templateSnapshotJson, {}),
      data: safeParseJson(updated.dataJson, {}),
      validationReport,
    });
  } catch (error) {
    console.error('Erro ao atualizar boletim:', error);
    return NextResponse.json(
      { error: 'Erro ao atualizar boletim' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.bulletin.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Boletim não encontrado' },
        { status: 404 }
      );
    }

    await prisma.bulletin.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Erro ao remover boletim:', error);
    return NextResponse.json(
      { error: 'Erro ao remover boletim' },
      { status: 500 }
    );
  }
}
