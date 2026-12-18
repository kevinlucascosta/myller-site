# Contrato da API — MYLLER (Planejado)

## 1. Base

- Prefixo da API: `/api/v1`
- Formato: JSON (`Content-Type: application/json; charset=utf-8`)
- Moeda: BRL
- Valores monetários: inteiros em centavos (`pricePixCents`, `totalCents`, etc.) para evitar erro de arredondamento.

## 2. Convenção de endpoints

- Recursos no plural: `/products`, `/orders`, `/carts`, `/coupons`.
- Identificadores: UUID interno; produtos também podem ser consultados por `slug` público.
- Métodos:
  - `GET` leitura
  - `POST` criação/ações
  - `PATCH` atualização parcial
  - `DELETE` remoção/desativação (conforme regra)
- Versionamento por URL: `/api/v1`.

## 3. Formato padrão de resposta (sucesso)

```json
{
  "success": true,
  "data": {},
  "meta": {
    "requestId": "uuid-opcional"
  }
}
```

Lista paginada:

```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 6,
    "totalPages": 1
  }
}
```

## 4. Formato padrão de erro

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos.",
    "details": [
      { "field": "email", "message": "E-mail inválido." }
    ]
  }
}
```

Códigos previstos (exemplos): `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `UNPROCESSABLE_ENTITY`, `INTERNAL_ERROR`.

## 5. Paginação e filtros

- Paginação: `?page=1&limit=20` (limite máximo será definido na implementação).
- Ordenação (quando aplicável): `?sort=createdAt&order=desc`.
- Filtros por query string (ex.: `/products?category=vestidos&section=DROP&search=lua&active=true`).

## 6. Autenticação (futura)

- Cadastro/login com e-mail e senha.
- Senha armazenada com hash (`bcrypt`).
- Acesso autenticado via JWT Bearer:

```http
Authorization: Bearer <access_token>
```

- Refresh token para renovação de sessão (estratégia detalhada na implementação).
- RBAC:
  - `CUSTOMER`: acessa próprios dados/carrinho/pedidos.
  - `ADMIN`: gerencia catálogo, estoque, cupons e pedidos.

## 7. Endpoints planejados (resumo)

### Públicos / catálogo
- `GET /api/v1/health`
- `GET /api/v1/products`
- `GET /api/v1/products/:slug`
- `GET /api/v1/categories`
- `GET /api/v1/products/:id/variants`

### Auth
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`

### Carrinho / checkout
- `POST /api/v1/carts`
- `GET /api/v1/carts/:id`
- `POST /api/v1/carts/:id/items`
- `PATCH /api/v1/carts/:id/items/:itemId`
- `DELETE /api/v1/carts/:id/items/:itemId`
- `POST /api/v1/carts/:id/apply-coupon`
- `POST /api/v1/carts/:id/checkout`

### Pedidos / pagamentos / endereços / cupons
- `POST /api/v1/orders`
- `GET /api/v1/orders/:id`
- `PATCH /api/v1/orders/:id/status` (admin)
- `POST /api/v1/orders/:id/payments`
- `GET /api/v1/addresses` / `POST /api/v1/addresses` / `PATCH /api/v1/addresses/:id`
- `POST /api/v1/coupons/validate`
- `POST|PATCH|GET /api/v1/coupons` (admin)

## 8. Exemplo (resumo de produto)

```json
{
  "id": "uuid",
  "slug": "vestido-lua",
  "name": "Vestido Lua",
  "category": { "name": "Vestidos", "slug": "vestidos" },
  "pricePixCents": 10000,
  "priceNormalCents": null,
  "sizes": ["P", "M", "G"],
  "imageUrl": "https://...",
  "localImageUrl": "assets/img/products/vestido-lua-480.webp",
  "srcset": "assets/img/products/vestido-lua-480.webp 480w, assets/img/products/vestido-lua-800.webp 800w"
}
```

## 9. Observações

- Contrato sujeito a refinamento nas próximas etapas (antes da implementação dos endpoints).
- Nenhum endpoint foi implementado na Etapa 0.
- O frontend atual não é alterado nesta etapa.