import { describe, expect, it } from 'vitest';
import type { BulletinPage } from '@/types/bulletin';
import {
  evaluateFmtState,
  evaluateVarTrend,
  parseBrazilianNumber,
  resolveComparisonColor,
  resolveMapColor,
} from '@/lib/markers/numberParser';
import {
  extractInlineMarkers,
  formatInlineValue,
  interpolateTextMarkers,
  resolveMarkerKey,
} from '@/lib/markers/resolveMarker';
import {
  generateTemplateCsv,
  generateTemplateWorkbook,
} from '@/lib/excel/templateGenerator';
import {
  parseBulletinCsv,
  parseBulletinWorkbook,
} from '@/lib/excel/dataParser';
import { stripEditorOnlyFieldsFromPages } from '@/lib/maps/geoParser';

const SAMPLE_PAGES: BulletinPage[] = [
  {
    id: 'page-1',
    title: 'Capa',
    order: 0,
    backgroundColor: '#FFFFFF',
    markerPrefix: 'bdt',
    widgets: [
      {
        id: 'w-kpi',
        type: 'kpi',
        name: 'Total Chamados',
        markerKey: '*.total',
        x: 0,
        y: 0,
        width: 200,
        height: 120,
        zIndex: 1,
        config: {},
      },
      {
        id: 'w-txt',
        type: 'txt',
        name: 'Texto Inline',
        x: 0,
        y: 130,
        width: 300,
        height: 100,
        zIndex: 2,
        config: {
          staticText: 'Posição: {*.ranking} com {*.taxa}',
          inlineFormats: {
            '*.ranking': 'ordinal',
            '*.taxa': 'percent_1',
          },
        },
      },
      {
        id: 'w-bar-group',
        type: 'bar',
        name: 'Barras Agrupadas',
        markerKey: '*.canal',
        x: 0,
        y: 240,
        width: 300,
        height: 180,
        zIndex: 3,
        config: {
          series: [
            { key: 'telefone', label: 'Telefone', color: '#2563EB' },
            { key: 'app', label: 'App', color: '#10B981' },
          ],
        },
      },
      {
        id: 'w-bar-individual',
        type: 'bar',
        name: 'Barras Individuais com Prefixo',
        markerKey: '*.serv',
        x: 320,
        y: 240,
        width: 300,
        height: 180,
        zIndex: 4,
        config: {
          series: [
            { key: 's1', label: 'No Prazo', color: '#16A34A', markerKey: '*.serv.noprazo' },
            { key: 's2', label: 'Atraso', color: '#DC2626', markerKey: '*.serv.atraso' },
          ],
        },
      },
      {
        id: 'w-table',
        type: 'table',
        name: 'Ranking',
        markerKey: '*.top',
        x: 0,
        y: 440,
        width: 400,
        height: 180,
        zIndex: 5,
        config: {
          maxRows: 2,
          columns: [
            { key: 'nome', label: 'Serviço' },
            { key: 'qtd', label: 'Qtd' },
          ],
        },
      },
      {
        id: 'w-map',
        type: 'map',
        name: 'Mapa',
        markerKey: '*.mapa',
        x: 420,
        y: 440,
        width: 300,
        height: 180,
        zIndex: 6,
        config: {
          regions: ['Centro', 'Sul'],
          geoRawJson: '{"type":"FeatureCollection","features":[]}',
          geoAvailableObjects: ['bairros'],
          geoAvailableProperties: ['nome'],
          geoFeatures: [{ label: 'Centro', d: 'M0 0 L10 10 Z' }],
          colorRanges: [{ min: 0, max: 100, color: '#2563EB' }],
        },
      },
    ],
  },
];

