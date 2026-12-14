# Gestão — auditoria-seguranca-node

> Kanban e PMBOK 8 adaptados (framework, seção 09). **Escala:** S
> **Atualizado em:** 2026-12-03 · **Dono:** Pedro · **PM:** sessão PM auditoria-seguranca-node (aberta pelo Maestro dos MVPs em 03-Dez-2026)
>
> Riscos e decisões são **issues** (`risco`, `decisao`). O quadro é `docs/BOARD.md` + milestones (sem GitHub Projects: GraphQL indisponível).
> O relatório de cada sprint fica em `docs/sprints/AAAA-Sss.md`.

## 1. Tese do produto (Governança)
- **Problema e para quem:** recrutadores e clientes de segurança/desenvolvimento precisam ver, em minutos, que o autor sabe achar, explicar e corrigir falhas comuns de apps web Node.
- **Objetivo do próximo marco (MVP):** app de delivery com 7 falhas plantadas e documentadas, relatório de auditoria e PRs de correção com testes antes/depois; README com prints e GIF; CI verde.
- **Critério de sucesso (valor):** um leitor sem contexto roda o projeto em ≤ 5 comandos e vê cada falha explorada e bloqueada (`npm test` mostra 7 provas no modo vulnerável e 7 bloqueios no modo seguro).
- **Limites:** tempo do dono: só a validação final (D6) · orçamento: R$ 0 (sem serviço pago; D4).
- **Fora do escopo:** login real, pagamento real, banco online, deploy com dado pessoal, pentest de sistema de terceiros.

## 2. Definição de Fluxo (Kanban)
| Coluna | Entra quando | Limite de WIP |
|---|---|---|
| Opções | Ideia ou achado registrado | — |
| Pronta para começar | Issue `frente` com brief, fronteira e critério de aceite | 5 |
| *— ponto de compromisso —* | | |
| Execução | Sessão de frente criada | **2** (D5 do programa) |
| Integração | PR com CI verde, em revisão do `pm-revisor` | 2 |
| Concluída | Integrada na `main` por merge commit | — |

**Validação com cliente:** dispensada por frente (projeto de portfólio); o dono valida só o MVP final (D6).
**Definição de Pronto:** brief com fronteira, critério de aceite verificável, classe de serviço, dependências integradas.
**Definição de Concluído:** template de PR preenchido, CI verde, veredito `aprovar` do `pm-revisor`, merge commit.
**Bloqueio:** label `bloqueado`; continua contando no WIP.

## 3. Classes de serviço
| Classe | Label | Política |
|---|---|---|
| Urgente | `urgente` | Fura o WIP; no máximo 1 |
| Data fixa | `data-fixa` | Prazo de referência do MVP: 17-Dez-2026 |
| Padrão | — | Ordem do cronograma |
| Estrutural | `estrutural` | CI, guardas |

## 4. Cadências
| Cadência | Quando | Pauta |
|---|---|---|
| Revisão do quadro | Início de cada turno do PM | Frentes envelhecendo, bloqueios, `rate_limit_info` |
| Sprint (semana ISO) | Segunda | `gerencia sprint fechar` → `docs/sprints/`; sem apresentação ao dono (D6) |
| Fechamento do MVP | D7 cumprida e CI verde na `main` | Aviso "MVP PRONTO" ao Maestro |

## 5. Marcos e go/no-go
| Marco | Data-alvo | Critério de go/no-go |
|---|---|---|
| M1 — App vulnerável completo | 2026-12-08 | 7 falhas com prova no modo vulnerável; CI verde |
| M2 — Auditoria e correções | 2026-12-14 | Relatório + 7 bloqueios provados no modo seguro; `npm audit` sem alta/crítica |
| M3 — MVP pronto | 2026-12-17 | README com prints, GIF, decisões técnicas e "versão completa"; CI verde na `main` |

## 6. Orçamento mensal
| Item | Previsto | Limite | Alerta |
|---|---|---|---|
| IA (plano fixo) | fatia do Maestro | máx. 2 frentes simultâneas (D5) | `allowed_warning` no `get_session` segura frente nova |
| Infra | R$ 0 | sem serviço pago | — |

## 7. Partes interessadas
| Quem | Interesse | Como é ouvido | Frequência |
|---|---|---|---|
| Dono (Pedro) | MVP de portfólio para o LinkedIn | Só a validação final (D6) | No marco M3 |
| Maestro dos MVPs | Padrão e cota entre os 7 MVPs | Bloqueio real ou "MVP PRONTO" por mensagem agendada | Por evento |

## 8. Recursos e capacidade
- **Capacidade:** 2 sessões de frente em paralelo; PM revisa e integra.
- **Latência de decisão do dono:** não se aplica (D6); decisões técnicas são do PM, registradas em `decisao`.

## 9. Linha de base das métricas de fluxo
| Data | WIP | Vazão/semana | Idade máxima | Ciclo mediano / p85 |
|---|---|---|---|---|
| 2026-12-03 | 0 | — | — | — (linha de base no fechamento da S49) |

## 10. Validação final com o dono — nota visual (decisão 18 do Maestro, 14-Dez-2026)
Antes de o dono ler PR ou relatório, pedir a nota de 0 a 10: "O visual deste MVP está pronto para abrir o meu portfólio: é diferenciado e bem acabado?". Ele olha o app rodando **só local** (não há demo), nas vistas desktop ~1440 px e celular 360 px, em tema claro e escuro quando existirem; nada de captura nova.
Âncoras: 0–2 quebrado ou ilegível em alguma vista · 3–4 correto, com cara de template · 5–6 limpo e consistente, pouco memorável · 7–8 identidade própria em ao menos um eixo (tipografia, composição ou cor) e nenhum defeito visível · 9–10 "eu poria na capa do portfólio". Uma nota por MVP: a da primeira validação.
Devolver ao Maestro uma linha exatamente assim, sem ID de sessão, tarefa ou modelo:
`Nota visual: auditoria-seguranca-node · <SHA da main validada> · <AAAA-MM-DD> · <nota inteira> · <vistas usadas> · validação final`
Estado em 2026-12-14: **pendente** — validação iniciada pelo dono; o app não instalou no Windows dele (better-sqlite3 exige compilador C++). Correção integrada em 2026-12-14 (PR #26, `cfa6f86`, CI verde em ubuntu, Windows e Node 22.13.0). Aguardando o dono reinstalar e dar a nota. Guardar este pedido na passagem de qualquer renovação do PM.
