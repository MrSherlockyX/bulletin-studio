import type { BulletinWidget, WidgetType } from '@/types/bulletin';

function createWidgetId(type: WidgetType): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `widget-${type}-${Date.now().toString(36)}-${randomPart}`;
}

export function createDefaultWidget(type: WidgetType, index: number): BulletinWidget {
  const n = index + 1;
  const offsetX = 40 + (index % 5) * 28;
  const offsetY = 40 + (index % 5) * 24;
  const zIndex = n;

  switch (type) {
    case 'kpi':
      return {
        id: createWidgetId(type),
        type,
        name: `KPI ${n}`,
        x: offsetX,
        y: offsetY,
        width: 240,
        height: 132,
        zIndex,
        markerKey: `kpi.indicador_${n}`,
        config: {
          title: 'Índice de Satisfação',
          subtitle: 'Média consolidada',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: 12,
          textColor: '#0F172A',
          accentColor: '#2563EB',
          fontSize: 32,
          fontWeight: 'bold',
          textAlign: 'left',
          prefix: '',
          unit: 'pts',
        },
      };

    case 'txt':
      return {
        id: createWidgetId(type),
        type,
        name: `Texto ${n}`,
        x: offsetX,
        y: offsetY,
        width: 340,
        height: 140,
        zIndex,
        markerKey: `txt.resumo_${n}`,
        config: {
          title: 'Resumo Executivo',
          subtitle: 'Síntese do período',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: 12,
          textColor: '#334155',
          accentColor: '#2563EB',
          fontSize: 13,
          fontWeight: 'normal',
          textAlign: 'left',
          staticText:
            'Os indicadores operacionais apresentaram evolução consistente ao longo do mês, com destaque para a redução no tempo médio de atendimento.',
        },
      };

    case 'fmt':
      return {
        id: createWidgetId(type),
        type,
        name: `Semáforo ${n}`,
        x: offsetX,
        y: offsetY,
        width: 248,
        height: 136,
        zIndex,
        markerKey: `fmt.meta_${n}`,
        config: {
          title: 'Cumprimento da Meta',
          subtitle: 'Referência ≥ 80%',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: 12,
          textColor: '#0F172A',
          fontSize: 30,
          fontWeight: 'bold',
          textAlign: 'left',
          unit: '%',
          threshold: 80,
          aboveIsGood: true,
          goodColor: '#16A34A',
          badColor: '#DC2626',
          neutralColor: '#64748B',
        },
      };

    case 'var':
      return {
        id: createWidgetId(type),
        type,
        name: `Variação ${n}`,
        x: offsetX,
        y: offsetY,
        width: 260,
        height: 136,
        zIndex,
        markerKey: `var.atual_${n}`,
        config: {
          title: 'Variação Mensal',
          subtitle: 'Comparativo período anterior',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: 12,
          textColor: '#0F172A',
          fontSize: 28,
          fontWeight: 'bold',
          textAlign: 'left',
          compareKeyA: `var.atual_${n}`,
          compareKeyB: `var.anterior_${n}`,
          varOperation: 'percent_change',
          goodColor: '#16A34A',
          badColor: '#DC2626',
          neutralColor: '#64748B',
        },
      };

    case 'bar':
      return {
        id: createWidgetId(type),
        type,
        name: `Gráfico de Barras ${n}`,
        x: offsetX,
        y: offsetY,
        width: 420,
        height: 260,
        zIndex,
        markerKey: `bar.desempenho_${n}`,
        config: {
          title: 'Desempenho por Eixo',
          subtitle: 'Pontuação comparativa',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: 12,
          textColor: '#0F172A',
          accentColor: '#2563EB',
          orientation: 'vertical',
          showValues: true,
          showLegend: true,
          series: [
            { key: 'atendimento', label: 'Atendimento', color: '#2563EB' },
            { key: 'resolutividade', label: 'Resolutividade', color: '#0EA5E9' },
            { key: 'agilidade', label: 'Agilidade', color: '#10B981' },
          ],
        },
      };

    case 'stack':
      return {
        id: createWidgetId(type),
        type,
        name: `Barras Empilhadas ${n}`,
        x: offsetX,
        y: offsetY,
        width: 420,
        height: 250,
        zIndex,
        markerKey: `stack.composicao_${n}`,
        config: {
          title: 'Composição das Demandas',
          subtitle: 'Distribuição proporcional (%)',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: 12,
          textColor: '#0F172A',
          orientation: 'horizontal',
          showValues: true,
          showLegend: true,
          series: [
            { key: 'concluidas', label: 'Concluídas', color: '#16A34A' },
            { key: 'em_andamento', label: 'Em andamento', color: '#F59E0B' },
            { key: 'pendentes', label: 'Pendentes', color: '#EF4444' },
          ],
        },
      };

    case 'pie':
      return {
        id: createWidgetId(type),
        type,
        name: `Gráfico de Rosca ${n}`,
        x: offsetX,
        y: offsetY,
        width: 340,
        height: 260,
        zIndex,
        markerKey: `pie.canais_${n}`,
        config: {
          title: 'Distribuição por Canal',
          subtitle: 'Participação no total',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: 12,
          textColor: '#0F172A',
          donut: true,
          showValues: true,
          showLegend: true,
          series: [
            { key: 'portal', label: 'Portal Web', color: '#2563EB' },
            { key: 'aplicativo', label: 'Aplicativo 1746', color: '#0EA5E9' },
            { key: 'telefone', label: 'Central Telefônica', color: '#8B5CF6' },
          ],
        },
      };

    case 'table':
      return {
        id: createWidgetId(type),
        type,
        name: `Tabela ${n}`,
        x: offsetX,
        y: offsetY,
        width: 520,
        height: 280,
        zIndex,
        markerKey: `table.ranking_${n}`,
        config: {
          title: 'Detalhamento por Unidade',
          subtitle: 'Principais registros do período',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: 12,
          textColor: '#0F172A',
          maxRows: 8,
          columns: [
            { key: 'unidade', label: 'Unidade', align: 'left' },
            { key: 'total', label: 'Atendimentos', align: 'right' },
            { key: 'indice', label: 'Índice (%)', align: 'right' },
          ],
        },
      };

    case 'map':
      return {
        id: createWidgetId(type),
        type,
        name: `Mapa Coroplético ${n}`,
        x: offsetX,
        y: offsetY,
        width: 460,
        height: 320,
        zIndex,
        markerKey: `map.bairros_${n}`,
        config: {
          title: 'Distribuição Territorial',
          subtitle: 'Indicador por bairro',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#E2E8F0',
          borderRadius: 12,
          textColor: '#0F172A',
          mapRegionPreset: 'rio_bairros',
          regions: [
            'Centro',
            'Copacabana',
            'Tijuca',
            'Barra da Tijuca',
            'Botafogo',
            'Campo Grande',
            'Madureira',
            'Bangu',
          ],
          colorRanges: [
            { min: 0, max: 39, color: '#DBEAFE', label: 'Baixo (0–39)' },
            { min: 40, max: 74, color: '#3B82F6', label: 'Médio (40–74)' },
            { min: 75, max: 100, color: '#1E3A8A', label: 'Alto (75–100)' },
          ],
          defaultRegionColor: '#E2E8F0',
          showLegend: true,
        },
      };

    case 'comment':
      return {
        id: createWidgetId(type),
        type,
        name: `Comentário ${n}`,
        x: offsetX,
        y: offsetY,
        width: 380,
        height: 190,
        zIndex,
        markerKey: `comment.parecer_${n}`,
        config: {
          title: 'Parecer da Área Técnica',
          subtitle: 'Análise qualitativa',
          showHeader: true,
          backgroundColor: '#FFFFFF',
          borderColor: '#CBD5E1',
          borderRadius: 12,
          textColor: '#1E293B',
          accentColor: '#2563EB',
          teamLabel: 'Equipe Técnica',
          placeholder: 'Escreva aqui os destaques, justificativas e pontos de atenção...',
          maxChars: 500,
        },
      };

    case 'shape':
      return {
        id: createWidgetId(type),
        type,
        name: `Forma ${n}`,
        x: offsetX,
        y: offsetY,
        width: 240,
        height: 80,
        zIndex,
        config: {
          title: '',
          showHeader: false,
          shapeKind: 'rect',
          backgroundColor: '#EFF6FF',
          borderColor: '#BFDBFE',
          borderRadius: 12,
          textColor: '#1E3A8A',
          accentColor: '#2563EB',
          fontSize: 14,
          fontWeight: 'semibold',
          textAlign: 'center',
          staticText: '',
        },
      };

    case 'image':
      return {
        id: createWidgetId(type),
        type,
        name: `Imagem ${n}`,
        x: offsetX,
        y: offsetY,
        width: 220,
        height: 160,
        zIndex,
        config: {
          title: '',
          showHeader: false,
          showBorder: false,
          transparentBackground: true,
          borderRadius: 8,
          imageFit: 'contain',
          svgOverrideColor: false,
          svgColor: '#0F172A',
        },
      };

    case 'range_txt':
      return {
        id: createWidgetId(type),
        type,
        name: `Texto Faixa ${n}`,
        x: offsetX,
        y: offsetY,
        width: 180,
        height: 64,
        zIndex,
        markerKey: `*.indicador_${n}`,
        config: {
          title: 'Indicador',
          showHeader: false,
          showBorder: false,
          transparentBackground: true,
          frameless: true,
          borderRadius: 8,
          textColor: '#0F172A',
          fontSize: 28,
          fontWeight: 'bold',
          textAlign: 'center',
          verticalAlign: 'middle',
          prefix: '',
          unit: '%',
          colorRanges: [
            { min: 0, max: 39, color: '#DC2626', label: 'Crítico' },
            { min: 40, max: 74, color: '#D97706', label: 'Atenção' },
            { min: 75, max: 100, color: '#16A34A', label: 'Bom' },
          ],
        },
      };
  }
}
