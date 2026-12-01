import ExcelJS from 'exceljs';
import type {
  BulletinDataMap,
  BulletinPage,
  ValidationIssue,
  ValidationReport,
} from '@/types/bulletin';
import { parseBrazilianNumber } from '@/lib/markers/numberParser';
import {
  extractInlineMarkers,
  resolveMarkerKey,
} from '@/lib/markers/resolveMarker';

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') {
    if ('result' in val && val.result !== undefined) return String(val.result);
    if ('text' in val && val.text !== undefined) return String(val.text);
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText.map((t) => t.text).join('');
    }
  }
  return String(val).trim();
}

function collectKeySets(pages: BulletinPage[]) {
  const chartKeys = new Set<string>();
  const tableKeys = new Set<string>();
  const mapKeys = new Set<string>();
  for (const page of pages) {
    for (const widget of page.widgets) {
      const mk = resolveMarkerKey(widget.markerKey, page.markerPrefix);
      if (!mk) continue;
      if (widget.type === 'bar' || widget.type === 'stack' || widget.type === 'pie') {
        chartKeys.add(mk);
      } else if (widget.type === 'table') {
        tableKeys.add(mk);
      } else if (widget.type === 'map') {
        mapKeys.add(mk);
      }
    }
  }
  return { chartKeys, tableKeys, mapKeys };
}

function assignFlatMarkerValue(
  rawKey: string,
  val: string,
  data: BulletinDataMap,
  chartKeys: Set<string>,
  tableKeys: Set<string>,
  mapKeys: Set<string>,
  tempTables: Record<string, Map<number, Record<string, string | number>>>
) {
  const key = rawKey.replace(/^[\[{]|[\]}]$/g, '').trim();
  if (!key || val === '') return;

  // Map: mapKey:region
  const colonIdx = key.indexOf(':');
  if (colonIdx > 0) {
    const prefix = key.slice(0, colonIdx);
    const region = key.slice(colonIdx + 1);
    if (mapKeys.has(prefix) && region) {
      if (!data[prefix] || typeof data[prefix] !== 'object' || Array.isArray(data[prefix])) {
        data[prefix] = {};
      }
      const parsed = parseBrazilianNumber(val);
      if (parsed !== null) {
        (data[prefix] as Record<string, string | number>)[region] = parsed;
      }
      return;
    }
  }

  // Table: tableKey.rowNum.colKey
  for (const tk of tableKeys) {
    if (key.startsWith(`${tk}.`)) {
      const rest = key.slice(tk.length + 1);
      const dotIdx = rest.indexOf('.');
      if (dotIdx > 0) {
        const rowNum = Number(rest.slice(0, dotIdx));
        const colKey = rest.slice(dotIdx + 1);
        if (!Number.isNaN(rowNum) && colKey) {
          if (!tempTables[tk]) tempTables[tk] = new Map();
          if (!tempTables[tk].has(rowNum)) tempTables[tk].set(rowNum, {});
          tempTables[tk].get(rowNum)![colKey] = val;
          return;
        }
      }
    }
  }

  // Chart: groupKey.seriesKey (também salva data[key] para suportar item.markerKey individual)
  for (const ck of chartKeys) {
    if (key.startsWith(`${ck}.`)) {
      const seriesKey = key.slice(ck.length + 1);
      if (seriesKey) {
        if (!data[ck] || typeof data[ck] !== 'object' || Array.isArray(data[ck])) {
          data[ck] = {};
        }
        const parsed = parseBrazilianNumber(val);
        if (parsed !== null) {
          (data[ck] as Record<string, string | number>)[seriesKey] = parsed;
        }
        data[key] = val;
        return;
      }
    }
  }

  data[key] = val;
}

export type SpreadsheetOrientation = 'vertical' | 'horizontal';

