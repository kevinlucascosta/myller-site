# Análise técnica — MYLLER

> Nota de estado: este documento preserva a análise da Fase 1 sobre o baseline original. A implementação descrita abaixo já foi aplicada em commits posteriores; pendências de conteúdo e validações externas continuam rastreadas em `CONTENT_INPUTS.md` e `QA_CHECKLIST.md`.

## Escopo e evidência

Esta análise foi feita sobre o HTML fornecido em `pasted-text-1.txt` (1.457 linhas), que ainda não está presente como arquivo no workspace. O documento contém um `<style>` com aproximadamente 600 linhas e um `<script>` principal com aproximadamente 500 linhas. As linhas abaixo referem-se ao arquivo-fonte fornecido.

Nenhum arquivo de implementação foi alterado nesta fase. O código original deverá ser importado intacto e receber o primeiro commit antes da refatoração, conforme o objetivo.

Também foi feita uma verificação somente de leitura do catálogo público `https://myller2.catalog.yampi.io/`. A loja atual expõe páginas de produto indexáveis, como `/vestido-lua/p`, `/vestido-mavi-azul-degrade/p` e `/vestido-longo-estela-azul-bic/p`, com imagens e preços reais. Isso deve ser tratado como fonte de conteúdo a reconciliar com o HTML fornecido, não como autorização para copiar automaticamente dados sem validação.

## Resumo executivo

O site já possui uma base visual consistente, fluxo de compra por WhatsApp, sacola em `localStorage`, filtros, modal de tamanho, foco em overlays, `aria-live` e suporte inicial a `prefers-reduced-motion`. O principal risco é a concentração de markup, tokens, conteúdo, dados e comportamento em um único documento, o que torna mudanças de tema, SEO, cadastro de produtos e testes mais frágeis.

Há cinco problemas prioritários de confiança/conversão: newsletter que não envia dados à loja, endereço placeholder visível, política de trocas sem destino real, metadados sociais incompletos e rótulo de ação de produto enganoso. O tema escuro também exigirá uma migração sistemática dos valores fixos claros para tokens semânticos.

## Achados priorizados

### Críticos

| ID   | Evidência        | Problema                                                                                                               | Correção proposta                                                                                                                                                                                                                 |
| ---- | ---------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C-01 | Linhas 1358–1369 | Newsletter grava e lê apenas `localStorage`, mas informa “Cadastro feito!” como se a loja tivesse recebido o cadastro. | Integrar um endpoint real configurável (Formspree/Brevo/Mailchimp ou fluxo explícito via WhatsApp), tratar estados de sucesso/erro e deixar claro quando estiver em modo de demonstração. Não coletar dados sem destino definido. |
| C-02 | Linhas 785–786   | O endereço publicado contém `[CIDADE]`.                                                                                | Solicitar a cidade real antes da publicação; até lá, remover o endereço incompleto ou exibir apenas a informação autorizada.                                                                                                      |

### Altos

| ID   | Evidência                                           | Problema                                                                                   | Correção proposta                                                                                                                                  |
| ---- | --------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| A-01 | Linhas 796–797, 1056–1059                           | “Trocas e devoluções” aponta para `#` e apenas dispara toast.                              | Criar uma seção/página de política real, com conteúdo aprovado, link navegável, foco e estado de erro adequados.                                   |
| A-02 | Linhas 8–17                                         | Ausentes `og:image`, `og:url`, `canonical` e JSON-LD `ClothingStore`/`Product`.            | Adicionar URL canônica configurável, imagem social real derivada da marca, metadados completos e JSON-LD coerente com produtos/preços disponíveis. |
| A-03 | Linha 1105 e comentário da linha 1118               | O botão “Adicionar à sacola” abre o modal de tamanho e não adiciona diretamente.           | Renomear para “Escolher tamanho”/“Ver detalhes”; manter “Adicionar à sacola” apenas na ação que realmente adiciona após seleção.                   |
| A-04 | Linhas 396, 443, 447 e várias ocorrências de `#fff` | Overlays e componentes dependem de branco fixo, inviabilizando um tema escuro consistente. | Criar tokens semânticos (`--surface`, `--surface-raised`, `--text`, `--text-on-accent`, `--border`) e revisar contraste de cada componente.        |

### Médios

