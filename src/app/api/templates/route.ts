import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DEFAULT_THEME, type BulletinPage, type PageSize } from '@/types/bulletin';

const VALID_PAGE_SIZES: PageSize[] = ['A4_LANDSCAPE', 'A4_PORTRAIT', 'SLIDE_16_9'];

export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: { bulletins: true },
        },
      },
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error('Erro ao listar templates:', error);
    return NextResponse.json(
      { error: 'Erro ao listar templates' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const name =
      typeof body?.name === 'string' && body.name.trim()
        ? body.name.trim()
        : 'Novo Template';
    const description =
      typeof body?.description === 'string' ? body.description.trim() : '';
    const pageSize: PageSize = VALID_PAGE_SIZES.includes(body?.pageSize)
      ? body.pageSize
      : 'A4_LANDSCAPE';

    const initialPages: BulletinPage[] = [
      {
        id: crypto.randomUUID(),
        title: 'Página 1',
        order: 0,
        backgroundColor: '#FFFFFF',
        widgets: [],
      },
    ];

    const template = await prisma.template.create({
      data: {
        name,
        description,
        pageSize,
        themeJson: JSON.stringify(DEFAULT_THEME),
        pagesJson: JSON.stringify(initialPages),
      },
      include: {
        _count: {
          select: { bulletins: true },
        },
      },
    });

    return NextResponse.json(template, { status: 201 });
  } catch (error) {
    console.error('Erro ao criar template:', error);
    return NextResponse.json(
      { error: 'Erro ao criar template' },
      { status: 500 }
    );
  }
}
