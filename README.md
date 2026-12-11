# MYLLER — moda feminina

## Estado do projeto

O repositório começa com o HTML original preservado no commit `74963bd`. A análise técnica da Fase 1 está em [ANALISE.md](ANALISE.md). A refatoração ainda não foi aplicada.

## Objetivo

Evoluir a vitrine MYLLER mantendo a identidade visual, o fluxo de compra pelo WhatsApp, a sacola persistida e a acessibilidade existente, enquanto o código é separado em módulos testáveis. O plano inclui tema escuro, SEO/social metadata, imagens reais, animações de rolagem progressivas e efeitos 3D sutis com fallback e `prefers-reduced-motion`.

## Como executar o estado atual

O baseline é um documento HTML sem dependências obrigatórias. Sirva a pasta por HTTP para evitar limitações de `file://`:

```powershell
npx serve .
```

Depois, abra a URL local informada pelo servidor. A versão refatorada manterá uma opção equivalente sem exigir framework.

## Paleta

O azul de marca `#275A85` permanece preservado. Para detalhes escuros foi adotado um único azul-preto, `#111820` (`--night`), usado com moderação em tipografia de apoio, ícones e divisórias.

## Estrutura planejada

```text
index.html
assets/
  brand/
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

Na versão modular, cada produto será cadastrado em `js/data/products.js` com identificador estável, nome, categoria, descrição, tamanhos, preço Pix, preço normal, imagem principal, variantes responsivas e texto alternativo. Um validador deverá rejeitar IDs duplicados, preços inválidos, tamanhos vazios e imagens ausentes.

## Verificação prevista

A entrega final deverá documentar lint, validação HTML, testes de comportamento, Lighthouse mobile e QA manual em 360, 768, 1024 e 1440 px, nos dois temas e com movimento reduzido.

## Ferramentas de qualidade

As configurações mínimas de Prettier, ESLint flat config e Stylelint já estão versionadas. As dependências serão adicionadas quando a estrutura modular for implementada, evitando introduzir um gerenciador ou dependências no baseline original.

O teste estrutural sem dependências externas pode ser executado com:

```powershell
node tests/quality.mjs
```
