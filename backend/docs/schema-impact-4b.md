# Auditoria de Impacto no Schema — Etapa 4B

**Data:** 2026-12-11
**Base:** `backend/prisma/schema.prisma` (consolidado 3A–3D, clone temp).
**Objetivo:** documentar alterações necessárias para atender às regras aprovadas na Etapa 4B. **Sem alterar schema, sem migration, sem DB.**

## 1. Resumo executivo

O schema atual cobre o catálogo/pedido/pagamento/estoque básico, mas **não modela**: snapshot de entrega no pedido, estado `AWAITING_SHIPPING`, indefinição de `totalCents` antes do frete, expiração/geração de tentativa de pagamento, status `EXPIRED`, idempotência de pagamento/movimentação, e separação `ADJUSTMENT_IN/OUT`. Também faltam campos para suportar revisão administrativa de pagamento atrasado.

## 2. Impacto por modelo/enum

### 2.1 `OrderStatus` (enum)
**Atual:** `DRAFT, PENDING, CONFIRMED, PAID, PICKING, SHIPPED, DELIVERED, CANCELED`
**Mudança proposta:**
- Adicionar `AWAITING_SHIPPING` (obrigatório pela regra).
- Avaliar `UNDER_REVIEW` (ou equivalente) para pagamento atrasado após expiração / divergência de estoque. *Decisão necessária*.
- Avaliar se `PENDING` representa "aguardando pagamento" após frete+total calculados; documentar semântica.

**Impacto:** migration de enum (Postgres `ALTER TYPE ... ADD VALUE`; compatível, mas ordem/semântica deve ser definida).

### 2.2 `Order` (modelo)
**Atual:** sem snapshot de entrega; `shippingCents Int?`; `totalCents Int` obrigatório; sem campos de expiração/reserva.

**Mudanças propostas (mínimas):**
- **Snapshot de entrega imutável (embutido no pedido)** — campos opcionais/obrigatórios conforme fluxo:
  - `shippingRecipientName` (String?)
  - `shippingPhone` (String?)
  - `shippingCep` (String?)
  - `shippingStreet` (String?)
  - `shippingNumber` (String?)
  - `shippingComplement` (String?)
  - `shippingDistrict` (String?)
  - `shippingCity` (String?)
  - `shippingState` (String?)
  - `shippingCountry` (String? default `BR`)
  - `shippingAddressSnapshot` (Json?) **alternativa** se quiser flexibilidade (mas menos tipada). *Decisão: campos tipados vs JSON vs ambos.*
- `shippingAddressId` (UUID?, FK opcional para `Address`, `onDelete: SetNull`) — **apenas referência**, snapshot continua sendo fonte de verdade. *Decisão necessária.*
- `shippingCents Int?` — manter (já atende: null = não calculado; 0 = grátis).
- `totalCents Int?` (tornar nullable) — regra exige indefinido enquanto frete não calculado. **Mudança de nulabilidade**.
- `shippingQuotedAt` (DateTime?) — opcional, auditoria de quando frete foi calculado.
- `paymentExpiresAt` (DateTime?) **ou** confiar apenas no `Payment.expiresAt` da tentativa ativa. *Decisão: denormalizar no pedido para consulta rápida.*
- `stockReservedAt` (DateTime?) — opcional, rastreio.
- Manter `code` único; geração `MYL-XXXXXXXX` é regra de aplicação + unique constraint existente.

**Restrições/validações de serviço (não schema):**
- Bloquear geração de pagamento se `shippingCents == null` ou `totalCents == null`.
- Bloquear se total não confere com itens+frete-desconto.
- `totalCents == 0`? improvável, mas validar.

### 2.3 `Payment` / `PaymentStatus`
**Atual:** `PaymentStatus = PENDING, PAID, FAILED, REFUNDED, CANCELED`; sem `expiresAt/generatedAt`; `externalId` não unique.

**Mudanças propostas:**
- `PaymentStatus`: adicionar `EXPIRED`.
- Campos:
  - `expiresAt DateTime` (obrigatório para tentativa gerada) — prazo exato: `generatedAt + 10 minutes`.
  - `generatedAt DateTime` (ou usar `createdAt` como geração; preferir explícito `generatedAt` para clareza). *Decisão.*
  - `externalId` manter; considerar `providerPaymentId`/normalização de nome.
  - `idempotencyKey String? @unique` (chave de criação da tentativa) **ou** unique composto.
  - `providerEventId`/`webhookEventId`? pode ficar em `metadata` ou campo dedicado. *Decisão.*
  - `reviewRequired Boolean @default(false)` / `reviewReason String?` para pagamento atrasado (ou modelar via status/entidade de revisão). *Decisão.*
  - `paidAmountCents Int?` / manter `amountCents` como valor esperado.
