# MYLLER — Planejamento de Banco de Dados (Etapa 2: Auditoria + Modelagem)

> **Status:** planejamento (somente leitura/auditoria). Nenhum modelo Prisma, nenhuma migration/tabela, nenhum dado inserido, nenhum arquivo de frontend alterado.

## 1. Diagnóstico do frontend (estado real)

### 1.1 Arquivos analisados
- `index.html` (estrutura da vitrine, seções, SEO/schema, checkout WhatsApp, formulário newsletter)
- `js/config.js` (WhatsApp, chave do carrinho, endpoint newsletter, mensagens)
- `js/data/products.js` (catálogo e filtros)
- `js/main.js` (renderização, filtros, modal, carrinho, montagem de mensagens WhatsApp)
- `js/modules/catalog.js` (filtro/seleção por seção)
- `js/modules/cart.js` (regras de carrinho)
- `js/modules/product-view.js` (render de produto/preço/mídia)
- `js/modules/newsletter.js` (validação e envio/fallback)
- `js/modules/storage.js` (persistência local)
- `js/modules/whatsapp.js` (link wa.me)
- `README.md`, `CONTENT_INPUTS.md`, `RELEASE_READINESS.md` (contexto funcional)

### 1.2 Funcionamento atual (evidência)

| Área | Comportamento atual | Persistência |
|---|---|---|
| Catálogo | 6 produtos hardcoded em `js/data/products.js`; renderizados em Novidades (`section=drop`), Coleção (`section=colecao`) e Todas as peças. | Arquivo estático no frontend. |
| Filtros | Filtro por categoria (`FILTERS`, 12 entradas: "Todos" + 11 categorias). Busca textual: **não existe**. | Em memória (estado JS). |
| Seleção de produto | Modal exige tamanho antes de adicionar/comprar; quantidade 1–10 no modal. | Em memória. |
| Carrinho | Itens por `id + size + qty`; qty mínima 1, máxima 99; total calculado por `pricePix`. | `localStorage` (`myller_cart_v1`) com fallback em memória. |
| Checkout | Não há checkout interno. Gera mensagem WhatsApp com itens/tamanho/qty/total Pix e pede frete no atendimento. | Sem persistência no backend. |
| Pagamento | Exibido como Pix/cartão no site; valor usado no carrinho é Pix. Sem gateway/registro. | Sem persistência. |
| Frete/endereço | Texto informa envio para todo Brasil e frete mais barato para TO; não há formulário de endereço/CEP/frete. | Sem persistência. |
| Cliente/autenticação | Não existe cadastro/login de cliente no frontend. | Sem persistência. |
| Admin | Não existe área administrativa no frontend. | Sem persistência. |
| Newsletter | Valida e-mail; se `newsletterEndpoint` vazio (estado atual), abre WhatsApp com mensagem. | Sem persistência própria (fallback WhatsApp). |
| Estoque | Não há controle de estoque no frontend. | Sem persistência. |

## 2. Inventário dos dados existentes (frontend)

### 2.1 Produtos (`PRODUCTS` - 6 itens)

Campos observados por produto:
- `id` (slug/string, único) — ex.: `vestido-lua`
- `name` (string)
- `category` (string) — `Conjuntos`, `Blusas`, `Vestidos`
- `priceNormal` (number|null) — presente em 2 produtos
- `pricePix` (number) — presente em todos
- `section` (`drop` | `colecao`)
- `sizes` (array) — todos atualmente `['P','M','G']`
- `image` (URL absoluta, Yampi)
- `localImage` (path local WebP 480)
- `srcset` (string com 480w/800w)
- `description` (string)

| id | Categoria | Seção | priceNormal | pricePix | Tamanhos |
|---|---|---|---:|---:|---|
| conjunto-alfaiataria-marrom | Conjuntos | colecao | 120.00 | 89.90 | P,M,G |
| conjunto-livia | Conjuntos | colecao | null | 110.00 | P,M,G |
| conjunto-lyris | Conjuntos | colecao | null | 110.00 | P,M,G |
| blusa-alca-fina | Blusas | drop | null | 45.00 | P,M,G |
| vestido-lua | Vestidos | drop | null | 100.00 | P,M,G |
| vestido-mavi-azul-degrade | Vestidos | drop | 145.00 | 99.99 | P,M,G |

