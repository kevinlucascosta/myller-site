# Regras de Negócio Aprovadas — MYLLER (Etapa 4B)

**Data:** 2026-12-11
**Status:** aprovado para documentação/auditoria de impacto. **Não autoriza** migration, conexão DB, inserção de dados, deploy, alteração de frontend, commit/push ou alteração de `main`.

## 1. Carrinho

- O carrinho **não reserva estoque**.
- O cliente pode manter itens no carrinho por tempo indeterminado.
- Adicionar produto ao carrinho **não altera** `Inventory` (`quantityOnHand` / `quantityReserved`).
- Outros clientes podem comprar as unidades disponíveis enquanto o item está apenas no carrinho.
- O carrinho deve preservar itens mesmo quando ficarem indisponíveis.
- Na finalização, o backend deve **revalidar** disponibilidade, quantidade e preço antes de qualquer efeito colateral.
- Se não houver estoque suficiente, o sistema deve **impedir a geração do pagamento** e informar quais itens estão indisponíveis (e quantidades disponíveis, quando aplicável).

**Implicação:** carrinho é estado de intenção (frontend/sessão), não estado de reserva no banco.

## 2. Reserva de estoque e pagamento

A reserva só acontece quando o cliente solicita a **geração do pagamento**.

### Fluxo aprovado
1. Validar estoque e preços (fonte de verdade no backend).
2. Criar pedido e itens com snapshots.
3. Reservar as unidades **atomicamente** (transação DB).
4. Gerar a solicitação de pagamento.
5. Registrar data/hora da geração e a expiração da tentativa.
6. Definir prazo de pagamento em **exatamente 10 minutos**.
7. Se o pagamento for confirmado dentro do prazo, **preservar a reserva** (e seguir fluxo de confirmação/expedição).
8. Se não for pago dentro do prazo, **expirar a tentativa** e **liberar o estoque reservado**.

### Falhas
- Se a geração do pagamento falhar após reservar, **liberar imediatamente** a reserva (compensação transacional/rotina segura).
- O sistema deve garantir que duas compras simultâneas **não** consigam reservar a mesma unidade.

### Restrição técnica
- **Não** usar `setTimeout` em memória como mecanismo de expiração.
- Planejar solução confiável para ambiente **serverless**: verificação de expiração no acesso/leitura crítica + processamento agendado (cron/job) quando necessário; operações idempotentes.

## 3. Pagamento atrasado

- Validar confirmação usando dados confiáveis do provedor de pagamento (webhook/consulta autenticada; não confiar apenas no cliente).
- Comparar o **horário real de pagamento** (provider) com a expiração da tentativa.
- **Nunca** permitir estoque negativo ou venda duplicada.
- Se o pagamento ocorrer depois da expiração: **encaminhar para revisão administrativa** (não confirmar expedição automaticamente).
- Documentar possibilidade de **reembolso** quando não houver estoque disponível.
- **Integração com gateway ainda não está autorizada**.

## 4. Frete e endereço

- Salvar **snapshot imutável** dos dados de entrega dentro do pedido.
- Manter cadastro de endereços do cliente (`Address`) separado.
- `shippingCents = null` significa **frete não calculado**.
- `shippingCents = 0` significa **frete grátis**.
- `totalCents` deve permanecer **indefinido** enquanto o frete não estiver calculado.
- **Não permitir gerar pagamento** antes de informar o frete e calcular o total final.
- Adicionar status de pedido `AWAITING_SHIPPING`.

## 5. Pedidos

- Gerar código no backend: `MYL-XXXXXXXX`.
- Utilizar gerador aleatório seguro.
- Garantir unicidade no banco e tratar colisões (retry limitado).
- Preservar snapshots de produto, tamanho, preço e endereço.

## 6. Pagamentos

- Cada tentativa terá seu **próprio registro** (`Payment`).
- Não sobrescrever tentativas anteriores.
- Registrar geração, expiração, confirmação e identificador externo.
- **Não armazenar dados de cartão**.
- Acrescentar status `EXPIRED` quando adequado.
- Não presumir gateway antes de decisão futura.

