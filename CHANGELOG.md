# Changelog

## Não publicado

### Identidade visual e performance

- Atualizada a paleta para preto profundo `#0B1017`, azul petróleo `#285C80`, azul claro `#A8D5EA`, dourado `#D5B85A`, grafite `#242B32` e branco azulado `#DCE8EF`.
- Self-hostadas as fontes Cormorant Garamond e Inter, mantendo a tipografia da marca sem dependência de Google Fonts em runtime.
- Geradas versões WebP locais em 480/800 px para as seis imagens de produto, com `srcset` e `sizes`.
- Corrigidos contrastes do rodapé, citação, preços e elementos de apoio no tema escuro; Lighthouse local registrou Acessibilidade 100.

### Tema escuro

- Adicionados tokens semânticos e variantes de superfície para o tema escuro.
- Adicionado controle acessível de alternância, persistência de preferência e sincronização de `theme-color`.
- Adicionado bootstrap no `<head>` para evitar flash inicial do tema claro.

### Animações

- Adicionada barra de progresso de leitura com `requestAnimationFrame`.
- Adicionado texto progressivo em trechos-chave, mantendo uma versão completa para leitores de tela.
- Adicionada profundidade 3D sutil no mapa do hero e na moldura “Sobre”.
- Todos os efeitos são neutralizados por `prefers-reduced-motion`.

Nota: o W3C Validator oficial foi aprovado sem erros ou avisos; a validação visual e Lighthouse continuam pendentes por dependerem de um ambiente de navegador com acesso HTTP local.

### Correções funcionais e SEO

- Adicionados canonical, Open Graph, Twitter Card e JSON-LD `ClothingStore`.
- Substituídos placeholders de produto por seis fontes de imagem verificadas no catálogo público.
- Newsletter deixou de simular persistência local; usa endpoint configurável ou encaminhamento explícito pelo WhatsApp.
- Link de trocas e devoluções passou a encaminhar consulta pelo WhatsApp.
- Endereço incompleto foi removido até confirmação da cidade.

### Estrutura modular

- Extraídos dados de produtos para `js/data/products.js`.
- Extraída configuração pública para `js/config.js`.
- Extraída a aplicação principal para `js/main.js`.
- Dividido o CSS em tokens, base, componentes, seções, overlays, elementos flutuantes e animações.
- Removidos estilos inline fixos de ícones, título, rodapé e preço da sacola; permanecem apenas variáveis inline de animação.
- Centralizadas as URLs de WhatsApp em `js/main.js` e adicionada uma região semântica ao rodapé.
- Convertidos o bootstrap principal, a configuração e o catálogo para ES modules com imports explícitos.
- Adicionadas dimensões reservadas e `decoding="async"` às imagens, redução de blur em telas pequenas e pausa do topbar ao passar o mouse ou receber foco.
- Extraídos os adaptadores de storage seguro e construção de links do WhatsApp para módulos independentes.
- Adicionado Schema.org `ItemList` com seis entidades `Product`, preços Pix e imagens correspondentes ao catálogo.
- Adicionado controle de pausa/retomada acessível para as mensagens rotativas do topbar.
- Adicionado `package.json`/lockfile e ajustadas as configurações para que Prettier, ESLint e Stylelint executem de forma reproduzível.
- Corrigido o estado inicial de overlays para que camadas fechadas sejam `inert` e apenas a camada ativa aceite interação.
- Adicionado `html-validate` como gate local complementar ao validador W3C.
- Consolidado o comando `npm run qa` para executar testes, formatação, lint e auditoria em sequência.
- Verificadas as dependências de desenvolvimento com `npm audit --audit-level=high` sem vulnerabilidades.
- Adicionado `RELEASE_READINESS.md` com evidências dos gates aprovados e pendências externas.

### Documentação e baseline

- Preservado o HTML original da vitrine MYLLER no commit inicial.
- Adicionada a análise técnica com prioridades, evidências e plano de refatoração.
- Criada a branch `refactor/estrutura` para separar a evolução do baseline.
- Adicionados README e regras iniciais de exclusão de artefatos locais.
