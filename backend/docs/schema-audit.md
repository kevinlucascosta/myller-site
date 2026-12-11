# Schema Audit — MYLLER (Etapa 4A)

**Data:** 2026-12-11
**Escopo:** auditoria estrutural do `backend/prisma/schema.prisma` (consolidado das etapas 3A–3D) no clone temporário. **Nenhuma migration, nenhum acesso a banco, nenhum commit/push, nenhum deploy.**

## 1. Contexto da auditoria

- **Clone temporário:** `C:\Users\kitiz\AppData\Local\Temp\myller-schema-audit`
- **Branch:** `backend/myller-api` (tracking `myller-backend/backend/myller-api`)
- **Hash de origem (base):** `a9ecac3e0a4e9a3d36bc53884f30b8c66b04ee7f` (`feat(backend): adiciona estrutura inicial da API MYLLER`)
- **Arquivos copiados do workspace local (únicos):**
  - `backend/prisma/schema.prisma`
  - `backend/docs/database-planning.md`
- **Não copiados:** `node_modules`, `dist`, `.env*`, código gerado (`src/generated/prisma`), frontend, outros arquivos.
- **Pasta original não modificada:** `C:\Users\kitiz\Documents\myller-site-main` (nenhuma ação de escrita/commit/push realizada nela).

## 2. Modelos e enums encontrados

### Modelos (12) — todos os esperados presentes
| Grupo | Modelos |
|---|---|
| Catálogo | `Category`, `Product`, `ProductImage`, `Size`, `ProductVariant`, `Inventory` |
| Administrativo | `AdminUser` |
| Clientes/Pedidos | `Customer`, `Address`, `Order`, `OrderItem`, `Payment` |
| Estoque | `InventoryMovement` |

### Enums (7) — todos os esperados presentes
- `ProductSection` (`DROP`, `COLECAO`)
- `AdminRole` (`ADMIN`, `MANAGER`, `OPERATOR`)
- `OrderStatus` (`DRAFT`, `PENDING`, `CONFIRMED`, `PAID`, `PICKING`, `SHIPPED`, `DELIVERED`, `CANCELED`)
- `OrderChannel` (`WHATSAPP`, `WEB`)
- `PaymentStatus` (`PENDING`, `PAID`, `FAILED`, `REFUNDED`, `CANCELED`)
- `PaymentMethod` (`PIX`, `CARD`, `OTHER`)
- `InventoryMovementType` (`IN`, `OUT`, `RESERVE`, `RELEASE`, `ADJUSTMENT`)

## 3. Relacionamentos revisados

| Relação | Cardinalidade | FK | onDelete | Status |
|---|---:|---|---|---|
| Category -> Product | 1:N | `products.category_id` | `Restrict` | OK |
| Product -> ProductImage | 1:N | `product_images.product_id` | `Cascade` | OK |
| Product -> ProductVariant | 1:N | `product_variants.product_id` | `Cascade` | OK |
| Size -> ProductVariant | 1:N | `product_variants.size_id` | `Restrict` | OK |
| ProductVariant -> Inventory | 1:1 | `inventory.variant_id` (unique) | `Cascade` | OK |
| Customer -> Address | 1:N | `addresses.customer_id` | `Cascade` | OK |
| Customer -> Order | 1:N | `orders.customer_id` (nullable) | `SetNull` | OK (guest/WhatsApp) |
| Order -> OrderItem | 1:N | `order_items.order_id` | `Cascade` | OK |
| Order -> Payment | 1:N | `payments.order_id` | `Cascade` | OK |
| Product -> OrderItem | 1:N opcional | `order_items.product_id` (nullable) | `SetNull` | OK (snapshot preserva histórico) |
| ProductVariant -> OrderItem | 1:N opcional | `order_items.variant_id` (nullable) | `SetNull` | OK (snapshot preserva histórico) |
| ProductVariant -> InventoryMovement | 1:N | `inventory_movements.variant_id` | `Restrict` | OK (protege histórico) |
| Order -> InventoryMovement | 1:N opcional | `inventory_movements.order_id` (nullable) | `SetNull` | OK (preserva histórico) |
| AdminUser -> InventoryMovement | 1:N opcional | `inventory_movements.created_by_admin_user_id` (nullable) | `SetNull` | OK (preserva histórico) |