- **Unicidade/idempotência:**
  - `@@unique([provider, externalId])` quando `externalId` presente (Postgres permite nulls; avaliar unique parcial em migration SQL manual futura) — *requer migration customizada*.
  - Índice por `(orderId, status, expiresAt)` para expiração.
  - Índice por `expiresAt` para job de expiração.

### 2.4 `InventoryMovementType` / `InventoryMovement`
**Atual:** `IN, OUT, RESERVE, RELEASE, ADJUSTMENT`; `quantity Int`; `reason String?`; sem idempotência.

**Mudanças propostas:**
- Enum: substituir `ADJUSTMENT` por `ADJUSTMENT_IN` e `ADJUSTMENT_OUT`. **Breaking change de enum** (migration exigirá mapeamento de dados existentes; hoje sem dados, mas precisa planejamento).
- Campos:
  - `quantity Int` manter (sempre positivo; semântica pelo tipo).
  - `reason String?` permanece nullable no schema, mas **obrigatório na camada de serviço** para `ADJUSTMENT_IN/OUT` (regra aprovada).
  - `paymentId String?` (FK opcional para `Payment`, `onDelete: SetNull`) — útil para idempotência de reserva/release por tentativa. *Decisão.*
  - `idempotencyKey String? @unique` ou unique composto para evitar duplicidade.
- **Idempotência (proposta):**
  - Unique composto candidato: `(orderId, variantId, type, paymentId)` quando aplicável (parcial/nullable challenge) — pode exigir unique index SQL parcial.
  - Alternativa robusta: `idempotencyKey` único gerado pela aplicação (`reserve:{orderId}:{variantId}:{paymentId}` etc.).
- **Índices:** existentes cobrem consultas principais; adicionar `paymentId` se campo criado.

### 2.5 `Inventory`
**Atual:** `quantityOnHand`, `quantityReserved`, `minStock`.
**Mudanças propostas:** sem mudança estrutural. Regras de serviço/transação:
- Reserva: `quantityReserved += q` somente se `quantityOnHand - quantityReserved >= q`.
- Release: `quantityReserved -= q` (nunca abaixo de 0).
- OUT (envio): `quantityOnHand -= q`; `quantityReserved -= q` conforme fluxo (definir se saída consome reserva).
- Proibir disponível negativo.

### 2.6 `Customer` / `Address`
**Atual:** `email` unique opcional; `phone` livre; endereço sem normalização.

**Mudanças propostas no schema:** nenhuma obrigatória.
- Manter `email` unique (normalização na aplicação: lowercase/trim).
- Considerar índice/unique por telefone normalizado? *Decisão de negócio* (telefone pode ser compartilhado?).
- Campos de endereço já suficientes para snapshot; normalização E.164/CEP na aplicação.

### 2.7 `OrderItem`
**Atual:** snapshots de produto/preço/tamanho/cor; sem snapshot de endereço (endereço está no pedido — ver 2.2).
**Mudanças propostas:** opcionais.
- `externalKeySnapshot` / `slugSnapshot`? útil para rastreio. *Opcional.*
- Garantir `quantity > 0` e `lineTotalCents == unitPriceCents * quantity` na serviço (ou check constraint futura).

## 3. Proposta de alteração consolidada (para implementação futura autorizada)

### Enums
- `OrderStatus`: +`AWAITING_SHIPPING` (+ considerar `UNDER_REVIEW`).
- `PaymentStatus`: +`EXPIRED`.
- `InventoryMovementType`: `ADJUSTMENT` -> `ADJUSTMENT_IN`, `ADJUSTMENT_OUT`.

### Order (campos novos/alterados)
- `totalCents Int?` (era obrigatório).
- Campos de snapshot de entrega (tipados ou JSON) + `shippingAddressId?`.
- `shippingQuotedAt DateTime?`.
- (Opcional) `paymentExpiresAt DateTime?`, `stockReservedAt DateTime?`.

### Payment (campos novos)
- `expiresAt DateTime`.
- `generatedAt DateTime` (ou semântica clara do `createdAt`).
- `idempotencyKey String?` (unique).
- (Opcional) `reviewRequired`, `reviewReason`, `providerEventId`.

