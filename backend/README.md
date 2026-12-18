# MYLLER Backend (Etapa 1 — Fundação / Preparação Neon)

## Objetivo

Este diretório contém o **backend independente** da MYLLER (loja de roupas). O backend expõe uma API REST (`/api/v1`) preservando o frontend atual (hospedado separadamente na Vercel).

> **Status:** Etapa 1 concluída (fundação). Prisma 7 configurado, Express zero-config para Vercel, endpoint de saúde e testes básicos. **Não há** conexão real com banco, migrations, seed, autenticação ou regras comerciais.

## Tecnologias

- **Runtime:** Node.js (>= 20)
- **Linguagem:** TypeScript (`strict`)
- **Framework HTTP:** Express
- **Banco de dados (planejado):** PostgreSQL Neon (integração Vercel-Managed)
- **ORM:** Prisma 7 (`prisma-client` + `@prisma/adapter-pg`)
- **Validação:** Zod
- **Segurança base:** Helmet + CORS configurável
- **API:** REST versionada em `/api/v1`
- **Hospedagem planejada:** Vercel (projeto Vercel independente, Root Directory = `backend/`)

## Organização

```text
backend/
  prisma/schema.prisma      # schema base (sem modelos comerciais)
  prisma.config.ts          # config Prisma 7 (datasource URL por env)
  src/
    app.ts                  # app Express (default export; zero-config Vercel)
    server.ts               # entrada local (listen)
    config/env.ts           # validação de ambiente (Zod)
    database/prisma.ts      # Prisma Client lazy (sem conexão no boot)
    middlewares/            # 404 + error handler
    routes/health.ts        # GET /api/v1/health
    generated/prisma/       # gerado pelo prisma generate (não versionar)
  docs/
  tests/integration/
```

Arquitetura: `Route -> Middleware -> Controller -> Service -> Repository -> Prisma -> PostgreSQL`.

## Diferença entre frontend e backend

- **Frontend (raiz do repo):** vitrine estática existente (`index.html`, `css/`, `js/`, `assets/`), já hospedada na Vercel. Não foi alterado.
- **Backend (`backend/`):** aplicação separada, com dependências e execução próprias.

## Configuração de ambiente

1. Copiar `backend/.env.example` para `backend/.env` (local, não versionado).
2. Definir `CORS_ORIGIN` com as origens do frontend (separadas por vírgula).
3. `DATABASE_URL` / `DATABASE_URL_UNPOOLED` ficam vazias por enquanto (endpoint `/health` não depende de banco). Serão preenchidas pela integração Neon/Vercel ou manualmente no ambiente local.

**Regras:** não versionar `.env`; não colocar credenciais reais em arquivos versionados; não usar `origin: *` em produção.

## Preparação Neon + Vercel (sem executar agora)

### Modelo recomendado
- **Integração:** Vercel-Managed Neon Integration (Marketplace) no projeto Vercel do **backend** (projeto separado, não o frontend).
- O Neon injeta variáveis no projeto Vercel (ex.: `DATABASE_URL` pooled, `DATABASE_URL_UNPOOLED` direta, `PG*`).

### Variáveis e uso
- `DATABASE_URL` (pooled): usada pelo app em runtime (`backend/src/config/env.ts` -> `backend/src/database/prisma.ts` / adapter `pg`).
- `DATABASE_URL_UNPOOLED` (direta): preferida pelo Prisma CLI (`backend/prisma.config.ts`) para migrations/introspecção quando autorizado. Fallback: `DIRECT_URL` -> `DATABASE_URL`.

### Passos manuais (dependem de ação no painel)
1. No Vercel, abrir o projeto **backend** da MYLLER (Root Directory `backend/`), não o projeto do frontend.
2. Instalar/integrar Neon pelo Marketplace (Vercel-Managed Integration) nesse projeto.
3. Na conexão do projeto, selecionar os ambientes que devem receber variáveis (Preview/Production; Development se quiser `vercel env pull`).
4. Confirmar no Vercel que `DATABASE_URL` e `DATABASE_URL_UNPOOLED` foram criadas para o projeto backend.
5. Não copiar credenciais para arquivos versionados. Para desenvolvimento local, usar `.env` local (gitignored) ou mecanismo seguro de pull de env.
6. Somente após autorização: configurar schema comercial e executar migrations.

## Como executar localmente

Dentro de `backend/`:

```bash
npm install
npm run prisma:generate
npm run dev
```

- API local: `http://localhost:3333`
- Healthcheck: `GET http://localhost:3333/api/v1/health`

Scripts úteis:

```bash
npm run typecheck   # TypeScript (sem emitir)
npm run build       # prisma generate + tsc
npm test            # testes (Vitest + Supertest)
npm start           # executa dist/server.js (após build)
```

## Execução na Vercel (planejado)

- Projeto Vercel **separado** para backend, Root Directory = `backend/`.
- Framework: detecção automática (Express zero-config). Entrypoint: `src/app.ts` (default export).
- Não alterar `vercel.json` da raiz do repositório (frontend).
- Definir variáveis de ambiente no projeto backend (`NODE_ENV`, `CORS_ORIGIN`, e variáveis Neon injetadas pela integração).

## Limitações atuais

- Sem conexão real com PostgreSQL / Neon.
- Sem migrations e sem modelos comerciais no Prisma.
- Sem autenticação, CRUD comercial, pagamentos, checkout.
- Sem deploy.
- `DATABASE_URL` é opcional para permitir healthcheck sem banco.

## Pendências para Etapa 2 (aguardando autorização)

- Conectar PostgreSQL (Neon via integração Vercel, ação manual no painel).
- Definir `schema.prisma` com modelagem comercial.
- Executar migrations/seed (somente quando autorizado).
- Implementar módulos de domínio.