**Observação:** todos os campos de relação inversa necessários estão presentes (`Product.orderItems`, `ProductVariant.orderItems/inventoryMovements`, `Order.inventoryMovements`, `AdminUser.inventoryMovements`). Sem relações órfãs/inversas ausentes.

## 4. Chaves, restrições e índices

### PKs / UUID
- Todos os modelos usam `id String @id @default(uuid()) @db.Uuid`. Compatível com PostgreSQL + Prisma 7.

### UNIQUE
- `Category`: `name`, `slug`.
- `Product`: `externalKey`, `slug`.
- `Size`: `label`.
- `ProductVariant`: composto `(productId, sizeId)`.
- `Inventory`: `variantId` (também garante 1:1).
- `AdminUser`: `email`.
- `Customer`: `email` (opcional; PostgreSQL permite múltiplos NULLs — aceitável para cadastro parcial).
- `Order`: `code`.
- `Address/OrderItem/Payment/InventoryMovement`: sem UNIQUE adicional (correto pelo modelo atual).

### Índices (revisão)
- `Category`: sem índice extra além de uniques (tabela pequena; OK).
- `Product`: `categoryId`, `section` — OK para filtros do catálogo.
- `ProductImage`: `productId`, `(productId, isPrimary)` — OK.
- `ProductVariant`: `productId`, `sizeId` — OK (`@@unique(productId,sizeId)` já cobre busca composta).
- `Inventory`: unique em `variantId` já indexa.
- `AdminUser`: `role`, `isActive` — OK para admin.
- `Customer`: `phone` — OK para busca WhatsApp/contato.
- `Address`: `customerId`, `(customerId, isDefault)` — **potencial redundância leve**: o índice composto cobre prefixo `customerId` na maioria dos planners Postgres; manter ambos não é erro, mas a migration pode simplificar (ver recomendações).
- `Order`: `customerId`, `status`, `paymentStatus`, `createdAt` — OK para listagens/admin.
- `OrderItem`: `orderId`, `productId`, `variantId` — OK.
- `Payment`: `orderId`, `status`, `externalId` — OK (`externalId` não é unique; correto enquanto provider/idempotência não definidos).
- `InventoryMovement`: `(variantId, createdAt)`, `orderId`, `createdByAdminUserId`, `type`, `createdAt` — úteis para auditoria/consulta. `(variantId, createdAt)` cobre consultas por variante temporal; índice separado `createdAt` global é aceitável.

**Redundâncias/ausências relevantes:** apenas redundância leve possível em `Address(customerId)` vs `(customerId,isDefault)`. Sem índices faltantes críticos para o estágio atual.

## 5. Tipos, defaults e campos opcionais

- **Dinheiro em centavos (Int):** `Product.pricePixCents/priceNormalCents?`, `Order.subtotalCents/discountCents/shippingCents?/totalCents`, `OrderItem.unitPriceCents/lineTotalCents`, `Payment.amountCents` — OK.
- **Campos opcionais coerentes:** `Product.description/priceNormalCents`, `ProductImage.localPath/srcset/altText`, `Order.customerId/shippingCents/paymentMethod/customerNote/adminNote`, `OrderItem.productId/variantId/skuSnapshot/sizeSnapshot/colorSnapshot`, `Payment.externalId/paidAt/metadata`, `InventoryMovement.orderId/reason/createdByAdminUserId`, `Customer.email/phone`, `Address.label/recipientName/phone/complement`.
- **Defaults:** booleans/timestamps/`country=BR`/`currency=BRL`/status defaults presentes. `Inventory` default 0 para quantidades (sem inventar estoque real).
- **Snapshots de pedido preservados:** `OrderItem.productNameSnapshot` obrigatório + `skuSnapshot/sizeSnapshot/colorSnapshot/unitPriceCents/quantity/lineTotalCents` — preserva histórico mesmo com `SetNull` nas FKs.
- **Sem campos sensíveis indevidos:** sem senha de cliente, sem dados de cartão, `AdminUser.passwordHash` apenas hash.