export async function parseBulletinWorkbook(
  buffer: Buffer | ArrayBuffer,
  pages: BulletinPage[],
  orientation: SpreadsheetOrientation = 'vertical'
): Promise<{ data: BulletinDataMap; report: ValidationReport }> {
  const workbook = new ExcelJS.Workbook();
  const nodeBuf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  await workbook.xlsx.load(nodeBuf as unknown as ArrayBuffer);

  const data: BulletinDataMap = {};
  const issues: ValidationIssue[] = [];
  const { chartKeys, tableKeys, mapKeys } = collectKeySets(pages);

  const dadosSheet =
    workbook.getWorksheet('Dados') ??
    (!workbook.getWorksheet('Geral') ? workbook.worksheets[0] : undefined);

  if (dadosSheet) {
    const tempTables: Record<string, Map<number, Record<string, string | number>>> = {};
    if (orientation === 'horizontal') {
      const markerRow = dadosSheet.getRow(1);
      const valueRow = dadosSheet.getRow(2);
      const colCount = Math.max(markerRow.cellCount, valueRow.cellCount);
      for (let c = 1; c <= colCount; c++) {
        const key = cellToString(markerRow.getCell(c).value);
        const val = cellToString(valueRow.getCell(c).value);
        assignFlatMarkerValue(key, val, data, chartKeys, tableKeys, mapKeys, tempTables);
      }
    } else {
      dadosSheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) {
          const h1 = cellToString(row.getCell(1).value).toLowerCase();
          if (h1 === 'marcador' || h1 === 'chave' || h1 === 'key') return;
        }
        const key = cellToString(row.getCell(1).value);
        const val = cellToString(row.getCell(2).value);
        assignFlatMarkerValue(key, val, data, chartKeys, tableKeys, mapKeys, tempTables);
      });
    }

    for (const [tableKey, rowMap] of Object.entries(tempTables)) {
      data[tableKey] = Array.from(rowMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([, obj]) => obj)
        .filter((obj) => Object.keys(obj).length > 0);
    }
  }

  // 1. Ler aba Geral (compatibilidade com planilhas antigas)
  const geralSheet = workbook.getWorksheet('Geral');
  if (geralSheet) {
    geralSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const key = cellToString(row.getCell(1).value);
      const val = cellToString(row.getCell(5).value);
      if (key && val !== '') {
        data[key] = val;
      }
    });
  }

  // 2. Ler aba Graficos
  const chartsSheet = workbook.getWorksheet('Graficos');
  if (chartsSheet) {
    chartsSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const groupKey = cellToString(row.getCell(1).value);
      const seriesKey = cellToString(row.getCell(2).value);
      const rawVal = cellToString(row.getCell(5).value);
      if (!groupKey || !seriesKey) return;

      if (!data[groupKey] || typeof data[groupKey] !== 'object' || Array.isArray(data[groupKey])) {
        data[groupKey] = {};
      }
      const parsed = parseBrazilianNumber(rawVal);
      if (rawVal !== '' && parsed === null) {
        issues.push({
          sheet: 'Graficos',
          markerKey: `${groupKey}.${seriesKey}`,
          message: `Valor inválido "${rawVal}" na linha ${rowNumber}`,
          severity: 'error',
        });
      } else if (parsed !== null) {
        (data[groupKey] as Record<string, string | number>)[seriesKey] = parsed;
      }
    });
  }

  // 3. Ler aba Tabelas
  const tablesSheet = workbook.getWorksheet('Tabelas');
  if (tablesSheet) {
    const tempTables: Record<string, Map<number, Record<string, string | number>>> = {};
    tablesSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const tableKey = cellToString(row.getCell(1).value);
      const rowNumRaw = parseBrazilianNumber(cellToString(row.getCell(2).value));
      const colKey = cellToString(row.getCell(3).value);
      const val = cellToString(row.getCell(6).value);
      if (!tableKey || rowNumRaw === null || !colKey) return;

      if (!tempTables[tableKey]) tempTables[tableKey] = new Map();
      const rowMap = tempTables[tableKey];
      if (!rowMap.has(rowNumRaw)) rowMap.set(rowNumRaw, {});
      if (val !== '') {
        rowMap.get(rowNumRaw)![colKey] = val;
      }
    });

    for (const [tableKey, rowMap] of Object.entries(tempTables)) {
      const sortedRows = Array.from(rowMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([, obj]) => obj)
        .filter((obj) => Object.keys(obj).length > 0);
      data[tableKey] = sortedRows;
    }
  }

  // 4. Ler aba Mapa
  const mapSheet = workbook.getWorksheet('Mapa');
  if (mapSheet) {
    mapSheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const mapKey = cellToString(row.getCell(1).value);
      const region = cellToString(row.getCell(2).value);
      const rawVal = cellToString(row.getCell(4).value);
      if (!mapKey || !region) return;

      if (!data[mapKey] || typeof data[mapKey] !== 'object' || Array.isArray(data[mapKey])) {
        data[mapKey] = {};
      }
      if (rawVal !== '') {
        const parsed = parseBrazilianNumber(rawVal);
        if (parsed === null) {
          issues.push({
            sheet: 'Mapa',
            markerKey: `${mapKey}:${region}`,
            message: `Valor numérico inválido "${rawVal}" para região "${region}"`,
            severity: 'error',
          });
        } else {
          (data[mapKey] as Record<string, string | number>)[region] = parsed;
        }
      }
    });
  }

  return validateDataAgainstPages(data, pages, issues);
}

