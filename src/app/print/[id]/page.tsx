import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_THEME,
  PAGE_DIMENSIONS,
  type BulletinDataMap,
  type BulletinPage,
  type BulletinTheme,
  type PageSize,
} from '@/types/bulletin';
import { WidgetRenderer } from '@/components/widgets/WidgetRenderer';

export const dynamic = 'force-dynamic';

export default async function BulletinPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const bulletin = await prisma.bulletin.findUnique({
    where: { id },
    include: {
      template: true,
      comments: true,
    },
  });

  if (!bulletin) {
    notFound();
  }

  let snapshot: {
    pageSize?: PageSize;
    theme?: BulletinTheme;
    pages?: BulletinPage[];
  } = {};
  try {
    snapshot = JSON.parse(bulletin.templateSnapshotJson);
  } catch {
    snapshot = {};
  }

  let data: BulletinDataMap = {};
  try {
    data = JSON.parse(bulletin.dataJson);
  } catch {
    data = {};
  }

  const pages = snapshot.pages ?? [];
  const pageSize: PageSize =
    snapshot.pageSize ?? (bulletin.template.pageSize as PageSize) ?? 'A4_LANDSCAPE';
  const theme = snapshot.theme ?? DEFAULT_THEME;
  const dims = PAGE_DIMENSIONS[pageSize] ?? PAGE_DIMENSIONS.A4_LANDSCAPE;

  const commentsMap: Record<string, string> = {};
  for (const c of bulletin.comments) {
    commentsMap[c.widgetId] = c.content;
  }

  return (
    <div className="bg-white min-h-screen">
      <style>{`
        @page {
          size: ${dims.width}px ${dims.height}px;
          margin: 0;
        }
        @media print {
          body {
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .print-page {
            page-break-after: always;
            break-after: page;
          }
          .print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }
        }
      `}</style>

      {pages.map((page) => (
        <section
          key={page.id}
          className="print-page relative overflow-hidden"
          style={{
            width: `${dims.width}px`,
            height: `${dims.height}px`,
            backgroundColor: page.backgroundColor || '#FFFFFF',
          }}
        >
          {page.widgets.map((widget) => (
            <div
              key={widget.id}
              style={{
                position: 'absolute',
                left: widget.x,
                top: widget.y,
                width: widget.width,
                height: widget.height,
                zIndex: widget.zIndex,
              }}
            >
              <WidgetRenderer
                widget={widget}
                data={data}
                theme={theme}
                mode="print"
                pageMarkerPrefix={page.markerPrefix}
                commentText={commentsMap[widget.id] ?? ''}
              />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