## 6. Compatibilidade Prisma 7 / PostgreSQL / adapter pg

- `generator client` com `provider = "prisma-client"` e `output = "../src/generated/prisma"` — compatível com Prisma 7.
- `datasource db { provider = "postgresql" }` (sem URL no schema; URL no `prisma.config.ts`) — padrão Prisma 7.
- `prisma.config.ts` (existente no projeto) usa `@prisma/adapter-pg` + `pg` Pool e seleciona `DATABASE_URL_UNPOOLED ?? DIRECT_URL ?? DATABASE_URL ?? ''` — compatível com Neon/Vercel (pooled runtime / direct para CLI). **Não foi executada conexão.**
- Tipos usados (`String`, `Int`, `Boolean`, `DateTime`, `Json`, `@db.Uuid`, enums) são suportados por PostgreSQL/Prisma.

## 7. Problemas encontrados

| # | Severidade | Achado | Ação recomendada |
|---|---|---|---|
| 1 | Baixa (cosmético) | Comentário do campo `Product.externalKey` contém texto com encoding corrompido (`Chave estǭvel...`) no arquivo copiado. | Corrigir para `Chave estável...` em etapa autorizada de edição do schema (não altera DB). |
| 2 | Baixa (modelagem) | `Address(customerId)` é possivelmente redundante com `(customerId, isDefault)`. | Avaliar na primeira migration; pode manter por simplicidade ou remover um. |
| 3 | Média (negócio/técnico) | `Order` não possui referência/snapshot de endereço de entrega. | Decisão de negócio necessária antes de pedidos com entrega persistida. |
| 4 | Média (negócio/técnico) | `Order.code` é único, mas a estratégia de geração (sequência, prefixo data, random) não está definida. | Definir antes da API de criação de pedido. |
| 5 | Média (negócio/técnico) | `shippingCents` nullable: regra de bloqueio para confirmação/pagamento não definida. | Definir política (bloquear enquanto null ou permitir). |
| 6 | Média (negócio/técnico) | `Payment` permite múltiplos registros por pedido, mas não há constraint de idempotência por provider (`provider+externalId` unique parcial/composto) nem regra consolidada. | Definir estratégia antes de integração de gateway. |
| 7 | Média (operação) | Não há status explícito para "aguardando cálculo de frete" (fluxo WhatsApp). | Avaliar se `PENDING` cobre ou se precisa status dedicado. |
| 8 | Média (estoque) | Movimentações de estoque têm modelo, mas não há regra transacional/idempotente definida (reserva/baixa/ajuste). | Implementar em etapa de serviço com testes e transação. |
| 9 | Baixa (dados) | `Customer.email` unique opcional e `phone` sem normalização/formato definido. | Definir normalização (email lowercase/trim, telefone E.164) na camada de serviço. |
| 10 | Informativo | `npm ci` reportou pacotes com install scripts bloqueados (`@prisma/engines`, `esbuild`, `prisma`); `npm rebuild esbuild` foi necessário para rodar testes no clone. | Ambiente/CI: definir política de `npm install-scripts allow/approve` ou configuração de CI. Não é falha do schema. |

## 8. Dúvidas de negócio (não decididas)

