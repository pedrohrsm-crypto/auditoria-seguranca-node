# Quadro — auditoria-seguranca-node

> Atualizado pelo PM a cada mudança de coluna. **Atualizado em:** 2026-12-04 · WIP execução ≤ 2 (D5) · integração ≤ 2
> Milestones: [S49](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/milestone/1) · [S50](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/milestone/2) · [S51](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/milestone/3)

## Execução (2/2)
| Issue | Frente | Sessão | Desde | PR |
|---|---|---|---|---|
| #11 | readme-demo | `session_016M95sfH9ewxkfJk9Jgnf5L` | 2026-12-04 | — (finaliza após a #10) |
| #10 | corrige-segredo-login-dep | `session_016M95sfB1KaQzJBdjJc5N6R` | 2026-12-04 | #20 devolvido em 2026-12-04 (limitador F-06: corrida e despejo de chave bloqueada) |

## Integração (0/2)
| Issue | Frente | PR | CI | pm-revisor |
|---|---|---|---|---|

## Pronta para começar
| Issue | Frente | Depende de | Sprint |
|---|---|---|---|

## Concluída
| Issue | Frente | PR | Integrada em |
|---|---|---|---|
| — | base do repositório (PM) | commit `296b10c` | 2026-12-03 |
| #5 | base-app | #12 (pm-revisor: aprovar; 19 testes; CI verde) | 2026-12-03 (`40c779d`) |
| — | D-03 (PM) | #13 (aprovar) | 2026-12-03 (`3e29ace`) |
| #6 | falhas-plantadas | #15 (1 devolução; depois aprovar; 45 testes) | 2026-12-04 (`129fb88`) — **M1 atingido**; estado preservado em `estado/v0.1-vulneravel` |
| #8 | corrige-acesso | #17 (aprovar de primeira; 65 testes; security-review rodada) | 2026-12-04 (`1d59747`) |
| #9 | corrige-webhook-injecao | #19 (aprovar de primeira; 81 testes) | 2026-12-04 (`0ca4693`) |
| #7 | relatorio-auditoria | #18 (1 devolução; depois aprovar; 37 permalinks em `129fb88`/`1d59747`) | 2026-12-04 (`76ec888`) |

## Riscos e decisões abertos
- Decisões: #1 (D-01 modo duplo), #2 (D-02 stack), #14 (D-03 linhas de atribuição, fechada)
- Riscos: #3 (R-01, exposição 6), #4 (R-02, exposição 6)

## Fora do fluxo
- PR #16 (`.claude/settings.json`, amplia permissões de commit/push/`gh api`), aberto por outra sessão em 2026-12-04: **não integrado pelo PM** — mudança de permissão fica para o dono confirmar e integrar.
