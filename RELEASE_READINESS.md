# Prontidão para publicação — MYLLER

## Estado atual

Branch de trabalho: `feat/animacoes`  
Tag de release: ainda não criada.

## Gates aprovados

- `npm run qa` — testes estruturais, Prettier, ESLint, Stylelint, html-validate e auditoria de fonte.
- `npm audit --audit-level=high` — 0 vulnerabilidades.
- Auditoria de fonte — sem `[CIDADE]`, imagens vazias, links temporários ou URLs de WhatsApp duplicadas; `hardcodedWhiteTokens: 0`.
- Histórico Git — commits atômicos por fase, com branches `refactor/estrutura`, `fix/correcoes`, `feat/modo-escuro` e `feat/animacoes`.
- Identidade visual — nova paleta aplicada nos tokens, mapa, superfícies, topbar e temas claro/escuro.
- Assets — seis produtos com WebP local responsivo (`srcset`/`sizes`) e fontes oficiais self-hosted.

## Gate externo aprovado

- W3C Validator oficial: 0 erros, 0 avisos; 30 mensagens informativas sobre barras finais em elementos void.

## Evidências e limites conhecidos

- QA visual/funcional completo em todos os viewports, temas e movimento reduzido não foi concluído.
- A última auditoria Lighthouse local marcou 75/100/81/100 (Performance/Acessibilidade/Boas práticas/SEO); não é gate desta entrega conforme orientação da proprietária.
- Git remoto e serviço de hospedagem ainda não configurados.

O último Lighthouse local usou HTTP e registrou cinco requisições inseguras. A proprietária dispensou a otimização Lighthouse como requisito para esta publicação.

## Próximos passos de publicação

O checkout não tem `git remote` configurado e não foi encontrado um repositório MYLLER na conta GitHub conectada. Definir/criar o repositório de destino, enviar a branch e escolher o serviço de hospedagem para o deploy HTTPS. Os dados descritos em `CONTENT_INPUTS.md` não bloqueiam estes passos.
