import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  generateTemplateCsv,
  generateTemplateWorkbook,
} from '@/lib/excel/templateGenerator';
import type { BulletinPage } from '@/types/bulletin';

function sanitizeFilename(name: string): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return normalized || 'template';
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const format = req.nextUrl.searchParams.get('format')?.toLowerCase() === 'csv'
      ? 'csv'
      : 'xlsx';
    const orientation =
      req.nextUrl.searchParams.get('orientation')?.toLowerCase() === 'horizontal'
        ? 'horizontal'
        : 'vertical';

    const template = await prisma.template.findUnique({ where: { id } });

    if (!template) {
      return NextResponse.json(
        { error: 'Template não encontrado' },
        { status: 404 }
      );
    }

    let pages: BulletinPage[] = [];
    try {
      const parsed = JSON.parse(template.pagesJson);
      if (Array.isArray(parsed)) pages = parsed;
    } catch {
      pages = [];
    }

    const baseName = sanitizeFilename(template.name);

    if (format === 'csv') {
      const csv = generateTemplateCsv(template.name, pages, orientation);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${baseName}-dados.csv"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    const buffer = await generateTemplateWorkbook(template.name, pages, orientation);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${baseName}-dados.xlsx"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Erro ao gerar planilha do template:', error);
    return NextResponse.json(
      { error: 'Erro ao gerar planilha' },
      { status: 500 }
    );
  }
}
