import ExcelJS from 'exceljs';
import type { BulletinPage } from '@/types/bulletin';
import {
  extractInlineMarkers,
  resolveMarkerKey,
} from '@/lib/markers/resolveMarker';

function collectTemplateMarkers(pages: BulletinPage[]): string[] {
  const markers: string[] = [];
  const seen = new Set<string>();

  const pushMarker = (key?: string) => {
    if (!key || seen.has(key)) return;
    seen.add(key);
    markers.push(key);
  };

  for (const page of pages) {
    for (const widget of page.widgets) {
      const markerKey = resolveMarkerKey(widget.markerKey, page.markerPrefix);

      if (
        widget.type === 'kpi' ||
        widget.type === 'txt' ||
        widget.type === 'fmt' ||
        widget.type === 'range_txt'
      ) {
        pushMarker(markerKey);
        if (widget.type === 'txt') {
          for (const inlineKey of extractInlineMarkers(
            widget.config.staticText,
            page.markerPrefix
          )) {
            pushMarker(inlineKey);
          }
        }
      } else if (widget.type === 'var') {
        pushMarker(resolveMarkerKey(widget.config.compareKeyA, page.markerPrefix));
        pushMarker(resolveMarkerKey(widget.config.compareKeyB, page.markerPrefix));
      } else if (
        widget.type === 'bar' ||
        widget.type === 'stack' ||
        widget.type === 'pie'
      ) {
        for (const s of widget.config.series ?? []) {
          const itemMarker = resolveMarkerKey(s.markerKey, page.markerPrefix);
          if (itemMarker) {
            pushMarker(itemMarker);
          } else if (markerKey) {
            pushMarker(`${markerKey}.${s.key}`);
          }
        }
      } else if (widget.type === 'table') {
        if (!markerKey) continue;
        const cols = widget.config.columns ?? [];
        const maxRows = widget.config.maxRows ?? 5;
        for (let r = 1; r <= maxRows; r++) {
          for (const col of cols) {
            pushMarker(`${markerKey}.${r}.${col.key}`);
          }
        }
      } else if (widget.type === 'map') {
        if (!markerKey) continue;
        for (const region of widget.config.regions ?? []) {
          pushMarker(`${markerKey}:${region}`);
        }
      }
    }
  }

  return markers;
}

export async function generateTemplateWorkbook(
  templateName: string,
  pages: BulletinPage[],
  orientation: 'vertical' | 'horizontal' = 'vertical'
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Bulletin Studio';
  workbook.created = new Date();
  workbook.title = `${templateName} — Planilha Template`;

  const markers = collectTemplateMarkers(pages);
  const sheet = workbook.addWorksheet('Dados', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  if (orientation === 'horizontal') {
    sheet.columns = markers.map((m) => ({
      header: m,
      key: m,
      width: Math.max(18, Math.min(40, m.length + 4)),
    }));
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF0F172A' },
      };
      cell.font = {
        color: { argb: 'FFFFFFFF' },
        bold: true,
        size: 11,
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
    });
    headerRow.height = 24;
    sheet.addRow(markers.map(() => ''));
  } else {
    sheet.columns = [
      { header: 'Marcador', key: 'key', width: 38 },
      { header: 'Valor', key: 'value', width: 26 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF0F172A' },
      };
      cell.font = {
        color: { argb: 'FFFFFFFF' },
        bold: true,
        size: 11,
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };
    });
    headerRow.height = 24;

    for (const key of markers) {
      sheet.addRow({ key, value: '' });
    }
  }

  const arrayBuf = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuf);
}

function csvEscape(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function generateTemplateCsv(
  _templateName: string,
  pages: BulletinPage[],
  orientation: 'vertical' | 'horizontal' = 'vertical'
): string {
  const markers = collectTemplateMarkers(pages);
  if (orientation === 'horizontal') {
    const header = markers.map(csvEscape).join(',');
    const emptyRow = markers.map(() => '').join(',');
    return '\uFEFF' + [header, emptyRow].join('\r\n');
  }
  const lines: string[] = ['Marcador,Valor'];
  for (const key of markers) {
    lines.push([key, ''].map(csvEscape).join(','));
  }
  return '\uFEFF' + lines.join('\r\n');
}
