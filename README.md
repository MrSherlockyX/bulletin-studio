# Bulletin Studio

Sistema para criação de templates de boletins, importação de planilhas (`.xlsx` / `.csv`), revisão colaborativa e exportação em PDF.

## Como rodar em qualquer PC (Windows)

### Pré-requisito
- [Node.js LTS](https://nodejs.org/) (v20 ou superior)

### Inicialização em 1 clique
1. Clone ou baixe este repositório.
2. Dê um duplo clique em **`iniciar-bulletin-studio.bat`**.

Na primeira execução, o script faz tudo automaticamente:
- Cria o arquivo `.env` a partir de `.env.example`
- Instala as dependências (`npm install`) e o Chromium do Playwright (para exportação de PDF)
- Gera o cliente Prisma e cria o banco SQLite local (`npx prisma db push`)
- Compila a aplicação (`npm run build`)
- Inicia o servidor na porta `3010` e abre `http://localhost:3010` no navegador
