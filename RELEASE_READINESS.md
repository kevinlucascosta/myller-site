# Prontidão para publicação — MYLLER

## Estado atual

Branch de trabalho: `feat/animacoes`  
Tag de release: ainda não criada; a tag `v1.0.0` fica condicionada aos gates externos.

## Gates aprovados

- `npm run qa` — testes estruturais, Prettier, ESLint, Stylelint, html-validate e auditoria de fonte.
- `npm audit --audit-level=high` — 0 vulnerabilidades.
- Auditoria de fonte — sem `[CIDADE]`, imagens vazias, links temporários ou URLs de WhatsApp duplicadas; `hardcodedWhiteTokens: 0`.
- Histórico Git — commits atômicos por fase, com branches `refactor/estrutura`, `fix/correcoes`, `feat/modo-escuro` e `feat/animacoes`.
- Identidade visual — nova paleta aplicada nos tokens, mapa, superfícies, topbar e temas claro/escuro.
- Assets — seis produtos com WebP local responsivo (`srcset`/`sizes`) e fontes oficiais self-hosted.

## Gate externo aprovado

- W3C Validator oficial: 0 erros, 0 avisos; 30 mensagens informativas sobre barras finais em elementos void.

## Gates externos pendentes

- Lighthouse mobile com meta mínima de 90 em Performance, Acessibilidade, Boas Práticas e SEO.
- QA visual/funcional em 360, 768, 1024 e 1440 px, nos dois temas e com movimento reduzido.
- Console e rede em navegador real.

O Lighthouse foi executado localmente com 85 em Performance, 100 em Acessibilidade, 81 em Boas práticas e 100 em SEO. Performance ainda foi afetada pelo ambiente de auditoria; Boas práticas marca HTTP local como não seguro. Confirmar novamente em HTTPS publicado, sem extensões injetadas, antes de marcar o gate final.

## Antes da publicação

Confirmar os itens de `CONTENT_INPUTS.md`, especialmente cidade/endereço, endpoint real da newsletter, domínio canônico, imagem social aprovada, política de trocas e autorização do catálogo/imagens.
