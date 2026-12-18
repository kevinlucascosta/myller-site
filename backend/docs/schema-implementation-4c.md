# Implementação de Schema — Etapa 4C (preparação de migration)

**Data:** 2026-12-11
**Ambiente:** clone temporário `C:\Users\kitiz\AppData\Local\Temp\myller-schema-audit`
**Branch:** `backend/myller-api` (base `a9ecac3e0a4e9a3d36bc53884f30b8c66b04ee7f`, remote `myller-backend`)
**Status:** schema atualizado e validado; SQL da primeira migration gerado para revisão. **Nenhuma migration aplicada. Nenhuma conexão com DB.**

## 1. Backup
- Cópia de segurança do schema pré-4C: `backend/prisma/_backup/schema.prisma.before-4c` (dentro do clone, fora de `prisma/migrations/`).

## 2. Alterações aplicadas no schema

### 2.1 Enums
- **OrderStatus** (preservados + adicionados): `DRAFT, AWAITING_SHIPPING, PENDING, CONFIRMED, PAID, PICKING, SHIPPED, DELIVERED, CANCELED, PAYMENT_REVIEW`.
- **PaymentStatus** (preservados + adicionado): `PENDING, PAID, FAILED, REFUNDED, CANCELED, EXPIRED`.
- **InventoryMovementType** (substituição): `IN, OUT, RESERVE, RELEASE, ADJUSTMENT_IN, ADJUSTMENT_OUT` (removido `ADJUSTMENT`).

### 2.2 Order
- `totalCents` tornou-se `Int?` (`total_cents`) — null enquanto frete/total não calculado.
- `shippingCents` permanece `Int?` (null = não calculado, 0 = grátis).
- `idempotencyKey String? @unique` (`idempotency_key`).
- Snapshot imutável de entrega (opcionais): `shippingRecipientName`, `shippingPhone`, `shippingCep`, `shippingStreet`, `shippingNumber`, `shippingComplement`, `shippingDistrict`, `shippingCity`, `shippingState`, `shippingCountry` (default `BR`).
- `shippingAddressId String? @db.Uuid` (`shipping_address_id`) + relação opcional `shippingAddress` -> `Address` (`OrderShippingAddress`, `onDelete: SetNull`).
- Índice: `@@index([shippingAddressId])`.
- Campos existentes preservados.

### 2.3 Address
- Relação inversa adicionada: `shippingOrders Order[] @relation("OrderShippingAddress")`.
- Nenhum campo existente alterado/removido.

### 2.4 Payment
- `generatedAt DateTime @default(now())` (`generated_at`) — base do prazo de 10 minutos.
- `expiresAt DateTime` obrigatório (`expires_at`) — calculado pela aplicação (`generatedAt + 10 minutos`).
- `idempotencyKey String? @unique` (`idempotency_key`).
- Relação inversa adicionada: `inventoryMovements InventoryMovement[]`.
- Índices/constraints adicionados: `@@index([status, expiresAt])`, `@@unique([provider, externalId])`.
- Campos existentes preservados (`externalId`, `paidAt`, `metadata`, etc.).

### 2.5 InventoryMovement
- `paymentId String? @db.Uuid` (`payment_id`) + relação opcional `payment -> Payment` (`onDelete: SetNull`).
- `idempotencyKey String? @unique` (`idempotency_key`).
- Comentários de regra: quantidade sempre positiva; `reason` obrigatório na camada de serviço para `ADJUSTMENT_IN/ADJUSTMENT_OUT`.
- Índice adicionado: `@@index([paymentId])`.
- Relações existentes preservadas (`variant`, `order`, `createdByAdmin`).

### 2.6 Sem alteração estrutural
- `Category`, `Product`, `ProductImage`, `Size`, `ProductVariant`, `Inventory` (defaults preservados), `AdminUser`, `Customer`, `OrderItem` — preservados.

## 3. Relacionamentos adicionados/alterados
| Relação | Tipo | onDelete | Observação |
|---|---:|---|---|
| Order.shippingAddress -> Address | N:1 opcional | SetNull | Referência opcional; snapshot no Order é fonte de verdade imutável |
| Address.shippingOrders <- Order | 1:N | - | Inverso; exclusão de Address não apaga snapshot do pedido |
| InventoryMovement.payment -> Payment | N:1 opcional | SetNull | Rastreia tentativa que originou reserva/liberação |
| Payment.inventoryMovements <- InventoryMovement | 1:N | - | Inverso |

## 4. Índices e constraints (adições 4C)
- `orders.shipping_address_id` index.
- `orders.idempotency_key` unique.
- `payments.idempotency_key` unique.
- `payments(provider, external_id)` unique (evita evento duplicado do provedor quando `externalId` existe; NULLs permitidos pelo Postgres).
- `payments(status, expires_at)` index (consulta de expiração).
- `inventory_movements.payment_id` index.
- `inventory_movements.idempotency_key` unique.