## 7. Clientes

- Normalizar e-mail para minúsculas e remover espaços extras.
- Normalizar telefone em formato **E.164**.
- Coletar somente dados necessários.
- Observar princípios de minimização e proteção de dados da **LGPD**.

## 8. Estoque

- Não reservar no carrinho.
- Reservar somente quando o pagamento for gerado.
- Liberar reserva se o prazo de 10 minutos expirar.
- Baixar estoque físico quando o pedido for **efetivamente enviado**.
- Impedir estoque disponível negativo.
- Implementar operações futuras usando **transações atômicas**.
- Utilizar **idempotência** para evitar movimentações duplicadas.
- Substituir `ADJUSTMENT` por `ADJUSTMENT_IN` e `ADJUSTMENT_OUT`.
- Quantidade registrada sempre positiva.
- Exigir motivo para ajustes manuais.

## 9. Estados/fluxos (resumo)

### Pedido (proposto)
- `DRAFT` (opcional, se usado) → `AWAITING_SHIPPING` (frete pendente) → `PENDING` (aguardando pagamento/geração concluída) → `CONFIRMED`/`PAID` (conforme política) → `PICKING` → `SHIPPED` (baixa física) → `DELIVERED`.
- `CANCELED` em pontos permitidos por regra.
- Pagamento atrasado após expiração: pedido/tentativa para **revisão administrativa** (estado/flag a definir; ver impacto).

### Pagamento
- `PENDING` → `PAID` (dentro do prazo, confirmação válida).
- `PENDING` → `EXPIRED` (prazo encerrado sem pagamento).
- `PENDING`/`EXPIRED` + pagamento tardio real → revisão administrativa (não expedir automaticamente); possível `REFUNDED`/`CANCELED` conforme caso.
- `FAILED` para falha do provedor/geração.

### Estoque
- `RESERVE`: ao gerar pagamento (após validação). `quantityReserved += q`.
- `RELEASE`: ao expirar/cancelar/falha de geração. `quantityReserved -= q`.
- `OUT`: baixa física no envio. `quantityOnHand -= q` e ajuste correspondente da reserva conforme modelo definido.
- `IN`: entrada.
- `ADJUSTMENT_IN` / `ADJUSTMENT_OUT`: correções manuais auditadas.

## 10. Riscos de concorrência

- **Double-reserve:** duas checkouts simultâneos para última unidade. Mitigar com transação, condição SQL atômica (`quantity_on_hand - quantity_reserved >= q`) e lock/`UPDATE ... WHERE` condicional.
- **Expiração x confirmação:** webhook de pagamento chega enquanto job expira. Mitigar com transição de estado idempotente e comparação de timestamps do provedor.
- **Geração de pagamento falha após reserva:** risco de vazamento de reserva. Mitigar com transação + compensação + reconciliação.
- **Colisão de código de pedido:** retry com limite em unique violation.
- **Duplicidade de webhook/movimentação:** chaves de idempotência únicas.
- **Serverless timeout/retry:** handlers devem ser idempotentes e seguros para reexecução.

## 11. Status de implementação no schema (4C)

- Regras acima foram refletidas no schema Prisma (4C) como campos/enums/índices/constraints, sem implementação de serviços transacionais.
- Adicionados: snapshot de entrega no Order + shippingAddressId (SetNull), 	otalCents nullable, idempotencyKey (Order/Payment/InventoryMovement), Payment.generatedAt/expiresAt + índice (status, expiresAt) + unique (provider, externalId), InventoryMovement.paymentId, enums AWAITING_SHIPPING/PAYMENT_REVIEW/EXPIRED/ADJUSTMENT_IN/ADJUSTMENT_OUT.
- Pendências permanecem na camada de serviço/API: transações atômicas, revalidação, geração de código MYL-XXXXXXXX, cálculo de expiração (+10 min), idempotência por conflito, expiração agendada, confirmação por provedor, revisão administrativa e baixa no envio.
