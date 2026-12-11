# MYLLER — moda feminina

## Estado do projeto

O repositório começa com o HTML original preservado no commit `74963bd`. A análise técnica da Fase 1 está em [ANALISE.md](ANALISE.md). A versão atual já está modularizada na branch `feat/animacoes`, com tema escuro, animações progressivas, efeitos 3D sutis e testes estruturais.

## Objetivo

Evoluir a vitrine MYLLER mantendo a identidade visual, o fluxo de compra pelo WhatsApp, a sacola persistida e a acessibilidade existente, enquanto o código é separado em módulos testáveis. O plano inclui tema escuro, SEO/social metadata, imagens reais, animações de rolagem progressivas e efeitos 3D sutis com fallback e `prefers-reduced-motion`.

## Como executar

O baseline é um documento HTML sem dependências obrigatórias. Sirva a pasta por HTTP para evitar limitações de `file://`:

```powershell
node scripts/serve-local.mjs . 4173
```

Depois, abra `http://127.0.0.1:4173/` no navegador. O servidor é apenas para desenvolvimento e não exige framework ou dependências de runtime.

## Paleta

O sistema visual usa a nova paleta MYLLER: preto profundo `#0B1017`, azul petróleo `#285C80`, azul claro `#A8D5EA`, dourado `#D5B85A`, grafite `#242B32` e branco azulado `#DCE8EF`. Os tokens semânticos preservam contraste e permitem alternância entre os temas. O bootstrap principal, a configuração e o catálogo usam ES modules nativos do navegador.

## Estrutura atual

```text
index.html
assets/
  brand/
  fonts/
  img/
  icons/
css/
  tokens.css
  base.css
  components.css
  sections.css
  overlays.css
  animations.css
  themes.css
js/
  main.js
  config.js
  data/products.js
  modules/
ANALISE.md
CHANGELOG.md
README.md
```

## Dados e conteúdo pendentes

Antes da publicação, confirmar cidade/endereço, destino real da newsletter, URL canônica, política de trocas e catálogo autorizado. As imagens e produtos observados no catálogo público devem ser importados somente após validação da proprietária/licença.

## Cadastro de produtos

Cada produto é cadastrado em `js/data/products.js` com identificador estável, nome, categoria, descrição, tamanhos, preço Pix, preço normal, imagem principal, variantes responsivas e texto alternativo. O teste estrutural valida a quantidade e a presença das imagens do catálogo.

## Publicação

Publique a pasta inteira em qualquer hospedagem estática que sirva `index.html` por HTTPS. Antes do deploy, revise `js/config.js`, confirme os dados em `CONTENT_INPUTS.md`, execute `node tests/quality.mjs` e faça a validação visual/funcional descrita em `QA_CHECKLIST.md`. Não inclua arquivos de ambiente, credenciais ou artefatos de desenvolvimento.

## Verificação prevista

A entrega final deverá documentar lint, validação HTML, testes de comportamento, Lighthouse mobile e QA manual em 360, 768, 1024 e 1440 px, nos dois temas e com movimento reduzido.

## Ferramentas de qualidade

As configurações mínimas de Prettier, ESLint flat config, Stylelint e html-validate estão versionadas. O W3C Validator oficial já foi executado sem erros ou avisos. A execução local do Lighthouse mobile registrou 85 em Performance, 100 em Acessibilidade, 81 em Boas práticas e 100 em SEO; os scores de Performance/Boas práticas ainda precisam ser confirmados em HTTPS publicado, sem a interferência de extensões do ambiente.

O teste estrutural sem dependências externas pode ser executado com:

```powershell
npm install
npm test
npm run format:check
npm run lint
npm run qa
```

`npm run lint` inclui ESLint, Stylelint e uma validação HTML local. Essa última complementa, mas não substitui, o validador W3C oficial.
`npm run qa` executa todos os gates automatizados em sequência.
O estado de publicação e as evidências de cada gate estão em [RELEASE_READINESS.md](RELEASE_READINESS.md).
