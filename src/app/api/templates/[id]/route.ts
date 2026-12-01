import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_THEME,
  type BulletinPage,
  type BulletinTheme,
  type PageSize,
} from '@/types/bulletin';

const VALID_PAGE_SIZES: PageSize[] = ['A4_LANDSCAPE', 'A4_PORTRAIT', 'SLIDE_16_9'];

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

function safeParsePages(json: string): BulletinPage[] {
  try {
    const parsed = JSON.parse(json);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // fallback
  }
  return [];
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const template = await prisma.template.findUnique({
      where: { id },
      include: {
        _count: {
          select: { bulletins: true },
        },
      },
    });

    if (!template) {
      return NextResponse.json(
        { error: 'Template não encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ...template,
      theme: safeParseTheme(template.themeJson),
      pages: safeParsePages(template.pagesJson),
    });
  } catch (error) {
    console.error('Erro ao buscar template:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar template' },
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
    const existing = await prisma.template.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Template não encontrado' },
        { status: 404 }
      );
    }

    const body = await req.json();
    const data: {
      name?: string;
      description?: string;
      pageSize?: string;
      themeJson?: string;
      pagesJson?: string;
    } = {};

    if (typeof body.name === 'string') {
      data.name = body.name.trim() || existing.name;
    }
    if (typeof body.description === 'string') {
      data.description = body.description;
    }
    if (typeof body.pageSize === 'string') {
      if (!VALID_PAGE_SIZES.includes(body.pageSize as PageSize)) {
        return NextResponse.json(
          { error: 'pageSize inválido' },
          { status: 400 }
        );
      }
      data.pageSize = body.pageSize;
    }
    if (body.themeJson !== undefined) {
      data.themeJson =
        typeof body.themeJson === 'string'
          ? body.themeJson
          : JSON.stringify(body.themeJson);
    } else if (body.theme !== undefined) {
      data.themeJson = JSON.stringify(body.theme);
    }

    if (body.pagesJson !== undefined) {
      data.pagesJson =
        typeof body.pagesJson === 'string'
          ? body.pagesJson
          : JSON.stringify(body.pagesJson);
    } else if (body.pages !== undefined) {
      data.pagesJson = JSON.stringify(body.pages);
    }

    const updated = await prisma.template.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      ...updated,
      theme: safeParseTheme(updated.themeJson),
      pages: safeParsePages(updated.pagesJson),
    });
  } catch (error) {
    console.error('Erro ao atualizar template:', error);
    return NextResponse.json(
      { error: 'Erro ao atualizar template' },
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
    const existing = await prisma.template.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: 'Template não encontrado' },
        { status: 404 }
      );
    }

    await prisma.template.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Erro ao remover template:', error);
    return NextResponse.json(
      { error: 'Erro ao remover template' },
      { status: 500 }
    );
  }
}
