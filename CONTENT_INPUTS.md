# Dados de publicação a confirmar

Este arquivo é um checklist de conteúdo. Nenhum valor marcado como pendente deve ser promovido para produção.

| Item                     | Valor observado                                                     | Estado                  | Ação necessária                                               |
| ------------------------ | ------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------- |
| Nome público da marca    | MYLLER                                                              | Confirmado no material  | Manter                                                        |
| WhatsApp                 | `(63) 99107-3145` / `5563991073145`                                 | Confirmar               | Validar número e mensagem padrão                              |
| Instagram                | `@myller_my`                                                        | Confirmar               | Validar URL final                                             |
| TikTok                   | `@myller_my`                                                        | Confirmar               | Validar URL final                                             |
| Endereço                 | Avenida Brasil, s/n, Casa Azulada — Centro — `[CIDADE]` – TO        | Pendente                | Informar cidade ou autorizar omissão do endereço              |
| Newsletter               | `localStorage` no HTML original                                     | Bloqueado               | Informar serviço/endpoint real e texto de consentimento       |
| Política de trocas       | Link temporário/toast                                               | Bloqueado               | Fornecer texto e URL aprovados                                |
| URL canônica             | Não definida no HTML                                                | Pendente                | Informar domínio público definitivo                           |
| Imagem social            | Não definida no HTML                                                | Pendente                | Aprovar wordmark ou arte social final                         |
| Catálogo                 | Produtos com placeholders no HTML; produtos reais no catálogo Yampi | Pendente                | Confirmar fonte autorizada, nomes, preços, tamanhos e imagens |
| CPF/nome civil no rodapé | Exibido no catálogo público Yampi                                   | Pendente de privacidade | Confirmar se deve aparecer no novo site                       |

## Critério de desbloqueio

Antes do commit de publicação, todos os itens `Pendente`, `Confirmar` e `Bloqueado` devem estar resolvidos, ou explicitamente removidos da interface. O build deve falhar se encontrar `[CIDADE]`, links `href="#"` de produção, imagens placeholder ou uma newsletter configurada como sucesso sem endpoint real.
