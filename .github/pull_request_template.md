## O que muda
<!-- Uma ou duas frases. Em correção, afirme o defeito com a prova: "GET /api/pedidos/2 devolvia o pedido de outro cliente (200)". -->

## Frente / issue
<!-- front/<nome> · closes #NN -->

**Classe:** <!-- urgente | data-fixa | padrão | estrutural -->
**Sessão:** <!-- <min> min · tokens <in>/<out> · US$ <custo>, do get_session (sem identificador de modelo) -->

## Portões (números medidos nesta árvore)
- [ ] `npm run lint`: exit 0 **e** saída vazia
- [ ] `npm run typecheck`: 0
- [ ] `npm test`: N ✓ — cada teste novo foi **visto falhar** (descreva como)
- [ ] `npm run e2e`: suíte inteira
- [ ] `npm run build`: 0

## Falhas (se a frente toca alguma)
| ID | Prova no modo `vulneravel` (teste) | Prova no modo `seguro` (teste) | `docs/falhas/F-0N.md` atualizado |
|---|---|---|---|
| | | | |

## Definition of Done
- [ ] Nenhum `error` descartado; toda escrita confere as linhas afetadas
- [ ] Nenhuma regra de negócio duplicada (acesso só em `lib/acesso.ts`; modo só em `lib/modo.ts`)
- [ ] Nenhum segredo real, dado pessoal real, marca real ou identificador de modelo no diff, no título do PR ou no assunto de commit (as linhas de atribuição do sistema são permitidas; ver `CLAUDE.md`)
- [ ] Texto em pt-BR revisado; o que a interface promete é verdade
- [ ] Docs atualizados (`docs/falhas/`, README, relatório), com data

## Itens desmarcados — motivo
<!-- Obrigatório para cada caixa deixada vazia. O PM não integra sem isto, sem CI verde e sem o veredito `aprovar` do `pm-revisor`. -->