## 5. Estratégia de snapshot (entrega)
- **Endereço:** snapshot tipado no `Order` (`shipping_*`). `shippingAddressId` é apenas referência opcional ao cadastro; `onDelete: SetNull`; snapshot não é atualizado automaticamente quando `Address` muda.
- **Itens/preço:** já preservados em `OrderItem` (`productNameSnapshot`, `skuSnapshot`, `sizeSnapshot`, `colorSnapshot`, `unitPriceCents`, `quantity`, `lineTotalCents`).
- **Regra de serviço:** preencher snapshot no momento da criação/confirmação do pedido; não sobrescrever depois.

## 6. Expiração de pagamento (10 minutos)
- `Payment.generatedAt` default now().
- `Payment.expiresAt` obrigatório; aplicação calcula `generatedAt + 10 minutos`.
- Sem `setTimeout`/timer em memória.
- Futuro processo confiável (não implementado): consultar `PENDING` com `expiresAt` vencido, marcar `EXPIRED`, liberar reservas correspondentes, registrar movimentações idempotentes, evitar reprocessamento. Execução futura pode usar Vercel Cron ou agendado equivalente. **Nenhum endpoint/cron configurado nesta etapa.**

## 7. Idempotência
- `Order.idempotencyKey` unique: evita pedido duplicado na criação (chave fornecida pelo cliente/API).
- `Payment.idempotencyKey` unique: evita tentativa duplicada.
- `InventoryMovement.idempotencyKey` unique: evita reserva/release/out/ajuste duplicado.
- `Payment(provider, externalId)` unique: reforço contra eventos duplicados do provedor.
- **Convenção recomendada (serviço):** `reserve:{orderId}:{variantId}:{paymentId}`, `release:{orderId}:{variantId}:{paymentId}:{reason}`, `out:{orderId}:{variantId}`, etc. Operações devem tratar conflito de unique como sucesso idempotente quando payload corresponder.

## 8. Estoque (regras para camada de serviço futura)
- Carrinho não reserva.
- Reserva apenas na geração do pagamento (atômica com criação de Payment/Order conforme fluxo).
- `RESERVE`: incrementa `quantityReserved` somente se `quantityOnHand - quantityReserved >= qty`.
- `RELEASE`: decrementa `quantityReserved`.
- `OUT`: baixa física no envio; ajustar reserva conforme política definida.
- `ADJUSTMENT_IN`/`ADJUSTMENT_OUT`: correção manual auditada com motivo obrigatório.
- Quantidade de movimento sempre positiva; proibir disponível negativo.
- Transações + condição SQL atômica para compras simultâneas.
- Falha de geração de pagamento => libera reserva. Expiração => libera reserva. Cancelamento antes do envio => libera reserva.

## 9. Pagamento atrasado / revisão
- Confirmar pagamento com horário confiável do provedor.
- Se pago após `expiresAt`: encaminhar para `PAYMENT_REVIEW` (pedido) / fluxo administrativo; não expedir automaticamente; não vender duplicado; documentar reembolso quando sem estoque.
- Gateway não integrado.

## 10. E-mail/telefone (aplicação)
- E-mail normalizado (lowercase/trim). Unique existente mantido.
- Telefone E.164 (BR +55). Não tornar unique sem decisão específica.
- Sem novos documentos pessoais.

## 11. Primeira migration (artefato para revisão — NÃO APLICADA)
- Comando de referência (Prisma 7, sem DB): `npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script`
- Saída salva em: `backend/prisma/migrations/20261211010000_init_myller_schema/migration.sql`
- Lock: `backend/prisma/migrations/migration_lock.toml` (`provider = "postgresql"`)
- Revisão do SQL: contém 7 enums, 12 tabelas, 16 FKs, 43 índices/uniques; inclui todos os campos/índices/constraints 4C (shipping snapshot, idempotency keys, generated_at/expires_at, payment_id, AWAITING_SHIPPING/PAYMENT_REVIEW/EXPIRED/ADJUSTMENT_IN/ADJUSTMENT_OUT, unique provider+external_id, index status+expires_at). Sem URLs/credenciais/Neon.
- **Não executado:** `migrate dev`, `migrate deploy`, `db push`, `db execute`, ou qualquer comando com conexão.

## 12. Limitações / pendências para API (próximas etapas)
- Implementar serviços transacionais (checkout/reserva/pagamento/expiração/envio/cancelamento).
- Definir política exata de OUT no envio (consumo de reserva).
- Implementar job/checagem de expiração (Vercel Cron ou equivalente) com idempotência.
- Implementar verificação de assinatura/webhook do gateway (quando autorizado).
- Definir tratamento de unique violation como idempotência no app.
- Validações de domínio: total/shipping consistentes, quantity > 0, reason obrigatório para ajustes, E.164/email normalization.
- Decidir se `Payment.expiresAt` deve ser espelhado no Order para leitura rápida (opcional).
- Considerar unique parcial SQL para `(provider, external_id)` apenas quando external_id não nulo (opcional; unique atual já ajuda).
- Testes de concorrência/integração com DB de teste (quando autorizado).