describe('numberParser', () => {
  it('converts Brazilian numbers and suffixes cleanly', () => {
    expect(parseBrazilianNumber('1,1')).toBeCloseTo(1.1);
    expect(parseBrazilianNumber('93%')).toBe(93);
    expect(parseBrazilianNumber('-40%')).toBe(-40);
    expect(parseBrazilianNumber('135.216')).toBe(135216);
    expect(parseBrazilianNumber('1.234,56')).toBeCloseTo(1234.56);
    expect(parseBrazilianNumber('30dd')).toBe(30);
    expect(parseBrazilianNumber('5d')).toBe(5);
    expect(parseBrazilianNumber(null)).toBeNull();
    expect(parseBrazilianNumber('')).toBeNull();
  });

  it('evaluates fmt state and var trend respecting aboveIsGood', () => {
    expect(evaluateFmtState(85, 80, true)).toBe('good');
    expect(evaluateFmtState(85, 80, false)).toBe('bad');
    expect(evaluateFmtState(80, 80, true)).toBe('neutral');

    expect(evaluateVarTrend(120, 100, 'percent_change', true)).toEqual({
      diff: 20,
      state: 'good',
    });
    expect(evaluateVarTrend(120, 100, 'percent_change', false)).toEqual({
      diff: 20,
      state: 'bad',
    });
    expect(evaluateVarTrend(90, 100, 'difference', false)).toEqual({
      diff: -10,
      state: 'good',
    });
    expect(evaluateVarTrend(50, 0, 'percent_change', true)).toEqual({
      diff: null,
      state: 'neutral',
    });
  });

  it('resolves map ranges and comparison color rules', () => {
    const ranges = [
      { min: 0, max: 49, color: '#AAA' },
      { min: 50, max: 100, color: '#BBB' },
    ];
    expect(resolveMapColor(75, ranges, '#CCC')).toBe('#BBB');
    expect(resolveMapColor(150, ranges, '#CCC')).toBe('#CCC');

    const rules = [
      { operator: '>' as const, value: 10, color: '#111' },
      { operator: '>=' as const, value: 10, color: '#222' },
      { operator: '<' as const, value: 0, color: '#333' },
      { operator: '<=' as const, value: 5, color: '#444' },
      { operator: '=' as const, value: 7, color: '#555' },
      { operator: '!=' as const, value: 8, color: '#666' },
    ];
    expect(resolveComparisonColor(12, rules, '#000')).toBe('#111');
    expect(resolveComparisonColor(10, rules, '#000')).toBe('#222');
    expect(resolveComparisonColor(-2, rules, '#000')).toBe('#333');
    expect(resolveComparisonColor(4, rules, '#000')).toBe('#444');
    expect(resolveComparisonColor(7, rules, '#000')).toBe('#555');
    expect(resolveComparisonColor(9, rules, '#000')).toBe('#666');
    expect(resolveComparisonColor(8, rules, '#000')).toBe('#000');
  });
});

describe('resolveMarker', () => {
  it('resolves wildcard markers, inline extraction, ordinal format, and interpolation', () => {
    expect(resolveMarkerKey('*.total', 'bdt')).toBe('bdt.total');
    expect(extractInlineMarkers('A: {*.a}, B: {*.b}', 'bdt')).toEqual([
      'bdt.a',
      'bdt.b',
    ]);
    expect(formatInlineValue(1, 'ordinal')).toBe('1º');
    expect(formatInlineValue('3,2', 'ordinal')).toBe('3º');
    expect(formatInlineValue(1234, 'thousands')).toBe('1.234');
    expect(formatInlineValue(12.34, 'decimal_1')).toBe('12,3');
    expect(formatInlineValue(45.67, 'percent_1')).toBe('45,7%');
    expect(formatInlineValue(10, 'currency')).toContain('10,00');

    const rendered = interpolateTextMarkers(
      'Posição: {*.ranking} com {*.taxa}',
      { 'bdt.ranking': '2', 'bdt.taxa': '88,5' },
      'bdt',
      'review',
      { '*.ranking': 'ordinal', '*.taxa': 'percent_1' }
    );
    expect(rendered).toBe('Posição: 2º com 88,5%');
  });
});

