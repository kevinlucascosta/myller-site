# Checklist de QA — MYLLER

## Evidência da última execução

Em 2026-12-11, com o servidor local ativo, o console do Brave ficou com 0 mensagens após recarga da página. O Lighthouse integrado ao Chrome, em modo mobile e quatro categorias, registrou Performance 75, Acessibilidade 100, Boas práticas 81 e SEO 100. O relatório indicou FCP 3.453 ms, LCP 3.679 ms, TBT 0 ms e CLS 0,172. Insights: 2.140 ms estimados em solicitações que bloqueiam renderização; 174 KiB em oportunidade de entrega de imagens; 48 KiB de JavaScript legado; 137 KiB de JavaScript não usado; duas animações não compostas. Em Boas práticas, apontou cinco requisições inseguras por o teste usar HTTP local. O requisito de Performance ≥90 continua pendente; o resultado precisa ser repetido em HTTPS publicado.

No mesmo smoke test, o menu mobile apareceu na árvore acessível e fechou com Escape. A sacola vazia abriu e fechou com Escape. A captura de tela do Chrome falhou por limite do recorte da janela; os estados foram confirmados pela árvore acessível. O retorno de foco ao gatilho ainda precisa ser aferido.

Os viewports responsivos foram configurados com as dimensões CSS exatas 360×844, 768×1024, 1024×768 e 1440×900. No topo/hero, a navegação alternou entre mobile e desktop conforme a largura; texto, CTAs e mapa ficaram dentro da área visível sem overflow horizontal evidente. Esta verificação cobre apenas a dobra inicial; a matriz completa (demais seções, zoom e camadas) e os fluxos abaixo continuam pendentes.

Em 2026-12-10, o servidor local iniciou em `http://127.0.0.1:4173/index.html` sem erro. O navegador Brave, porém, não conseguiu abrir o socket local e retornou `ERR_CONNECTION_TIMED_OUT`. O W3C Validator oficial foi executado por HTTP e retornou 0 erros e 0 avisos; a validação visual, Lighthouse e console continuam pendentes neste ambiente.

Em uma inspeção manual posterior no Brave, a página local renderizou com imagens e controles, o alternador mudou o tema e atualizou seu rótulo acessível, o menu compacto abriu e fechou com Escape, e o modal de produto abriu e fechou com Escape. Foram observadas uma janela maximizada e uma janela compacta; as dimensões CSS exatas não foram aferidas, portanto a matriz abaixo permanece pendente.

## Matriz de visualização

Executar em 360×844, 768×1024, 1024×768 e 1440×900:

- [ ] sem rolagem horizontal involuntária;
- [ ] hero e CTA não cortados;
- [ ] headings e textos sem overflow;
- [ ] imagens preservam proporção e têm dimensões reservadas;
- [ ] menu mobile abre, fecha e devolve foco;
- [ ] drawers/modal não deixam o fundo interativo;
- [ ] layout permanece utilizável em zoom de 200%.

## Fluxos funcionais

- [ ] abrir produto pelo nome e pelo CTA;
- [ ] selecionar tamanho obrigatório;
- [ ] impedir adição sem tamanho com mensagem acessível;
- [ ] adicionar item, alterar quantidade, remover item e recalcular total;
- [ ] recarregar e confirmar persistência da sacola;
- [ ] filtrar cada categoria e verificar estado vazio;
- [ ] carrossel funciona por botão, teclado e toque;
- [ ] links do WhatsApp usam configuração única e mensagem codificada;
- [ ] newsletter valida e-mail, trata sucesso real e exibe erro de endpoint;
- [ ] política de trocas navega para destino real;
- [ ] voltar ao topo e scrollspy atualizam foco/estado corretamente.

## Acessibilidade

- [ ] skip link funciona;
- [ ] toda ação tem nome acessível;
- [ ] foco visível em claro e escuro;
- [ ] Escape fecha camadas;
- [ ] foco não entra em conteúdo com `inert`;
- [ ] `aria-expanded`, `aria-hidden`, `aria-pressed` e live regions refletem o estado;
- [ ] orientação de tamanho usa `status`; erros usam `alert`;
- [ ] radios têm `fieldset`/`legend` sem role redundante;
- [ ] conteúdo permanece visível sem JavaScript;
- [ ] contraste atende WCAG 2.2 AA.

## Tema e movimento

- [ ] preferência do sistema é respeitada na primeira visita;
- [ ] escolha manual persiste;
- [ ] botão alterna rótulo, `aria-pressed` e `theme-color`;
- [ ] cards, drawer, modal, filtros, newsletter, footer e mapa têm contraste nos dois temas;
- [ ] texto progressivo mantém texto completo para leitores de tela;
- [ ] `prefers-reduced-motion` desativa reveal, 3D, blobs e rolagem suave;
- [ ] animações usam somente `transform`/`opacity` quando possível;
- [ ] efeitos não degradam scroll em celular intermediário.

## Gates automatizados

- [x] `node scripts/audit-source.mjs index.html` sem falhas;
- [x] Prettier sem diferenças;
- [x] ESLint sem erros;
- [x] Stylelint sem erros;
- [x] `html-validate index.html` sem erros (gate local complementar);
- [x] `npm audit --audit-level=high` sem vulnerabilidades;
- [x] validador W3C oficial sem erros ou avisos (30 mensagens informativas sobre barras finais em elementos void);
- [ ] Lighthouse mobile ≥ 90 em Performance, Acessibilidade, Boas Práticas e SEO (último resultado: 75/100/81/100 em localhost HTTP);
- [x] console sem erros na recarga local de 2026-12-11 (0 mensagens; validar novamente após mudanças futuras);
- [ ] nenhum placeholder ou segredo no build final.