### InventoryMovement (campos novos)
- `paymentId String?` FK.
- `idempotencyKey String?` (unique).

## 4. Índices/constraints recomendados (futuros)

- `Order(code)` já unique. OK.
- `Payment(orderId, status)` já existe; adicionar `(orderId, createdAt)`/`(expiresAt, status)` para expiração.
- Unique idempotência pagamento: `idempotencyKey` unique; avaliar unique parcial `(provider, externalId)` where not null.
- Unique idempotência movimento: `idempotencyKey` unique (preferível pela simplicidade no serverless).
- `InventoryMovement(paymentId)` índice.
- Considerar check constraints (Postgres) em migration SQL manual: valores não negativos, totais consistentes, `expiresAt > generatedAt`.

## 5. Regras de serviço/transação (não schema)

1. **Checkout/reserva (transação única):** validar itens/preços/frete/total -> criar Order/OrderItems (snapshots) -> reservar estoque com update condicional -> criar Payment (expiresAt = now+10min) -> registrar movimentos RESERVE idempotentes. Commit.
2. **Falha de geração pagamento:** rollback ou compensação RELEASE idempotente.
3. **Expiração:** job/consulta marca Payment EXPIRED se `status=PENDING && now()>expiresAt`; libera reserva idempotente; atualiza pedido conforme regra.
4. **Confirmação webhook:** lock por pagamento; validar provider; se pago após expiração -> revisão administrativa, sem OUT automático; se dentro do prazo -> marcar PAID, preservar reserva.
5. **Expedição:** ao marcar SHIPPED, registrar OUT idempotente e baixar físico.
6. **Ajustes manuais:** exigir `reason` e admin; usar ADJUSTMENT_IN/OUT.

## 6. Decisões ainda necessárias (antes de migration)

1. Snapshot de endereço no `Order`: campos tipados vs `Json` vs híbrido.
2. Manter `shippingAddressId` FK opcional além do snapshot?
3. `totalCents` nullable: confirmar (impacta código existente).
4. Status de revisão para pagamento atrasado: novo `OrderStatus`/`PaymentStatus`/flag.
5. `generatedAt` explícito vs usar `createdAt`.
6. Idempotência: `idempotencyKey` único genérico vs constraints compostas parciais.
7. `InventoryMovement.paymentId` (recomendado para rastreio de reserva por tentativa).
8. Mapeamento de `ADJUSTMENT` legado (sem dados hoje, mas migration deve ser segura).
9. Política exata quando OUT no envio consome reserva (sequência RESERVE->OUT/RELEASE).
10. Gateway/provider real (não autorizado) — afeta campos de `Payment`.
11. Normalização de telefone: unique ou não.
12. Estratégia de job de expiração no Vercel (Cron/Queue/external scheduler).

## 7. Riscos

- **Migração de enum** (`ADJUSTMENT` split, novos status): requer cuidado em Postgres/Prisma.
- **Nulabilidade de `totalCents`:** pode quebrar tipos/serviços futuros; deve ser tratada antes da primeira migration.
- **Constraints parciais únicas:** Prisma não modela totalmente; pode exigir SQL manual na migration.
- **Serverless:** sem cron confiável, expirações podem atrasar; mitigação por checagem lazy + job.
- **Race conditions:** sem transação/lock condicional, risco de oversell.

## 8. Conclusão

Impacto é **moderado e localizado** (Order/OrderStatus/Payment/PaymentStatus/InventoryMovement/InventoryMovementType + índices). Não há necessidade de mudar catálogo/admin/address/customer estruturalmente. A implementação deve ocorrer somente após autorização da Etapa 4C (alteração de schema) e depois 4D/5 (migration/serviços), com testes de concorrência.

## 9. Confirmação

- Nenhum schema foi alterado nesta etapa.
- Nenhuma migration criada/aplicada.
- Nenhuma conexão com PostgreSQL/Neon.
- Nenhum dado inserido.
- Nenhum commit/push/deploy.

