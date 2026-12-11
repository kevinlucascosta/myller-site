# Prontidão para publicação — MYLLER

## Estado atual

Branch de trabalho: `feat/animacoes`  
Tag de release: ainda não criada; a tag `v1.0.0` fica condicionada aos gates externos.

## Gates aprovados

- `npm run qa` — testes estruturais, Prettier, ESLint, Stylelint, html-validate e auditoria de fonte.
- `npm audit --audit-level=high` — 0 vulnerabilidades.
- Auditoria de fonte — sem `[CIDADE]`, imagens vazias, links temporários ou URLs de WhatsApp duplicadas; `hardcodedWhiteTokens: 0`.
- Histórico Git — commits atômicos por fase, com branches `refactor/estrutura`, `fix/correcoes`, `feat/modo-escuro` e `feat/animacoes`.

## Gate externo aprovado

- W3C Validator oficial: 0 erros, 0 avisos; 30 mensagens informativas sobre barras finais em elementos void.

## Gates externos pendentes

- Lighthouse mobile com meta mínima de 90 em Performance, Acessibilidade, Boas Práticas e SEO.
- QA visual/funcional em 360, 768, 1024 e 1440 px, nos dois temas e com movimento reduzido.
- Console e rede em navegador real.

O navegador disponível não conseguiu acessar o servidor local `127.0.0.1:4173` e retornou `ERR_CONNECTION_TIMED_OUT`; por isso os gates de navegador não foram marcados como aprovados.

## Antes da publicação

Confirmar os itens de `CONTENT_INPUTS.md`, especialmente cidade/endereço, endpoint real da newsletter, domínio canônico, imagem social aprovada, política de trocas e autorização do catálogo/imagens.
