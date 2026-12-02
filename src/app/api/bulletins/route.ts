import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parseBulletinFile } from '@/lib/excel/dataParser';
import { stripEditorOnlyFieldsFromPages } from '@/lib/maps/geoParser';
import {
  DEFAULT_THEME,
  type BulletinPage,
  type BulletinTheme,
  type ValidationReport,
} from '@/types/bulletin';

function safeParsePages(json: string): BulletinPage[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // fallback
  }
  return [];
}

function safeParseTheme(json: string): BulletinTheme {
  try {
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed === 'object') {
      return { ...DEFAULT_THEME, ...parsed };
    }
  } catch {
    // fallback
  }
  return DEFAULT_THEME;
}

export async function GET() {
  try {
    const bulletins = await prisma.bulletin.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        template: {
          select: {
            id: true,
            name: true,
            pageSize: true,
          },
        },
        _count: {
          select: { comments: true },
        },
      },
    });

    return NextResponse.json(bulletins);
  } catch (error) {
    console.error('Erro ao listar boletins:', error);
    return NextResponse.json(
      { error: 'Erro ao listar boletins' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';

    let templateId = '';
    let title = '';
    let periodLabel = '';
    let file: File | null = null;
    let orientation: 'vertical' | 'horizontal' = 'vertical';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      templateId = String(formData.get('templateId') || '').trim();
      title = String(formData.get('title') || '').trim();
      periodLabel = String(formData.get('periodLabel') || '').trim();
      orientation =
        formData.get('orientation') === 'horizontal' ? 'horizontal' : 'vertical';
      const maybeFile = formData.get('file');
      if (maybeFile instanceof File && maybeFile.size > 0) {
        file = maybeFile;
      }
    } else {
      const body = await req.json().catch(() => ({}));
      templateId = typeof body?.templateId === 'string' ? body.templateId.trim() : '';
      title = typeof body?.title === 'string' ? body.title.trim() : '';
      periodLabel = typeof body?.periodLabel === 'string' ? body.periodLabel.trim() : '';
    }

    if (!templateId) {
      return NextResponse.json(
        { error: 'templateId é obrigatório' },
        { status: 400 }
      );
    }

    const template = await prisma.template.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      return NextResponse.json(
        { error: 'Template não encontrado' },
        { status: 404 }
      );
    }

    const pages = safeParsePages(template.pagesJson);
    const theme = safeParseTheme(template.themeJson);

    const templateSnapshotJson = JSON.stringify({
      id: template.id,
      name: template.name,
      pageSize: template.pageSize,
      theme,
      pages: stripEditorOnlyFieldsFromPages(pages),
    });

    let dataJson = '{}';
    let validationReport: ValidationReport | null = null;

    if (file) {
      const arrayBuffer = await file.arrayBuffer();
      const { data, report } = await parseBulletinFile(
        arrayBuffer,
        file.name,
        pages,
        orientation
      );
      dataJson = JSON.stringify(data);
      validationReport = report;
    }

    const bulletin = await prisma.bulletin.create({
      data: {
        title: title || `${template.name} — Boletim`,
        periodLabel,
        status: 'DRAFT',
        templateId: template.id,
        templateSnapshotJson,
        dataJson,
      },
      include: {
        template: {
          select: {
            id: true,
            name: true,
            pageSize: true,
          },
        },
        _count: {
          select: { comments: true },
        },
      },
    });

    return NextResponse.json(
      {
        ...bulletin,
        validationReport,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Erro ao criar boletim:', error);
    return NextResponse.json(
      { error: 'Erro ao criar boletim' },
      { status: 500 }
    );
  }
}