# Análise da situação
- O pedido vem com resumo e contexto recente; a Etapa 4A já estava concluída (schema validado no clone temp, relatório criado). A nova instrução do usuário é a ETAPA 4B: documentar regras de negócio aprovadas e auditar impacto no schema, sem alterar schema/migrations/DB/deploy/frontend/commit/push/main.
- O clone temporário da 4A ainda existe em `C:\Users\kitiz\AppData\Local\Temp\myller-schema-audit` na branch `backend/myller-api` (base `a9ecac3`), com apenas os dois arquivos copiados autorizados e o `schema-audit.md` criado na 4A. Isso é o lugar seguro para produzir os docs.
- Não devo tocar a pasta original.

# Ações tomadas
- Verifiquei que o clone temporário ainda existe e li o `schema.prisma` consolidado para basear a auditoria de impacto.
- Criei os dois entregáveis no clone temporário:
  - `backend/docs/business-rules.md`
  - `backend/docs/schema-impact-4b.md`

# O que os docs cobrem
- **`business-rules.md`**: regras aprovadas (carrinho sem reserva; reserva só na geração de pagamento; prazo exato de 10 min; falha/expiração/liberação; pagamento atrasado para revisão administrativa sem expedição automática; sem `setTimeout` em memória; snapshot imutável de entrega; `shippingCents` null/0; `totalCents` indefinido antes do frete; `AWAITING_SHIPPING`; código `MYL-XXXXXXXX` com aleatoriedade segura + unicidade; tentativas de pagamento independentes com `EXPIRED`; normalização e-mail/telefone E.164 + LGPD; estoque com reserva/release/baixa no envio, transações atômicas, idempotência, `ADJUSTMENT_IN/OUT`, quantidade positiva, motivo obrigatório). Inclui resumo de estados/fluxos e riscos de concorrência.
- **`schema-impact-4b.md`**: impacto por modelo/enum (OrderStatus/Order/Payment/PaymentStatus/InventoryMovementType/InventoryMovement/Inventory/Customer/Address/OrderItem), proposta consolidada de mudanças futuras, índices/constraints/idempotência recomendados, regras de serviço/transação e decisões ainda necessárias. Deixa explícito que nada foi alterado no schema.

# Validações / segurança
- Nenhum schema alterado. Nenhuma migration. Nenhuma conexão PostgreSQL/Neon. Nenhum dado inserido. Nenhum deploy. Nenhum frontend alterado. Nenhum commit/push. `main` e pasta original não tocadas.

**Pendência natural (aguardando autorização):** Etapa 4C — aplicar as mudanças aprovadas no schema (somente após decidir pontos em aberto como snapshot de endereço tipado vs JSON, `totalCents` nullable, status/flag de revisão, `idempotencyKey` vs unique parcial, `paymentId` em movimento, etc.) e então preparar a primeira migration.

## Entregáveis
- `C:\Users\kitiz\AppData\Local\Temp\myller-schema-audit\backend\docs\business-rules.md`
- `C:\Users\kitiz\AppData\Local\Temp\myller-schema-audit\backend\docs\schema-impact-4b.md`

## Estado do clone (evidência)
- Clone: `C:\Users\kitiz\AppData\Local\Temp\myller-schema-audit`
- Branch: `backend/myller-api` (base `a9ecac3`, `myller-backend/backend/myller-api`)
- `git status --short` (após criação dos docs): inclui os 2 arquivos copiados da 4A + `schema-audit.md` + os 2 novos docs (não commitados)
- `git diff --name-only`: `backend/prisma/schema.prisma` (somente a cópia autorizada da 4A)

**PARADO.** Aguardando autorização para implementar as mudanças no schema e preparar a primeira migration (Etapa 4C).
## 10. Status 4C (implementado no schema)

As mudanças propostas foram implementadas no schema Prisma no clone temporário (Etapa 4C), com estas decisões aplicadas:
- Snapshot de endereço: campos tipados shipping_* no Order + shippingAddressId FK opcional (onDelete: SetNull).
- 	otalCents passou a nullable; shippingCents permaneceu nullable.
- OrderStatus +AWAITING_SHIPPING +PAYMENT_REVIEW; PaymentStatus +EXPIRED; InventoryMovementType substituiu ADJUSTMENT por ADJUSTMENT_IN/ADJUSTMENT_OUT.
- Payment: generatedAt (default now), expiresAt obrigatório, idempotencyKey unique, unique composto (provider, externalId), índice (status, expiresAt).
- InventoryMovement: paymentId FK opcional + idempotencyKey unique.
- Order: idempotencyKey unique.
- Migration SQL preparada para revisão (não aplicada): ackend/prisma/migrations/20261211010000_init_myller_schema/migration.sql.