1. **Endereço no pedido:** armazenar FK para `Address` no `Order`, snapshot de endereço (campos/copied JSON), ou ambos? (recomendação inicial: snapshot de entrega no pedido + FK opcional para referência).
2. **Frete nulo:** `shippingCents = null` impede confirmação/pagamento/envio? Qual status representa "aguardando frete"?
3. **Código do pedido:** formato/sequência (`MYL-YYYYMMDD-0001`, ULID curto, sequence DB)? Precisa ser legível para WhatsApp?
4. **Pagamentos:** um registro por tentativa (recomendado para gateway) ou um consolidado? Se tentativa, definir unicidade de `externalId` por provider.
5. **Telefone:** normalizar para E.164? telefone único por cliente?
6. **Pedido WhatsApp:** quando reservar estoque (ao criar pedido, ao confirmar, ao pagar)? quando dar baixa?
7. **Idempotência de movimentação:** chave natural por (`orderId`, `variantId`, `type`) em alguns fluxos? necessário para evitar dupla baixa/reserva.
8. **Estoque negativo:** permitido em algum cenário administrativo (`ADJUSTMENT`) ou sempre bloqueado?
9. **Cancelamento:** ao cancelar pedido pago/reservado, qual combinação de `RELEASE`/`ADJUSTMENT`/refund é esperada?

## 9. Recomendações para a primeira migration

1. **Pré-migration (autorizado depois):** corrigir encoding do comentário `externalKey`; revisar índice redundante de `Address`.
2. **Gerar migration apenas após decisão mínima das dúvidas 1-4/6-7** (impactam colunas/constraints). Se necessário avançar, criar migration base apenas com o que já está estável e registrar pendências.
3. **Migration inicial sugerida:** uma migration baseline única (`init_catalog_admin_orders_inventory`) a partir deste schema, antes de haver dados reais.
4. **Conferências antes de `migrate dev/deploy`:**
   - confirmar `DATABASE_URL_UNPOOLED`/direct URL para CLI;
   - rodar em banco Neon de desenvolvimento/staging, nunca produção sem backup/validação;
   - revisar SQL gerado (`prisma migrate diff`/`migrate dev --create-only` quando autorizado).
5. **Constraints a considerar na camada de serviço/DB futura (não no schema agora):** checks `quantity >= 0`, `amounts >= 0`, `quantity_reserved <= quantity_on_hand` (ou regra definida), `discount <= subtotal`, `total = subtotal - discount + shipping` (quando shipping não nulo) — exigir decisão.
6. **Não incluir:** seed com dados reais, estoque inventado, credenciais.

## 10. Resultado das validações (clone temporário)

Executadas em `C:\Users\kitiz\AppData\Local\Temp\myller-schema-audit\backend`:

| Validação | Resultado |
|---|---|
| `npm ci` | OK (com avisos de install-scripts bloqueados; sem execução automática de scripts) |
| `npx prisma generate` | PASS (Prisma Client 7.10.1 gerado em `src/generated/prisma`) |
| `npm rebuild esbuild` | OK (necessário no clone para Vitest após install-scripts bloqueados) |
| `npx prisma validate` | PASS (`The schema at prisma\schema.prisma is valid 🚀`) |
| `npm run typecheck` | PASS (`tsc --noEmit`) |
| `npm run build` | PASS (generate + tsc) |
| `npm test` | PASS (1 arquivo, 2 testes) |

## 11. Conclusão

O schema consolidado (3A–3D) está **estruturalmente válido** para Prisma 7/PostgreSQL e contém todos os modelos/enums esperados. Existem pendências de **decisão de negócio** (endereço no pedido, frete nulo, código do pedido, estratégia de pagamento, política de estoque/idempotência) que devem ser resolvidas antes de evoluir para API/migrations com regras de domínio. Nenhuma migration/conexão/alteração de banco foi realizada.

## 12. Estado Git (no momento da auditoria)

- `git status --short`: `M backend/prisma/schema.prisma` e `?? backend/docs/database-planning.md` (arquivos copiados autorizados) + este relatório `backend/docs/schema-audit.md` quando criado.
- `git diff --name-only`: `backend/prisma/schema.prisma`.
- Branch `main` e pasta original não foram modificadas.