### 2.2 Categorias/filtros (`FILTERS`)
`Todos, Vestidos, Conjuntos, Blusas, Shorts, Macaquinho, Bodys, Cropped, Saia, Corset, Biquínis, Calças`.
- Categorias com produtos hoje: **Vestidos, Conjuntos, Blusas**.
- Demais categorias existem apenas como filtro/UI (sem produtos no catálogo atual).

### 2.3 Campos NÃO encontrados no frontend (não inventar)
- Cores/variante por cor.
- SKU.
- Estoque/quantidade disponível.
- Peso/dimensões.
- CPF, data de nascimento, endereço de cliente.
- Pedido persistido, status de pedido, número de pedido.
- Pagamento transacional (gateway, ID, status real).
- Cupom/desconto.
- Usuário admin/login.
- Busca textual.

## 3. Proposta de entidades (PostgreSQL / Prisma 7)

> Convenção proposta: IDs UUID (`@db.Uuid`), timestamps `created_at`/`updated_at`, dinheiro em centavos (`Int`), slugs únicos, soft delete via `is_active` quando útil.

### 3.1 Núcleo de catálogo (necessário para substituir hardcode)

#### `categories`
- `id` UUID PK
- `name` String (único) — ex. "Vestidos"
- `slug` String (único) — ex. "vestidos"
- `sort_order` Int (default 0)
- `is_active` Boolean (default true)
- timestamps

#### `products`
- `id` UUID PK
- `external_key` String único (mapeia `id` atual do frontend, ex. `vestido-lua`) — **chave de migração**
- `name` String
- `slug` String único
- `category_id` FK -> categories
- `description` String? (Text)
- `section` Enum `ProductSection` (`DROP`, `COLECAO`) (evidência: `drop/colecao`)
- `price_pix_cents` Int (obrigatório)
- `price_normal_cents` Int? (opcional; evidência: `priceNormal` null)
- `is_active` Boolean
- timestamps

#### `product_images`
- `id` UUID PK
- `product_id` FK -> products
- `url` String (URL remota atual)
- `local_path` String? (ex. `assets/img/products/...webp`)
- `srcset` String?
- `alt_text` String?
- `position` Int (default 0)
- `is_primary` Boolean (default false)
- timestamps
*Justificativa:* frontend já possui image/localImage/srcset; normaliza para múltiplas imagens futuras sem perder dados atuais.

#### `sizes` (catálogo de tamanhos)
- `id` UUID PK
- `label` String único (`P`, `M`, `G`, `GG`...)
- `sort_order` Int

#### `product_variants` (variação vendável)
- `id` UUID PK
- `product_id` FK -> products
- `size_id` FK -> sizes (nullable no modelo, mas obrigatório no uso atual)
- `color_name` String? (não existe hoje; futuro)
- `sku` String único? (não existe hoje; obrigatório quando operação exigir)
- `price_pix_cents` Int? (override opcional; default = produto)
- `price_normal_cents` Int?
- `is_active` Boolean
- timestamps
- Unique sugerido: `(product_id, size_id, color_name)`

#### `inventory`
- `id` UUID PK
- `variant_id` FK único -> product_variants (1:1)
- `quantity_on_hand` Int (default 0)
- `quantity_reserved` Int (default 0)
- `min_stock` Int (default 0)
- timestamps
*Regra:* estoque real = `on_hand - reserved`; não inventar estoque inicial real (definir política na migração).

### 3.2 Clientes e endereços (futuro/necessário para e-commerce)

