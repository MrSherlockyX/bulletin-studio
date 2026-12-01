# Bulletin Studio — Diretrizes do Projeto (`AGENTS.md`)

## Visão Geral
Aplicação web modular (estilo Power BI) para criação de templates de boletins, geração de planilhas `.xlsx` otimizadas, importação de dados, revisão com comentários simultâneos em tempo real e exportação em PDF vetorial.

## Stack & Comandos
- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Estado do Editor:** Zustand (`src/store/`)
- **Banco de Dados:** Prisma ORM (SQLite local em `prisma/dev.db`; compatível com PostgreSQL em produção)
- **Planilhas:** `exceljs` (`src/lib/excel/`)
- **Exportação PDF:** Playwright Chromium headless via rota `/print/[bulletinId]`
- **Comandos:**
  - `npm run dev` — servidor de desenvolvimento
  - `npm run build` — build de produção
  - `npm run lint` — verificação ESLint
  - `npx prisma db push` — sincronizar schema do banco

## Arquitetura de Pastas
- `src/types/bulletin.ts` — Tipos compartilhados (Templates, Pages, Widgets/Módulos, Marcadores, Dados)
- `src/lib/prisma.ts` — Singleton do PrismaClient
- `src/lib/excel/` — Gerador de `.xlsx` multi-abas e Parser/Validador PT-BR
- `src/lib/markers/` — Motor de avaliação de marcadores (`kpi`, `txt`, `fmt`, `var`, `bar`, `stack`, `pie`, `table`, `map`, `comment`)
- `src/store/` — Store Zustand do Editor Visual
- `src/components/editor/` — Canvas, Paleta de Módulos, Painel Inspetor
- `src/components/widgets/` — Renderizadores SVG/HTML dos módulos (usados tanto no Editor quanto no Preview e no `/print/[id]`)
- `src/app/api/` — Endpoints REST + SSE/WebSocket para comentários simultâneos + Exportação PDF

## Regras de Código
- **Zero duplicação:** os mesmos componentes em `src/components/widgets/` devem renderizar o módulo no Editor (modo design), na Revisão (modo dados reais) e na Impressão (`/print/[id]`).
- **Formatação PT-BR:** números podem vir como `"1,1"`, `"93%"`, `"-40%"`, `"30dd"`. Usar sempre o parser numérico centralizado em `src/lib/markers/numberParser.ts`.
- **Auth-Ready:** não exigir login na V1, mas manter `authorName`/`teamName` e campos opcionais de `User` intactos.
- **Cloud-Ready:** evitar caminhos absolutos de sistema operacional no código da app; usar variáveis de ambiente e rotas relativas.