| ID   | Evidência                                                   | Problema                                                                               | Correção proposta                                                                                                                                |
| ---- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| M-01 | Linhas 548, 617–625, 723, 796, 1097, 1315                   | Estilos inline de layout e apresentação estão espalhados pelo HTML/JS.                 | Mover estilos fixos para classes BEM; preservar apenas variáveis CSS dinâmicas de atraso/estado quando necessário.                               |
| M-02 | Linhas 621, 781, 823, 865 e linha 923                       | URL/mensagem do WhatsApp aparece repetida no HTML e é reescrita por `data-wa`.         | Centralizar número, mensagens e construtor de URL em `js/config.js` e deixar no HTML apenas atributos sem dados duplicados.                      |
| M-03 | Próximo às linhas 900–920                                   | `PRODUCTS` e `FILTERS` estão no script principal.                                      | Mover catálogo para `js/data/products.js` ou JSON validado; separar normalização, filtro e renderização.                                         |
| M-04 | Abertura/fechamento de overlays e linhas próximas a 970–990 | Há uso de `aria-hidden`, mas não há garantia uniforme de `inert` no conteúdo de fundo. | Aplicar `inert` ao fundo enquanto drawer/modal/menu estiverem abertos, restaurar foco ao gatilho e manter fallback para navegadores sem suporte. |
| M-05 | Linha 1220                                                  | `role="radiogroup"` é redundante dentro de `<fieldset>` com radios nativos.            | Remover o role redundante e manter `fieldset`/`legend` como semântica principal.                                                                 |
| M-06 | Linhas 764, 775, 779, 789, 794                              | Footer usa vários `h3` sem um heading de seção correspondente.                         | Ajustar a hierarquia de headings sem alterar o texto de marca; validar com outline e leitor de tela.                                             |
| M-07 | Linha 617                                                   | O `h1` enfatiza frete/território, não a marca e a categoria de moda feminina.          | Ajustar a hierarquia para SEO e clareza, mantendo a mensagem comercial aprovada pela proprietária.                                               |
| M-08 | Linhas 640–661                                              | Fills/strokes do mapa SVG estão hard-coded e não acompanham o tema.                    | Usar `currentColor`/variáveis CSS quando possível e definir variantes de mapa para claro/escuro com contraste AA.                                |

### Baixos / performance

| ID   | Evidência                                    | Problema                                                                                | Correção proposta                                                                                                                                   |
| ---- | -------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| B-01 | Linhas 260–263                               | Blobs com `filter: blur(70px)` e animações infinitas podem custar caro em celulares.    | Reduzir área/blur, usar somente transform/opacity, desligar em reduced motion e considerar uma versão estática em dispositivos de baixa capacidade. |
| B-02 | CSS do footer (aprox. linhas 360–390)        | `padding-bottom` grande para evitar botões flutuantes é frágil.                         | Reservar espaço por layout e safe-area, usando uma variável de altura do dock em vez de um valor mágico.                                            |
| B-03 | Linhas 21–23                                 | Google Fonts pode bloquear/atrasar renderização e depender de terceiro.                 | Manter as fontes solicitadas, mas usar `preconnect`, `font-display`, preload cuidadoso ou self-host após confirmar licenças.                        |
| B-04 | Linhas 640–661                               | Paths do SVG contêm números com zeros/decimais desnecessários.                          | Otimizar o SVG com ferramenta segura e validar que o mapa não muda visualmente.                                                                     |
| B-05 | Função `mediaHTML` (aprox. linhas 1060–1085) | O catálogo ainda usa placeholders; imagens reais não têm pipeline de responsive images. | Adicionar assets locais WebP/AVIF, `srcset`/`sizes`, dimensões explícitas, `loading` adequado e `decoding="async"`.                                 |
| B-06 | Linhas 28–32                                 | Failsafe de 2.500 ms é útil, mas não documentado como contrato de inicialização.        | Manter o failsafe, mover a inicialização para módulo e documentar o motivo/limite.                                                                  |

## Outros riscos encontrados