#### `customers`
- `id` UUID PK
- `full_name` String
- `email` String? único (normalizado)
- `phone` String? (WhatsApp, importante no contexto atual)
- `document` String? (CPF/CNPJ) — **sensível/LGPD**
- `is_active` Boolean
- timestamps

#### `addresses`
- `id` UUID PK
- `customer_id` FK -> customers
- `label` String? (casa/trabalho)
- `recipient_name` String?
- `phone` String?
- `cep` String
- `street` String
- `number` String
- `complement` String?
- `district` String
- `city` String
- `state` String(2)
- `country` String default 'BR'
- `is_default` Boolean default false
- timestamps

### 3.3 Usuários administrativos (backend/admin)

#### `admin_users`
- `id` UUID PK
- `name` String
- `email` String único
- `password_hash` String (nunca senha em texto)
- `role` Enum `AdminRole` (`ADMIN`, `MANAGER`, `OPERATOR`) — mínimo ADMIN
- `is_active` Boolean
- `last_login_at` DateTime?
- timestamps

### 3.4 Pedidos e pagamentos

#### `orders`
- `id` UUID PK
- `code` String único (legível, ex. MYL-2026-000001)
- `customer_id` FK? -> customers (nullable para pedido WhatsApp/guest)
- `status` Enum `OrderStatus` (`DRAFT`,`PENDING`,`CONFIRMED`,`PAID`,`PICKING`,`SHIPPED`,`DELIVERED`,`CANCELED`)
- `channel` Enum `OrderChannel` (`WHATSAPP`,`WEB`) — estado atual sugere WHATSAPP
- `currency` String default 'BRL'
- `subtotal_cents` Int
- `discount_cents` Int default 0
- `shipping_cents` Int default 0
- `total_cents` Int
- `payment_method` Enum? (`PIX`,`CARD`,`OTHER`)
- `payment_status` Enum `PaymentStatus` (`PENDING`,`PAID`,`FAILED`,`REFUNDED`,`CANCELED`)
- `customer_note` String?
- `admin_note` String?
- timestamps

#### `order_items`
- `id` UUID PK
- `order_id` FK -> orders
- `product_id` FK? -> products
- `variant_id` FK? -> product_variants
- `product_name_snapshot` String
- `sku_snapshot` String?
- `size_snapshot` String?
- `color_snapshot` String?
- `unit_price_cents` Int
- `quantity` Int
- `line_total_cents` Int

#### `payments`
- `id` UUID PK
- `order_id` FK -> orders
- `provider` String (ex. `manual`, `whatsapp`, futuro gateway)
- `method` Enum (`PIX`,`CARD`,`OTHER`)
- `status` Enum (`PENDING`,`PAID`,`FAILED`,`REFUNDED`,`CANCELED`)
- `amount_cents` Int
- `external_id` String? (id gateway)
- `paid_at` DateTime?
- `metadata` Json?
- timestamps

#### `inventory_movements` (auditoria de estoque)
- `id` UUID PK
- `variant_id` FK -> product_variants
- `order_id` FK? -> orders
- `type` Enum (`IN`,`OUT`,`RESERVE`,`RELEASE`,`ADJUSTMENT`)
- `quantity` Int
- `reason` String?
- `created_by_admin_user_id` FK? -> admin_users
- `created_at` DateTime

## 4. Relacionamentos (ER)

```mermaid
erDiagram
    CATEGORIES ||--o{ PRODUCTS : has
    PRODUCTS ||--o{ PRODUCT_IMAGES : has
    PRODUCTS ||--o{ PRODUCT_VARIANTS : has
    SIZES ||--o{ PRODUCT_VARIANTS : defines
    PRODUCT_VARIANTS ||--|| INVENTORY : tracks
    PRODUCT_VARIANTS ||--o{ INVENTORY_MOVEMENTS : logs
    CUSTOMERS ||--o{ ADDRESSES : owns
    CUSTOMERS ||--o{ ORDERS : places
    ORDERS ||--o{ ORDER_ITEMS : contains
    ORDERS ||--o{ PAYMENTS : has
    PRODUCTS ||--o{ ORDER_ITEMS : referenced
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : referenced
    ADMIN_USERS ||--o{ INVENTORY_MOVEMENTS : creates
    ORDERS ||--o{ INVENTORY_MOVEMENTS : relates
```

