# Cronograma — auditoria-seguranca-node

> Framework, capítulo 16. **Porte:** curto (até 2 semanas) · **Marco zero:** 2026-12-03 (brief do Maestro) · **Framework:** v2.0

## 1. Datas fixas
| Data | O quê | Por que não muda |
|---|---|---|
| 2026-12-17 | MVP pronto (M3) | Prazo de referência do programa de MVPs de portfólio (D7) |

## 2. Etapas com datas
| Etapa | Frentes | Data prevista | Data real | Desvio e motivo |
|---|---|---|---|---|
| Base do repositório e sprint S49 | PM | 2026-12-03 | 2026-12-03 | |
| App base (Next + SQLite + seed + sessão) | #5 `base-app` | 2026-12-04 | 2026-12-03 | adiantado |
| Falhas plantadas com provas | #6 `falhas-plantadas` | 2026-12-08 | 2026-12-04 | adiantado (1 devolução) |
| Relatório de auditoria | #7 `relatorio-auditoria` | 2026-12-09 | 2026-12-04 | adiantado (1 devolução) |
| Correções (acesso; webhook+injeção; segredo+login+dependência) | #8, #9, #10 | 2026-12-14 | 2026-12-04 | adiantado (#10 com 1 devolução) |
| README com prints, GIF e decisões | #11 `readme-demo` | 2026-12-16 | 2026-12-04 | adiantado (1 devolução) |
| MVP pronto, aviso ao Maestro | PM | 2026-12-17 | 2026-12-04 | −13 dias: sem espera de decisão do dono (D6) e frentes de ≤ 5 h |

## 3. Premissas do calendário
- Dono: só valida o final (D6).
- Até 2 frentes simultâneas (D5); espera de cota segura frente nova.
- Fora do cronograma: deploy na Vercel (só se a conta já estiver conectada e sem custo; decisão no fim).

## 4. Na retro
- [ ] Coluna "Data real" preenchida
- [ ] Desvios de mais de 20% explicados
