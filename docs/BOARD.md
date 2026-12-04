# Quadro — auditoria-seguranca-node

> Atualizado pelo PM a cada mudança de coluna. **Atualizado em:** 2026-12-04 · WIP execução ≤ 2 (D5) · integração ≤ 2
> Milestones: [S49](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/milestone/1) · [S50](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/milestone/2) · [S51](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/milestone/3)

## Execução (2/2)
| Issue | Frente | Sessão | Desde | PR |
|---|---|---|---|---|
| #7 | relatorio-auditoria | `session_016M95sfmHq5wGocx8mcmPMf` | 2026-12-04 | — |
| #8 | corrige-acesso | `session_016M95sd4mU78MPY3rqGd1Ej` | 2026-12-04 | — |

## Integração (0/2)
| Issue | Frente | PR | CI | pm-revisor |
|---|---|---|---|---|

## Pronta para começar
| Issue | Frente | Depende de | Sprint |
|---|---|---|---|
| #9 | corrige-webhook-injecao | #6 | S50 |
| #10 | corrige-segredo-login-dep | #8, #9 | S50 |
| #11 | readme-demo (`data-fixa` 17-Dez) | #7, #10 | S51 |

## Concluída
| Issue | Frente | PR | Integrada em |
|---|---|---|---|
| — | base do repositório (PM) | commit `296b10c` | 2026-12-03 |
| #5 | base-app | #12 (pm-revisor: aprovar; 19 testes; CI verde) | 2026-12-03 (`40c779d`) |
| — | D-03 (PM) | #13 (aprovar) | 2026-12-03 (`3e29ace`) |
| #6 | falhas-plantadas | #15 (1 devolução; depois aprovar; 45 testes) | 2026-12-04 (`129fb88`) — **M1 atingido**; estado preservado em `estado/v0.1-vulneravel` |

## Riscos e decisões abertos
- Decisões: #1 (D-01 modo duplo), #2 (D-02 stack), #14 (D-03 linhas de atribuição, fechada)
- Riscos: #3 (R-01, exposição 6), #4 (R-02, exposição 6)