Cardinalidades chave:
- Category 1:N Product
- Product 1:N ProductImage
- Product 1:N ProductVariant
- Size 1:N ProductVariant
- ProductVariant 1:1 Inventory
- Customer 1:N Address / 1:N Order
- Order 1:N OrderItem / 1:N Payment / 1:N InventoryMovement
- ProductVariant 1:N InventoryMovement / 1:N OrderItem

## 5. Regras de negócio identificadas

- Preço exibido no carrinho atual: **Pix** (`pricePix`). `priceNormal` pode ser nulo.
- Tamanho é obrigatório para adicionar/comprar.
- Quantidade por item: min 1, max 99 no carrinho; modal limita incremento a 10.
- Item de carrinho é único por combinação produto+tamanho.
- Total atual é soma de `pricePix * qty` (centavos no cálculo JS).
- Frete não é calculado no site; pedido atual depende de atendimento WhatsApp.
- Checkout atual não cria pedido interno nem pagamento confirmado.
- Sem estoque no frontend: backend deve definir política antes de bloquear venda.
- Categorias de UI incluem categorias sem produtos (não remover automaticamente).
- Dados sensíveis futuros (nome, telefone, e-mail, endereço, CPF) exigem minimização/LGPD.

## 6. Compatibilidade Prisma 7 / PostgreSQL (Neon)

- Compatível: UUID, enums, relações, unique/index, Int para centavos, Json em `payments.metadata`.
- Recomendação: usar `Int` em centavos para dinheiro (evita float; alinhado ao JS atual).
- Prisma 7 já preparado no backend (`prisma-client` + adapter `pg` + `prisma.config.ts`).
- Migrations futuras devem usar URL direta (já previsto em `prisma.config.ts`).

## 7. Dúvidas pendentes (antes da implementação)

1. O estoque será controlado por unidade real (por tamanho/cor) ou apenas "disponível/indisponível"?
2. Cores existem no negócio? (frontend atual não tem campo cor)
3. SKU já existe fora do site ou será gerado pelo sistema?
4. O checkout continuará por WhatsApp na fase 1 do backend ou haverá checkout web?
5. Preço principal será Pix, cartão ou ambos com regras distintas?
6. Frete: cálculo manual no WhatsApp, tabela fixa, ou integração futura (CEP)?
7. Pedidos criados por WhatsApp serão registrados manualmente no admin ou automaticamente?
8. Quais status de pedido/pagamento a operação realmente usa?
9. Cadastro de cliente será obrigatório? Quais dados mínimos (nome/telefone)?
10. Haverá cupons/desconto na primeira versão?
11. "Newsletter" será persistida em banco ou mantida via WhatsApp/endpoint externo?
12. Imagens continuarão em URLs externas/Yampi + assets locais, ou haverá upload?

## 8. Sequência recomendada de implementação

1. **Etapa 3A (catálogo mínimo):** `categories`, `sizes`, `products`, `product_images`, `product_variants`, `inventory` (somente estrutura) + importação dos 6 produtos atuais.
2. **Etapa 3B (admin):** `admin_users` (auth admin separada).
3. **Etapa 3C (pedidos):** `customers`, `addresses`, `orders`, `order_items`, `payments`.
4. **Etapa 3D (estoque auditável):** `inventory_movements` e regras transacionais.
5. **API:** catálogo público primeiro; depois admin; depois carrinho/pedido.
6. **Integração frontend:** somente após contrato API estável e autorização.

## 9. Confirmação de limites
- Nenhum modelo Prisma criado/alterado.
- Nenhuma migration/tabela criada/executada.
- Nenhum dado inserido no banco.
- Nenhum arquivo de frontend alterado.
- Nenhum deploy/commit/push/credencial alterada.
