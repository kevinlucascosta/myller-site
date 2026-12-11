# Arquitetura do Backend — MYLLER

## 1. Objetivo

Definir a arquitetura base do backend da MYLLER para evolução segura, preservando o frontend atual (HTML/CSS/JS vanilla, hospedado na Vercel) e separando responsabilidades.

## 2. Princípios

- **Frontend preservado:** nenhuma lógica de backend no frontend atual.
- **Backend independente:** configurações e execução isoladas em `backend/`.
- **Camadas claras:** HTTP, regra de negócio e persistência separados.
- **Validação na borda:** entrada validada com Zod antes da regra de negócio.
- **Falha segura:** erros padronizados, sem vazamento de detalhes internos.
- **Config por ambiente:** segredos/URLs via variáveis de ambiente (`.env` não versionado).

## 3. Arquitetura em camadas

Fluxo principal:

```text
Route -> Middleware -> Controller -> Service -> Repository -> Prisma -> PostgreSQL
```

### Responsabilidades

- **Route:** mapeia método/URL para controller; aplica middlewares de validação/autenticação.
- **Middleware:** autenticação JWT, autorização por papel (RBAC), validação Zod, tratamento de erros, logs.
- **Controller:** camada HTTP (ler request, chamar service, devolver status/resposta JSON). Sem regra de negócio.
- **Service:** regras de negócio (estoque, totais, cupom, transições de pedido), orquestração e transações.
- **Repository:** acesso a dados via Prisma (queries), sem regra de negócio.
- **Prisma:** cliente ORM e mapeamento para PostgreSQL.
- **PostgreSQL:** banco relacional hospedado externamente (Neon planejado via ecossistema Vercel; provedor/conexão final a configurar quando autorizado), acessado por `DATABASE_URL`.

## 4. Organização por módulos

Cada domínio terá um módulo em `src/modules/<dominio>/` (planejado):

```text
src/modules/products/
  products.routes.ts
  products.controller.ts
  products.service.ts
  products.repository.ts
  products.schemas.ts
  products.types.ts
```

Módulos previstos (fases futuras): `auth`, `users`, `categories`, `products`, `variants`, `inventory`, `addresses`, `carts`, `coupons`, `orders`, `payments`.

## 5. Execução (Etapa 1)

- **Local:** `src/server.ts` carrega o app Express e faz `listen` na porta de `PORT`.
- **Vercel (projeto backend separado):** `api/index.ts` exporta o app Express como handler; `backend/vercel.json` reescreve rotas para a function. Sem `listen()` no handler serverless.
- **App:** `src/app.ts` concentra configuração (Helmet, CORS, JSON, rotas, 404, erro global) e é reutilizado por ambos os modos.

## 6. Configuração e ambiente

- `src/config/env.ts`: valida `process.env` com Zod (fail-fast).
- `.env.example`: template sem credenciais reais.
- `DATABASE_URL`: fornecida por ambiente; sem URL real versionada. Opcional no boot para permitir healthcheck sem banco.
- CORS: origens explícitas via `CORS_ORIGIN` (sem `*` em produção).

## 7. Erros e respostas

- Respostas JSON padronizadas (`success`, `data` ou `error`).
- Middleware global de erro converte erros para formato padrão.
- Rotas inexistentes retornam 404 padronizado.

## 8. Segurança (base / planejada)

- Helmet habilitado.
- CORS restrito por configuração.
- Hash de senha com bcrypt (futuro).
- JWT access/refresh (futuro).
- RBAC (`CUSTOMER`, `ADMIN`) (futuro).

## 9. Dados e transações (planejado)

- Modelagem relacional para produtos, variações (SKU), estoque por variação, clientes/admin, carrinho, pedidos, pagamentos, endereços e cupons.
- Operações críticas (checkout/pagamento/estoque/cupom) em transação (`prisma.$transaction`).
- Valores monetários em centavos (inteiros).

## 10. Fora de escopo da Etapa 1

- Conexão real com PostgreSQL/Neon.
- Modelos comerciais, migrations e seed.
- Autenticação, autorização e CRUD comercial.
- Deploy.