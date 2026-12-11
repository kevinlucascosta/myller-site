# Prontidão para publicação — MYLLER

## Estado atual

Branch de produção: `main`

Tag de release: `v1.0.0` será criada no commit desta atualização.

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
- Projeto Vercel conectado ao repositório; o deploy de produção está configurado para `main`.
- Site de produção acessível publicamente sem login: `https://myller-site.vercel.app/`.
- Console do site publicado: 0 erros e 0 avisos.
- GitHub Pages desativado; Vercel é o destino de hospedagem escolhido.

O último Lighthouse local usou HTTP e registrou cinco requisições inseguras. A proprietária dispensou a otimização Lighthouse como requisito para esta publicação.

## Publicação

O código está em [kevinlucascosta/myller-site](https://github.com/kevinlucascosta/myller-site), e o domínio padrão `myller-site.vercel.app` está ligado ao deploy Vercel. O convite para `aureliosousaif-ops` foi enviado e aguarda aceitação. Os dados descritos em `CONTENT_INPUTS.md` não bloqueiam esta entrega.