function validateDataAgainstPages(
  data: BulletinDataMap,
  pages: BulletinPage[],
  issues: ValidationIssue[]
): { data: BulletinDataMap; report: ValidationReport } {
  const expectedKeys = new Set<string>();
  for (const page of pages) {
    for (const widget of page.widgets) {
      if (widget.type === 'var') {
        const keyA = resolveMarkerKey(widget.config.compareKeyA, page.markerPrefix);
        const keyB = resolveMarkerKey(widget.config.compareKeyB, page.markerPrefix);
        if (keyA) expectedKeys.add(keyA);
        if (keyB) expectedKeys.add(keyB);
      } else if (widget.type === 'bar' || widget.type === 'stack' || widget.type === 'pie') {
        const series = widget.config.series ?? [];
        const hasPerSeriesMarkers = series.some((s) => Boolean(s.markerKey?.trim()));
        for (const s of series) {
          const itemMarker = resolveMarkerKey(s.markerKey, page.markerPrefix);
          if (itemMarker) expectedKeys.add(itemMarker);
        }
        if (!hasPerSeriesMarkers && widget.markerKey) {
          const resolved = resolveMarkerKey(widget.markerKey, page.markerPrefix);
          if (resolved) expectedKeys.add(resolved);
        }
      } else if (
        widget.markerKey &&
        widget.type !== 'comment' &&
        widget.type !== 'shape'
      ) {
        const resolved = resolveMarkerKey(widget.markerKey, page.markerPrefix);
        if (resolved) expectedKeys.add(resolved);
      }
      if (widget.type === 'txt') {
        for (const inlineKey of extractInlineMarkers(
          widget.config.staticText,
          page.markerPrefix
        )) {
          expectedKeys.add(inlineKey);
        }
      }
    }
  }

  const missingKeys: string[] = [];
  let filledCount = 0;

  for (const key of expectedKeys) {
    const val = data[key];
    const hasValue =
      val !== undefined &&
      val !== '' &&
      !(Array.isArray(val) && val.length === 0) &&
      !(typeof val === 'object' && !Array.isArray(val) && Object.keys(val).length === 0);

    if (hasValue) {
      filledCount++;
    } else {
      missingKeys.push(key);
      issues.push({
        sheet: 'Validação',
        markerKey: key,
        message: `Marcador "${key}" sem dados preenchidos`,
        severity: 'warning',
      });
    }
  }

  return {
    data,
    report: {
      totalMarkers: expectedKeys.size,
      filledCount,
      missingKeys,
      issues,
    },
  };
}

