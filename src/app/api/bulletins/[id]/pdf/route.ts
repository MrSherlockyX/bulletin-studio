import { NextRequest, NextResponse } from 'next/server';
import { chromium } from 'playwright';
import { prisma } from '@/lib/prisma';
import { PAGE_DIMENSIONS, type PageSize } from '@/types/bulletin';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  const bulletin = await prisma.bulletin.findUnique({
    where: { id },
    include: { template: true },
  });

  if (!bulletin) {
    return NextResponse.json({ error: 'Boletim não encontrado' }, { status: 404 });
  }

  let pageSize: PageSize = (bulletin.template.pageSize as PageSize) || 'A4_LANDSCAPE';
  try {
    const snap = JSON.parse(bulletin.templateSnapshotJson);
    if (snap.pageSize) pageSize = snap.pageSize;
  } catch {
    // fallback
  }

  const dims = PAGE_DIMENSIONS[pageSize] ?? PAGE_DIMENSIONS.A4_LANDSCAPE;
  const origin = req.nextUrl.origin;
  const printUrl = `${origin}/print/${id}`;

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage({
      viewport: { width: dims.width, height: dims.height },
    });

    await page.goto(printUrl, { waitUntil: 'networkidle', timeout: 30000 });

    const pdfBuffer = await page.pdf({
      width: `${dims.width}px`,
      height: `${dims.height}px`,
      printBackground: true,
      margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
    });

    const safeName = bulletin.title
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/^-|-$/g, '');

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeName || 'boletim'}.pdf"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao gerar PDF';
    return NextResponse.json(
      { error: `Falha na exportação PDF: ${message}` },
      { status: 500 }
    );
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
