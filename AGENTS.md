# Bulletin Studio — Diretrizes e Contexto do Projeto (`AGENTS.md`)

## Visão Geral
Aplicação web modular (estilo Power BI) para criação de templates de boletins, geração/importação de planilhas (`.xlsx` e `.csv`), revisão com comentários colaborativos em tempo real (SSE) e exportação em PDF vetorial.

- **Repositório GitHub:** `https://github.com/MrSherlockyX/bulletin-studio` (branch `main`)
- **Idioma da UI e respostas:** Português (Brasil)

## Ambiente, Stack & Comandos
- **Sistema / Shell:** Windows — **PowerShell 5.1** (usar `;` em vez de `&&` para encadear comandos).
- **Framework:** Next.js `16.4.6` (App Router, Turbopack, TypeScript, Tailwind CSS v4)
- **Estado do Editor:** Zustand (`src/store/editorStore.ts`)
- **Banco de Dados:** Prisma ORM + SQLite local (`prisma/dev.db`, configurado via `.env` com `DATABASE_URL="file:./dev.db"`).
- **Planilhas:** `exceljs` (`src/lib/excel/`)
- **Exportação PDF:** Playwright Chromium headless via rota `/print/[id]` (`src/app/api/bulletins/[id]/pdf/route.ts`)
- **Portátil (qualquer PC Windows):** `iniciar-bulletin-studio.bat` automatiza `.env`, `npm install`, `npx playwright install chromium`, `prisma generate` + `db push`, `npm run build`, servidor na porta `3010` e abertura do navegador.
- **Comandos principais (executar dentro de `bulletin-studio/`):**
  - `npm test` — suíte de testes unitários (Vitest) para marcadores, planilhas e parsers
  - `npx tsc --noEmit; if ($?) { npm run build }` — verificação de tipos + build de produção
  - `npm run start -- -p 3010` — servidor de produção (porta padrão usada no projeto: `3010`)
  - `npm run dev` — servidor de desenvolvimento
  - `npm run lint` — verificação ESLint
  - `npx prisma db push` — sincronizar schema do banco

## Mapa de Arquivos Principais
- `src/types/bulletin.ts` — Tipos centrais: `WidgetType`, `WidgetConfig`, `TextElementStyle`, `InlineValueFormat`, `ColorRange`, `ComparisonColorRule`, `BulletinPage`, `BulletinTheme`, `BulletinDataMap`.
- `src/store/editorStore.ts` — Store Zustand com histórico (Undo/Redo via `structuredClone` + `commitHistorySnapshot`), rastreamento `isDirty`, páginas (`addPage`, `duplicatePage`, `deletePage`, `reorderPages`), seleção múltipla, grupos, alinhamento/distribuição em nível de grupo e camadas.
- `src/components/widgets/WidgetRenderer.tsx` e `src/components/widgets/renderers/` — Renderizador único memoizado (`React.memo`) dividido por família (`shared.tsx`, `MetricWidgets.tsx`, `ChartWidgets.tsx`, `DataWidgets.tsx`, `MediaWidgets.tsx`), compartilhado entre Editor, Revisão e Impressão (`/print/[id]`).
- `src/components/editor/CanvasStage.tsx` — Canvas interativo: drag com eixo travado ao segurar `Shift` (só ativa após threshold de movimento para não conflitar com `Shift+Click` de seleção múltipla), resize, zoom, guias e popover de dados posicionado fora da caixa do módulo.
- `src/components/editor/InspectorPanel.tsx` e `src/components/editor/inspector/` — Painel direito (Dados e Estilo) com subcomponentes modulares (`FieldHint`, `ElementTypographySection`, `RangeTxtInspectorSection`, `MapInspectorSection`, `SeriesTableInspectorSection`). **Importante:** ao adicionar novas chaves visuais em `WidgetConfig`, incluí-las em `COMMON_VISUAL_KEYS` para suportar edição em seleção múltipla.
- `src/lib/pdf/browserPool.ts` — Instância singleton compartilhada do Chromium Playwright para exportação de PDF.
- `src/lib/__tests__/markersAndExcel.test.ts` — Testes unitários Vitest (parser PT-BR, marcadores/ordinal, planilhas vertical/horizontal, sanitização de snapshot).
- `src/components/editor/ModulePalette.tsx` — Lista de páginas (com reordenação por setas ↑/↓ e drag-and-drop), paleta de módulos e camadas.
- `src/components/editor/EditorToolbar.tsx` — Toolbar superior (nome do template, tamanho da página, zoom, Undo/Redo, download do modelo `.xlsx`/`.csv` vertical/horizontal, salvar).
- `src/lib/markers/resolveMarker.ts` — Resolução de prefixo curinga `*` (`resolveMarkerKey`), extração e interpolação de marcadores inline `{chave}` e `formatInlineValue` (inclui `ordinal` -> `1º`).
- `src/lib/markers/numberParser.ts` — Parser numérico PT-BR (`parseBrazilianNumber`) e avaliadores (`evaluateFmtState`, `evaluateVarTrend`, `resolveMapColor`, `resolveComparisonColor`).
- `src/lib/excel/templateGenerator.ts` — Gera planilha modelo simplificada de 2 colunas/linhas (**Marcador | Valor**) em `.xlsx` e `.csv`, nos layouts `vertical` (valor ao lado) ou `horizontal` (valor abaixo).
- `src/lib/excel/dataParser.ts` — Interpreta `.xlsx` e `.csv` nos formatos `vertical` e `horizontal` (com compatibilidade retroativa para planilhas antigas multi-abas) e valida contra as páginas do template.
- `src/app/bulletins/[id]/page.tsx` — Tela de revisão do boletim (upload de planilha com seletor `vertical`/`horizontal`, comentários em tempo real, exportação PDF).

## Funcionalidades e Invariantes Importantes
- **Zero duplicação de renderização:** toda alteração visual de módulo deve ser feita em `WidgetRenderer.tsx` para refletir automaticamente no Editor, Revisão (`/bulletins/[id]`) e Impressão (`/print/[id]`).
- **Módulos disponíveis:** `kpi`, `txt` (suporta `lineHeight`, marcadores inline e formato `ordinal`), `fmt`, `range_txt` (modos `intervals` e `comparison`), `var` (`aboveIsGood`, `fontSize` escalável, `showComparisonValues`, e `varStyle`: `trend_focus`, `arrow_only`, `numbers_focus`), `bar` (suporta `frameless`, `showLabels`, `borderRadius`), `stack` (suporta `frameless`), `pie` (porcentagem na fatia via `showValues`, `legendPosition`: `right`/`left`/`top`/`bottom`, e `showTotal` no centro do donut), `table`, `map` (GeoJSON/TopoJSON + `colorRanges` configuráveis + `defaultRegionColor`), `comment` (suporta `unlimitedChars` e tipografia completa), `shape`, `image`.
- **Formatação por elemento:** `titleStyle`, `subtitleStyle`, `valueStyle`, `labelStyle` e `legendStyle` (`TextElementStyle`) aplicam tamanho, cor, peso e itálico independentemente por parte do módulo.
- **Planilhas:** `assignFlatMarkerValue` em `dataParser.ts` preenche tanto `data[grupo][serie]` quanto `data[chave]` para garantir compatibilidade com marcadores de gráfico agrupados e individuais por série.
- **Auth-Ready & Cloud-Ready:** não exigir login na V1; evitar caminhos absolutos de sistema operacional no código da app.
