import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  FileSpreadsheet,
  Layers,
  LayoutTemplate,
  MessageSquareText,
  Printer,
  Sparkles,
} from 'lucide-react';

const MODULES_GUIDE = [
  {
    type: 'kpi',
    name: 'Cartão KPI',
    use: 'Número principal de destaque (ex.: total de chamados, nota média).',
    sheetTab: 'Geral',
    fields: 'markerKey, Prefixo, Unidade',
  },
  {
    type: 'txt',
    name: 'Texto / Título',
    use: 'Rótulos dinâmicos (ex.: nome do bimestre) ou textos fixos de cabeçalho.',
    sheetTab: 'Geral (ou estático)',
    fields: 'markerKey, Texto Estático, Fonte, Alinhamento',
  },
  {
    type: 'fmt',
    name: 'Indicador Meta',
    use: 'Valor com cor condicional automática (verde, vermelho ou neutro).',
    sheetTab: 'Geral',
    fields: 'markerKey, Threshold (Meta), Acima da meta é positivo',
  },
  {
    type: 'var',
    name: 'Tendência (A vs B)',
    use: 'Compara dois marcadores (ex.: estoque atual vs. bimestre anterior) com seta e %.',
    sheetTab: 'Geral (2 chaves)',
    fields: 'compareKeyA, compareKeyB, Operação (Diferença ou Variação %)',
  },
  {
    type: 'bar',
    name: 'Gráfico de Barras',
    use: 'Comparação entre séries (vertical/horizontal) ou notas em escala (tierMax).',
    sheetTab: 'Graficos',
    fields: 'markerKey, Séries (key, rótulo, cor), Orientação',
  },
  {
    type: 'stack',
    name: 'Barras Empilhadas',
    use: 'Composição proporcional 100% (ex.: No Prazo / Fora do Prazo / Não Atendido).',
    sheetTab: 'Graficos',
    fields: 'markerKey, Séries (key, rótulo, cor), Orientação',
  },
  {
    type: 'pie',
    name: 'Pizza / Donut',
    use: 'Distribuição percentual em fatias com opção de rosca (donut).',
    sheetTab: 'Graficos',
    fields: 'markerKey, Séries, Modo Donut',
  },
  {
    type: 'table',
    name: 'Tabela / Ranking',
    use: 'Listas ordenadas (ex.: Top 5 serviços mais demandados).',
    sheetTab: 'Tabelas',
    fields: 'markerKey, Colunas (key, rótulo), Máx. de Linhas',
  },
  {
    type: 'map',
    name: 'Mapa Coroplético',
    use: 'Regiões ou bairros coloridos automaticamente conforme faixas numéricas.',
    sheetTab: 'Mapa',
    fields: 'markerKey, Lista de Regiões (1 por linha), Faixas de Cor (min–max)',
  },
  {
    type: 'comment',
    name: 'Comentário Equipe',
    use: 'Bloco editável em tempo real pelas equipes durante a revisão do boletim.',
    sheetTab: 'Não vai na planilha',
    fields: 'Equipe Responsável, Limite de Caracteres (maxChars)',
  },
  {
    type: 'shape',
    name: 'Forma / Divisória',
    use: 'Blocos visuais de fundo, linhas divisórias ou badges decorativos.',
    sheetTab: 'Não vai na planilha',
    fields: 'Cor de fundo, Borda, Título',
  },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar ao Dashboard
            </Link>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              <h1 className="text-lg font-bold text-slate-900">
                Documentação — Bulletin Studio
              </h1>
            </div>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            Manual de Uso & Marcadores
          </span>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-8 lg:grid-cols-[220px_1fr]">
        {/* Índice Lateral */}
        <aside className="hidden lg:block">
          <nav className="sticky top-24 space-y-1 text-xs">
            <p className="mb-2 font-semibold uppercase tracking-wider text-slate-400">
              Seções
            </p>
            <a href="#fluxo" className="block rounded-md px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-200/60">
              1. Fluxo de Trabalho
            </a>
            <a href="#modulos" className="block rounded-md px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-200/60">
              2. Módulos Disponíveis
            </a>
            <a href="#marcadores" className="block rounded-md px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-200/60">
              3. Marcadores e Regras
            </a>
            <a href="#planilha" className="block rounded-md px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-200/60">
              4. Planilha .xlsx Multi-Abas
            </a>
            <a href="#revisao-pdf" className="block rounded-md px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-200/60">
              5. Comentários & PDF
            </a>
          </nav>
        </aside>

        {/* Conteúdo */}
        <main className="space-y-8">
          {/* 1. Fluxo */}
          <section id="fluxo" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <LayoutTemplate className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">1. Fluxo Completo em 5 Passos</h2>
            </div>
            <ol className="grid gap-3 sm:grid-cols-5 text-xs">
              {[
                ['1. Criar Template', 'Clique em "Novo Template em Branco" e abra o Editor Visual.'],
                ['2. Montar Página', 'Adicione módulos, ajuste posições com snap-to-grid e defina os marcadores.'],
                ['3. Baixar .xlsx', 'Gere a planilha template já estruturada em 4 abas a partir do seu layout.'],
                ['4. Subir Dados', 'Crie um boletim, suba o .xlsx preenchido e confira o relatório de validação.'],
                ['5. Revisar & PDF', 'Equipes preenchem comentários simultaneamente e exportam o PDF vetorial.'],
              ].map(([title, desc]) => (
                <li key={title} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="font-semibold text-slate-900 mb-1">{title}</div>
                  <p className="text-slate-600 leading-relaxed">{desc}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* 2. Módulos */}
          <section id="modulos" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <Layers className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">2. Catálogo de Módulos (Estilo Power BI)</h2>
            </div>
            <p className="text-sm text-slate-600 mb-4">
              No Editor Visual, clique em qualquer módulo na barra esquerda para adicioná-lo à página. Ao selecionar o módulo, use as abas <strong>Dados</strong> e <strong>Visual</strong> no painel direito para customizar.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Tipo</th>
                    <th className="py-2.5 px-3 font-semibold">Módulo</th>
                    <th className="py-2.5 px-3 font-semibold">Para que serve</th>
                    <th className="py-2.5 px-3 font-semibold">Aba no .xlsx</th>
                    <th className="py-2.5 px-3 font-semibold">Principais Campos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {MODULES_GUIDE.map((m) => (
                    <tr key={m.type} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono font-semibold text-blue-700">{m.type}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{m.name}</td>
                      <td className="py-2.5 px-3 text-slate-600">{m.use}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-700">{m.sheetTab}</td>
                      <td className="py-2.5 px-3 text-slate-500">{m.fields}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. Marcadores */}
          <section id="marcadores" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">3. Sistema de Marcadores e Regras</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <h3 className="font-semibold text-slate-900">Convenção de Chaves (<code className="font-mono text-blue-700">markerKey</code>)</h3>
                <p className="text-slate-600 leading-relaxed">
                  Use nomes curtos e organizados por área/indicador, sem espaços:
                </p>
                <ul className="list-disc pl-4 space-y-1 font-mono text-slate-700">
                  <li>re.total_chamados</li>
                  <li>fca.nota_media</li>
                  <li>bdt.atendimento_prazo</li>
                  <li>bdt.top5_servicos</li>
                  <li>mapa.satisfacao_bairros</li>
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <h3 className="font-semibold text-slate-900">Regras Automáticas (<code className="font-mono text-blue-700">fmt</code> e <code className="font-mono text-blue-700">var</code>)</h3>
                <ul className="space-y-2 text-slate-600 leading-relaxed">
                  <li>
                    <strong>Indicador Meta (fmt):</strong> se <em>Threshold</em> ficar vazio, valores positivos ficam verdes e negativos vermelhos. Se definir uma meta (ex.: <code>80</code>), o sistema compara automaticamente conforme a opção <em>&quot;Acima da meta é positivo&quot;</em>.
                  </li>
                  <li>
                    <strong>Tendência (var):</strong> informe <em>Chave Atual (A)</em> e <em>Chave Anterior (B)</em> para calcular diferença absoluta (<code>A - B</code>) ou variação percentual (<code>(A - B) / |B|</code>).
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* 4. Planilha */}
          <section id="planilha" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">4. Planilha .xlsx Multi-Abas & Formatos PT-BR</h2>
            </div>
            <p className="text-sm text-slate-600">
              Sempre baixe a planilha diretamente do seu template (botão <strong>.xlsx</strong>). O sistema gera automaticamente 4 abas preenchíveis:
            </p>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-200 p-3.5">
                <div className="font-semibold text-slate-900">Abas da Planilha</div>
                <ul className="mt-2 space-y-1 text-slate-600">
                  <li><strong>Geral:</strong> preencha apenas a coluna <code>Valor</code> para KPIs, textos, metas e variáveis A/B.</li>
                  <li><strong>Graficos:</strong> preencha <code>Valor</code> para cada série de barras, stacks e pizzas.</li>
                  <li><strong>Tabelas:</strong> preencha cada linha/coluna configurada para os rankings.</li>
                  <li><strong>Mapa:</strong> preencha o valor numérico de cada região/bairro.</li>
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <div className="font-semibold text-slate-900">Formatos Numéricos Aceitos</div>
                <p className="mt-2 text-slate-600 leading-relaxed">
                  O parser aceita o padrão brasileiro sem precisar limpar símbolos manualmente:
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5 font-mono">
                  {['1,1', '93%', '-40%', '135.216', '1.234,56', '30dd', '5d'].map((ex) => (
                    <span key={ex} className="rounded bg-slate-100 px-2 py-0.5 text-slate-800">
                      {ex}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 5. Revisão & PDF */}
          <section id="revisao-pdf" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-5 w-5 text-blue-600" />
              <Printer className="h-5 w-5 text-slate-700" />
              <h2 className="text-lg font-bold text-slate-900">5. Comentários Simultâneos & Exportação PDF</h2>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600">
              <li>
                <strong>Sem login na V1:</strong> ao abrir um boletim em revisão, informe seu <em>Nome</em> e <em>Equipe</em> no topo para que os outros revisores vejam quem está digitando em cada bloco.
              </li>
              <li>
                <strong>Sincronização em tempo real:</strong> os textos salvam automaticamente e aparecem ao vivo para todas as pessoas conectadas no mesmo boletim.
              </li>
              <li>
                <strong>PDF Vetorial:</strong> clique em <strong>Exportar PDF</strong> no boletim (ou no Dashboard) para gerar o arquivo final em alta nitidez, com gráficos SVG e dimensões exatas da página configurada.
              </li>
            </ul>
          </section>
        </main>
      </div>
    </div>
  );
}