function parseCsvLine(line: string, sep: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseBulletinCsv(
  csvText: string,
  pages: BulletinPage[],
  orientation: SpreadsheetOrientation = 'vertical'
): { data: BulletinDataMap; report: ValidationReport } {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const data: BulletinDataMap = {};
  const issues: ValidationIssue[] = [];

  if (lines.length < 2) {
    return validateDataAgainstPages(data, pages, issues);
  }

  const sep = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
  const { chartKeys, tableKeys, mapKeys } = collectKeySets(pages);
  const tempTables: Record<string, Map<number, Record<string, string | number>>> = {};

  if (orientation === 'horizontal') {
    const keys = parseCsvLine(lines[0], sep);
    const vals = parseCsvLine(lines[1], sep);
    for (let c = 0; c < keys.length; c++) {
      assignFlatMarkerValue(
        keys[c] ?? '',
        vals[c] ?? '',
        data,
        chartKeys,
        tableKeys,
        mapKeys,
        tempTables
      );
    }
    for (const [tableKey, rowMap] of Object.entries(tempTables)) {
      data[tableKey] = Array.from(rowMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([, obj]) => obj)
        .filter((obj) => Object.keys(obj).length > 0);
    }
    return validateDataAgainstPages(data, pages, issues);
  }

  const headerCols = parseCsvLine(lines[0], sep).map((c) => c.toLowerCase());
  const isSimpleTwoCol =
    headerCols.length <= 2 ||
    headerCols[0] === 'marcador' ||
    headerCols[0] === 'chave' ||
    headerCols[0] === 'key';
  const hasHeader =
    headerCols[0] === 'marcador' ||
    headerCols[0] === 'chave' ||
    headerCols[0] === 'key' ||
    headerCols[0] === 'secao';

  for (let i = hasHeader ? 1 : 0; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i], sep);
    if (isSimpleTwoCol) {
      const [key = '', rawVal = ''] = cols;
      assignFlatMarkerValue(key, rawVal, data, chartKeys, tableKeys, mapKeys, tempTables);
      continue;
    }

    const [secao = '', chave = '', subchave = '', , , rawVal = ''] = cols;
    if (!chave || rawVal === '') continue;

    if (secao === 'Geral') {
      data[chave] = rawVal;
    } else if (secao === 'Graficos' || secao === 'Mapa') {
      if (!subchave) continue;
      if (!data[chave] || typeof data[chave] !== 'object' || Array.isArray(data[chave])) {
        data[chave] = {};
      }
      const parsed = parseBrazilianNumber(rawVal);
      if (parsed === null) {
        issues.push({
          sheet: secao,
          markerKey: `${chave}.${subchave}`,
          message: `Valor inválido "${rawVal}" na linha ${i + 1}`,
          severity: 'error',
        });
      } else {
        (data[chave] as Record<string, string | number>)[subchave] = parsed;
      }
    } else if (secao === 'Tabelas') {
      const dotIdx = subchave.indexOf('.');
      const rowNum = dotIdx > 0 ? Number(subchave.slice(0, dotIdx)) : NaN;
      const colKey = dotIdx > 0 ? subchave.slice(dotIdx + 1) : '';
      if (!Number.isFinite(rowNum) || !colKey) continue;
      if (!tempTables[chave]) tempTables[chave] = new Map();
      if (!tempTables[chave].has(rowNum)) tempTables[chave].set(rowNum, {});
      tempTables[chave].get(rowNum)![colKey] = rawVal;
    }
  }

  for (const [tableKey, rowMap] of Object.entries(tempTables)) {
    data[tableKey] = Array.from(rowMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, obj]) => obj);
  }

  return validateDataAgainstPages(data, pages, issues);
}

export async function parseBulletinFile(
  buffer: Buffer | ArrayBuffer,
  filename: string,
  pages: BulletinPage[],
  orientation: SpreadsheetOrientation = 'vertical'
): Promise<{ data: BulletinDataMap; report: ValidationReport }> {
  if (filename.toLowerCase().endsWith('.csv')) {
    const nodeBuf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
    return parseBulletinCsv(nodeBuf.toString('utf-8'), pages, orientation);
  }
  return parseBulletinWorkbook(buffer, pages, orientation);
}
