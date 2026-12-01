import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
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

    const duplicated = await prisma.template.create({
      data: {
        name: `${existing.name} (Cópia)`,
        description: existing.description,
        pageSize: existing.pageSize,
        themeJson: existing.themeJson,
        pagesJson: existing.pagesJson,
      },
      include: {
        _count: {
          select: { bulletins: true },
        },
      },
    });

    return NextResponse.json(duplicated, { status: 201 });
  } catch (error) {
    console.error('Erro ao duplicar template:', error);
    return NextResponse.json(
      { error: 'Erro ao duplicar template' },
      { status: 500 }
    );
  }
}
