# Plano de refatoração — MYLLER

> Estado: o plano foi executado até a branch `feat/animacoes`. A separação de CSS, configuração/catalogo em ES modules, tema, animações, correções de acessibilidade e gates estruturais estão versionados. Os gates que dependem de navegador/serviços externos continuam pendentes conforme `QA_CHECKLIST.md`.

Este plano transforma o documento original em módulos profundos, mantendo o comportamento público durante a migração. A regra é extrair primeiro, verificar depois, e só então corrigir o comportamento; assim cada mudança pode ser atribuída a um commit pequeno.

## Mapa do monólito atual

| Origem no `index.html` | Novo módulo                                            | Interface mínima                            | Verificação                        |
| ---------------------- | ------------------------------------------------------ | ------------------------------------------- | ---------------------------------- |
| Linhas 41–208          | `css/tokens.css`, `css/base.css`, `css/components.css` | Tokens semânticos e classes BEM             | Contraste, regressão visual        |
| Linhas 210–389         | `css/sections.css`                                     | Layout de cada seção                        | 360/768/1024/1440 px               |
| Linhas 390–482         | `css/overlays.css`, `js/modules/overlays.js`           | `open(layer)`, `close(layer)`, `closeAll()` | Escape, foco, inert, scroll lock   |
| Linhas 483–533         | `css/components.css`, `css/animations.css`             | Estados visuais                             | Reduced motion, teclado            |
| Linhas 534–540         | `css/animations.css`                                   | Media query/feature flag                    | Conteúdo visível sem JS            |
| Linhas 889–907         | `js/data/products.js`                                  | Catálogo validado                           | IDs, preços, tamanhos, imagens     |
| Linhas 909–940         | `js/config.js`, `js/modules/storage.js`                | Configuração e storage versionado           | Quota, dados corrompidos           |
| Linhas 1015–1074       | `js/modules/navigation.js`                             | `initNavigation()`                          | Scrollspy, âncoras, histórico      |
| Linhas 1077–1169       | `js/modules/catalog.js`, `js/modules/filters.js`       | `renderCatalog(state)`                      | Filtro, empty state, escape        |
| Linhas 1180–1264       | `js/modules/product-modal.js`                          | `openProduct(id)`                           | Tamanho, quantidade, foco          |
| Linhas 1266–1349       | `js/modules/cart.js`                                   | `createCartStore()`                         | Persistência, total, WhatsApp      |
| Linhas 1350–1373       | `js/modules/newsletter.js`                             | `subscribe(email)`                          | Endpoint real, erro, consentimento |
| Linhas 1375–1390       | `js/modules/reveal.js`                                 | `observeReveals(root)`                      | Fallback, reduced motion           |
| Linhas 1391–1442       | `js/modules/topbar.js`, `js/modules/scroll-effects.js` | Efeitos opt-in                              | Pausa, rAF, performance            |
| Linhas 1444–1454       | `js/main.js`                                           | `bootstrap()`                               | Failsafe, erro, prontidão          |

## Contratos de módulos

### `config.js`

Exporta somente dados públicos da loja e URLs configuráveis. Nenhum módulo deve repetir número de WhatsApp, redes sociais, URL canônica ou endpoint de newsletter.

### `products.js`

Exporta `PRODUCTS` imutável e `FILTERS` derivados/validados. Cada produto precisa de `id`, `name`, `category`, `description`, `sizes`, `pricePix`, `priceNormal`, `image`, `srcset` e `alt`. Produtos sem imagem real falham na validação de publicação.

### `storage.js`

Expõe `read(key, schema, fallback)` e `write(key, value, schema)`. O módulo versiona o formato, limita tamanho, captura exceções e devolve um resultado explícito de persistência; nenhum consumidor interpreta falha como sucesso.

### `cart.js`

Expõe operações por produto/tamanho (`add`, `increment`, `decrement`, `remove`, `getSnapshot`, `getTotal`). O estado externo recebe apenas um snapshot imutável. O WhatsApp é um adaptador de saída e não uma fonte de verdade de preço/estoque.

### `overlays.js`

Expõe uma única interface de camada. Ao abrir: aplica `inert` no fundo, trava rolagem, define `aria-hidden`, captura foco e cancela timers pendentes. Ao fechar: desfaz esses estados e restaura foco somente se o gatilho ainda estiver conectado.

### `theme.js`

Expõe `getTheme()`, `setTheme(theme)` e `toggleTheme()`. O módulo resolve preferência do sistema até existir escolha explícita, grava a escolha, atualiza `aria-pressed`/rótulo e sincroniza `meta[name="theme-color"]`.

### `scroll-effects.js`

Centraliza barra de progresso, reveal e texto progressivo. Usa `IntersectionObserver`/CSS scroll-driven quando disponível, `requestAnimationFrame` como fallback e nenhuma leitura de layout em loop sem necessidade. `prefers-reduced-motion` torna o conteúdo imediatamente visível e desativa transformações.

## Sequência de implementação

1. Extrair CSS e JavaScript sem alterar markup ou comportamento; verificar no navegador.
2. Extrair dados/configuração e adicionar validação; verificar renderização e WhatsApp.
3. Corrigir inicialização, storage, foco, `inert`, rótulos e links quebrados.
4. Adicionar SEO, JSON-LD e pipeline de imagens após confirmação dos dados.
5. Introduzir tokens semânticos e tema escuro com teste de contraste.
6. Introduzir reveal/texto progressivo/barra de progresso; somente depois avaliar 3D sutil.
7. Adicionar lint, testes, Lighthouse, validação W3C e QA manual.

## Commits e branches previstos

- `refactor/estrutura`: extração sem mudança de comportamento.
- `fix/correcoes`: bugs funcionais, acessibilidade, SEO e conteúdo.
- `feat/modo-escuro`: tokens, preferência, controle e contraste.
- `feat/animacoes`: rolagem progressiva, texto e 3D com fallback.

Cada commit deve ser reversível e conter uma única mudança verificável. A tag `v1.0.0` só será criada após os critérios de aceite e os testes documentados passarem.
