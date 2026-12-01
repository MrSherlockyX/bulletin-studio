import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { publishBulletinEvent } from '@/lib/realtime/commentHub';

const CommentSchema = z.object({
  widgetId: z.string().min(1),
  content: z.string(),
  authorName: z.string().min(1).max(80).default('Equipe'),
  teamName: z.string().max(80).default(''),
});

const PresenceSchema = z.object({
  widgetId: z.string().min(1),
  authorName: z.string().min(1).max(80).default('Equipe'),
  teamName: z.string().max(80).default(''),
  active: z.boolean(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: bulletinId } = await context.params;
  const body = await req.json();
  const parsed = CommentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 });
  }

  const { widgetId, content, authorName, teamName } = parsed.data;

  const saved = await prisma.bulletinComment.upsert({
    where: {
      bulletinId_widgetId: { bulletinId, widgetId },
    },
    create: {
      bulletinId,
      widgetId,
      content,
      authorName,
      teamName,
    },
    update: {
      content,
      authorName,
      teamName,
    },
  });

  publishBulletinEvent({
    type: 'comment_updated',
    bulletinId,
    widgetId,
    content: saved.content,
    authorName: saved.authorName,
    teamName: saved.teamName,
    updatedAt: saved.updatedAt.toISOString(),
  });

  return NextResponse.json(saved);
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: bulletinId } = await context.params;
  const body = await req.json();
  const parsed = PresenceSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'Presença inválida' }, { status: 400 });
  }

  publishBulletinEvent({
    type: 'presence_updated',
    bulletinId,
    widgetId: parsed.data.widgetId,
    authorName: parsed.data.authorName,
    teamName: parsed.data.teamName,
    active: parsed.data.active,
    updatedAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true });
}