describe('Excel & CSV round-trip (vertical & horizontal)', () => {
  const sampleValues: Record<string, string> = {
    'bdt.total': '1.250',
    'bdt.ranking': '1',
    'bdt.taxa': '92,4',
    'bdt.canal.telefone': '60',
    'bdt.canal.app': '40',
    'bdt.serv.noprazo': '80',
    'bdt.serv.atraso': '20',
    'bdt.top.1.nome': 'Iluminação',
    'bdt.top.1.qtd': '300',
    'bdt.top.2.nome': 'Poda',
    'bdt.top.2.qtd': '150',
    'bdt.mapa:Centro': '78',
    'bdt.mapa:Sul': '42',
  };

  it('round-trips vertical CSV including grouped and individual bar markers', () => {
    const templateCsv = generateTemplateCsv('Boletim', SAMPLE_PAGES, 'vertical');
    const lines = templateCsv.replace(/^\uFEFF/, '').split(/\r?\n/);
    expect(lines[0]).toBe('Marcador,Valor');

    const filledLines = lines.map((line, idx) => {
      if (idx === 0) return line;
      const key = line.split(',')[0];
      const wrappedKey = key === 'bdt.total' ? `[${key}]` : key;
      return `${wrappedKey},${sampleValues[key] ?? ''}`;
    });

    const { data } = parseBulletinCsv(filledLines.join('\r\n'), SAMPLE_PAGES, 'vertical');
    expect(data['bdt.total']).toBe('1.250');
    expect(data['bdt.canal']).toEqual({ telefone: 60, app: 40 });
    expect(data['bdt.serv.noprazo']).toBe('80');
    expect(data['bdt.serv.atraso']).toBe('20');
    expect(data['bdt.top']).toEqual([
      { nome: 'Iluminação', qtd: '300' },
      { nome: 'Poda', qtd: '150' },
    ]);
    expect(data['bdt.mapa']).toEqual({ Centro: 78, Sul: 42 });
  });

  it('round-trips horizontal CSV', () => {
    const templateCsv = generateTemplateCsv('Boletim', SAMPLE_PAGES, 'horizontal');
    const [header] = templateCsv.replace(/^\uFEFF/, '').split(/\r?\n/);
    const keys = header.split(',');
    const values = keys.map((k) => {
      const v = sampleValues[k] ?? '';
      return v.includes(',') ? `"${v}"` : v;
    });
    const filledCsv = [header, values.join(',')].join('\r\n');

    const { data } = parseBulletinCsv(filledCsv, SAMPLE_PAGES, 'horizontal');
    expect(data['bdt.total']).toBe('1.250');
    expect(data['bdt.canal']).toEqual({ telefone: 60, app: 40 });
    expect(data['bdt.serv.noprazo']).toBe('80');
    expect(data['bdt.mapa']).toEqual({ Centro: 78, Sul: 42 });
  });

  it('round-trips vertical and horizontal XLSX workbooks', async () => {
    const ExcelJS = (await import('exceljs')).default;

    for (const orientation of ['vertical', 'horizontal'] as const) {
      const buf = await generateTemplateWorkbook('Boletim', SAMPLE_PAGES, orientation);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buf as unknown as ArrayBuffer);
      const sheet = wb.getWorksheet('Dados')!;

      if (orientation === 'vertical') {
        sheet.eachRow((row, rowNum) => {
          if (rowNum === 1) return;
          const key = String(row.getCell(1).value ?? '');
          if (sampleValues[key]) row.getCell(2).value = sampleValues[key];
        });
      } else {
        const headerRow = sheet.getRow(1);
        const valueRow = sheet.getRow(2);
        for (let c = 1; c <= headerRow.cellCount; c++) {
          const key = String(headerRow.getCell(c).value ?? '');
          if (sampleValues[key]) valueRow.getCell(c).value = sampleValues[key];
        }
      }

      const filledBuf = Buffer.from(await wb.xlsx.writeBuffer());
      const { data } = await parseBulletinWorkbook(filledBuf, SAMPLE_PAGES, orientation);
      expect(data['bdt.total']).toBe('1.250');
      expect(data['bdt.canal']).toEqual({ telefone: 60, app: 40 });
      expect(data['bdt.serv.noprazo']).toBe('80');
      expect(data['bdt.mapa']).toEqual({ Centro: 78, Sul: 42 });
    }
  });
});

describe('stripEditorOnlyFieldsFromPages', () => {
  it('removes heavy editor-only geo fields while keeping rendered map geometry', () => {
    const stripped = stripEditorOnlyFieldsFromPages(SAMPLE_PAGES);
    const mapCfg = stripped[0].widgets.find((w) => w.type === 'map')!.config;
    expect(mapCfg.geoRawJson).toBeUndefined();
    expect(mapCfg.geoAvailableObjects).toBeUndefined();
    expect(mapCfg.geoAvailableProperties).toBeUndefined();
    expect(mapCfg.geoFeatures).toEqual([{ label: 'Centro', d: 'M0 0 L10 10 Z' }]);
    expect(mapCfg.regions).toEqual(['Centro', 'Sul']);
    expect(mapCfg.colorRanges).toEqual([{ min: 0, max: 100, color: '#2563EB' }]);
  });
});
