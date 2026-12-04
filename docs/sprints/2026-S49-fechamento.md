# Sprint 2026-S49 — auditoria-seguranca-node (fechamento)

> PM: sessão PM auditoria-seguranca-node · Data: 2026-12-04 · SHA: `1342532` · Framework declarado: v2.0
> Abertura: [2026-S49.md](2026-S49.md) · Board: [`docs/BOARD.md`](../BOARD.md) · Apresentação ao dono: pulada (D6).

## 1. Decisões que esperam o senhor
| # | Decisão | Issue/PR | Origem | Idade (d) | O que o PM recomenda |
|---|---|---|---|---|---|
| 1 | Integrar ou fechar o PR #16 (`.claude/settings.json` amplia permissões de commit, push e `gh api` de escrita) | #16 | aberto por outra sessão em 2026-12-04 | 0 | O PM não integra mudança de permissão sem confirmação do dono. Não bloqueia o MVP. |

## 2. Em uma frase
MVP pronto em 2026-12-04, 13 dias antes do prazo de referência (17-Dez): as 7 falhas estão plantadas, documentadas, auditadas e bloqueadas no modo seguro, com CI verde na `main`.

## 3. Fluxo da semana (medido)
| Indicador | Valor | Fonte |
|---|---|---|
| Frentes integradas | 7 de 7 (#5 a #11) + 1 PR do PM (#13) | PRs #12, #15, #17, #18, #19, #20, #21 |
| Devoluções do pm-revisor | 4 em 11 revisões (#15, #18, #20, #21) | comentários de devolutiva nos PRs |
| Testes | 110 em 15 arquivos | revisão do PR #21 @ `4012af5` |
| Placar (`npm run auditoria`) | modo vulnerável 6 FALHA · 1 PASS (F-07 já atualizada); modo seguro 7 PASS · 0 FALHA | revisão do PR #21, 2026-12-04 |
| `npm audit --omit=dev --audit-level=high` | 0 vulnerabilidades; portão no CI | PR #20 |
| CI da `main` | success em `1342532` | check-runs |
| WIP máximo | 2 (D5); 1 a partir da ordem do Maestro de 04-Dez 20:55Z | `docs/BOARD.md` |

## 4. Entregas por frente
| Frente | Estado | Revisão do PM |
|---|---|---|
| #5 base-app | integrada (#12) | aprovar de primeira |
| #6 falhas-plantadas | integrada (#15) | 1 devolução (regra de papel fora de `lib/acesso.ts`) |
| #7 relatorio-auditoria | integrada (#18) | 1 devolução (placar sem N-0N; citações → permalinks) |
| #8 corrige-acesso | integrada (#17) | aprovar de primeira |
| #9 corrige-webhook-injecao | integrada (#19) | aprovar de primeira |
| #10 corrige-segredo-login-dep | integrada (#20) | 1 devolução (corrida TOCTOU e despejo de chave bloqueada no limitador) |
| #11 readme-demo | integrada (#21) | 1 devolução reincidente → guarda (#22) |

## 5. Riscos
| ID | Risco | Estado |
|---|---|---|
| #3 | App vulnerável exposto | mitigado: padrão `seguro`, faixa, `127.0.0.1`, aviso no README; sem deploy |
| #4 | Segredo plantado confundido com real | evitado: só `demo_falso_`; nenhum formato de provedor |

## 6. Melhorias propostas (versão completa, já no README)
CSP aplicada; limitador distribuído; idempotência do webhook por pedido; cabeçalho de assinatura estrito; tempo do 404 igual; guarda de permalink que reprove refs não-hex.

## 8. Lições para o framework (funil)
| # | Lição | Prova | Ocorrências | Destino proposto |
|---|---|---|---|---|
| 1 | Relatório que cita `arquivo:linha` com correções em paralelo deve fixar SHA (permalink) e declarar exceções numa linha que um teste confere | #18, #21, issue #22 | 2 · nova | 04 + checklist de revisão de relatório |
| 2 | Limitador "consulta → await → registra" tem corrida; teste de limite precisa de caso com requisições simultâneas | PR #20 (50 simultâneas → 50×401) | 1 · nova | 04 (segurança) |
| 3 | Teto de memória dentro de controle de segurança vira contorno quando o atacante cria chaves | PR #20 (429 → 401 após 5.000 logins) | 1 · nova | matriz SEG |
| 4 | A skill `security-review` lê o git da pasta da sessão, não do worktree da revisão | revisões #12, #15, #17 | 3 · nova | cartão do `pm-revisor` |
| 5 | Bancada recusa push de tag e escrita em `git/refs`; marco de versão vira branch | `git push origin v0.1-vulneravel` → HTTP 403 | 1 · nova | 05 (operação) |

## Não medido
- Custo das sessões em US$ por papel (`dados/sessoes.csv` do framework não é escrito neste programa).
- Renderização do README no GitHub; e2e local (vale o CI).

## Para o framework
- A ordem "avisar o PM por disparo agendado" (Maestro, 03-Dez) eliminou a espera: 7 frentes integradas no mesmo dia.