- O catálogo é renderizado por `innerHTML`; há escape próprio (`esc`), mas isso deve ser preservado e coberto por testes para nome, descrição, categoria, tamanho e imagem.
- O carrinho, preços, tamanhos e disponibilidade são controlados no cliente; a mensagem do WhatsApp é uma solicitação informal, não um pedido validado. Uma evolução futura deve revalidar preço/estoque e preservar snapshot do preço.
- O checkout não tem fonte autoritativa de estoque, frete, prazo ou pedido; qualquer backend futuro deve tratar o WhatsApp como saída de uma ordem validada.
- O site não contém política de segurança/deploy visível (CSP, HSTS, `Referrer-Policy`, `X-Content-Type-Options` e `frame-ancestors`); isso deve ser configurado na hospedagem, não como promessa no HTML.
- Produtos são injetados via JavaScript e usam botões para abrir detalhes; para SEO e compartilhamento, considerar URLs estáveis e links crawláveis quando o catálogo real estiver disponível.
- A fonte de produtos está com imagens vazias e a interface cai em placeholders; isso é um bloqueador de publicação, não apenas uma melhoria estética.
- A verificação do catálogo público mostrou que existem imagens e produtos reais fora do HTML fornecido; é necessário definir um processo de importação/licenciamento e um snapshot de catálogo antes de preencher `data/products.js`.
- O catálogo público exibe no rodapé apenas “avenida brasil s/n, casa azulada - centro -”, sem cidade. O HTML fornecido exibe `[CIDADE]`; ambos precisam ser reconciliados com um endereço autorizado.
- O rodapé público também exibe nome civil e CPF; isso requer decisão explícita de privacidade/conformidade antes de replicação no novo site.
- A função de prontidão do JavaScript é marcada antes de toda a inicialização; uma exceção posterior pode manter elementos `.reveal` invisíveis. O failsafe deve ser corrigido antes de adicionar novas animações.
- O foco agendado de overlays precisa ser cancelado ao fechar rapidamente o drawer/modal para não devolver foco a conteúdo oculto.
- O carrossel deve receber nome/posição semânticos; a dica de tamanho deve usar `role="status"` e reservar `role="alert"` para erro.
- A barra superior rotativa não tem pausa e pode violar o requisito de conteúdo temporizado; preferir mensagem estática ou controle de pausa/foco.
- `target="_blank"` está presente nos links externos e deve continuar acompanhado de `rel="noopener noreferrer"`.
- O estado de tema e o estado de carrinho deverão lidar com valores corrompidos no storage, ausência de storage e troca de sistema operacional sem quebrar a navegação.
- O modal cria radios dinamicamente com o mesmo `name`; isso é aceitável dentro do modal, mas precisa de teardown/isolamento testado ao reabrir.
- O carrossel horizontal precisa de teste de teclado, foco visível, scroll-snap e comportamento com reduced motion.
- A meta `theme-color` é estática e deverá ser atualizada ao alternar tema.
- Não há evidência ainda de testes automatizados, lint, validação HTML, Lighthouse ou histórico Git no workspace vazio.

## Plano da Fase 1 e proposta de arquitetura

1. Preservar o HTML original como `index.original.html`/commit inicial, sem alterações.
2. Criar a estrutura de módulos ES: `js/config.js`, `js/data/products.js`, `js/modules/` para cart, overlays, filters, modal, newsletter, reveal, theme, scroll-effects e topbar.
3. Separar CSS em tokens/base/components/sections/overlays/animations/themes, mantendo BEM e os nomes públicos necessários.
4. Adicionar `assets/brand/` com a logomarca e o ícone aprovado; não substituir a identidade sem autorização.
5. Fazer correções funcionais em commits atômicos e só depois introduzir tema escuro e animações.
6. Criar testes de comportamento para carrinho, filtros, modal, newsletter, menu, tema e reduced motion; executar validação de HTML, lint, Lighthouse e QA visual nos quatro breakpoints solicitados.

Os módulos devem ser profundos: uma interface pequena e estável para cada comportamento, com efeitos colaterais (DOM, storage, WhatsApp e newsletter) atrás de adaptadores testáveis. Isso reduz a dependência entre markup e lógica sem introduzir framework obrigatório.

## Dependências de decisão antes da implementação

- Cidade/endereço autorizado para o footer.
- Destino real da newsletter e credenciais/configuração do endpoint.
- URL pública/canônica do site e imagem social final.
- Texto aprovado para política de trocas e devoluções.
- Confirmação de que o número/contatos e os produtos do HTML são os dados atuais.

## Critério de saída da análise

Esta fase está pronta para revisão quando o relatório for aprovado. Até essa aprovação, agentes e implementação não devem alterar código, configurar branches de feature ou substituir os dados atuais.

## Revisões paralelas

Foram executadas três auditorias independentes, todas somente de leitura:

- Arquitetura/dados: confirmou o monólito inline, riscos de storage, duplicação de configuração e ausência de validação autoritativa do carrinho.
- Acessibilidade/performance: confirmou a falha potencial do failsafe, a corrida de foco, semântica incompleta do carrossel, rotação sem pausa, custo de fontes/blur e falsos sucessos quando o storage falha.
- UX/SEO: confirmou placeholders de produto, ausência de URLs indexáveis, metadados sociais incompletos, H1 orientado a frete, categorias vazias e necessidade de esclarecer preços/condições.
