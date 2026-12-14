# auditoria-seguranca-node — instruções para sessões de IA

Framework: v2.0 (Framework Aprendido; repositório privado do dono, só leitura)

## O que é este projeto
Projeto de **estudo e portfólio** de auditoria de segurança: um app de delivery genérico ("Entrega Demo")
com **falhas plantadas e documentadas de propósito**, o relatório de auditoria e os PRs de correção, cada um
com testes que provam a falha antes e depois. Roda **só local**, com banco SQLite e dados de demonstração.
- Nunca use nome, marca, logo ou texto de empresa real. Nenhuma página imita marca real.
- Nenhuma chave, token ou senha real em arquivo, commit, PR ou README. O "segredo no front" é um valor
  **falso** (`demo_falso_...`). Configuração vai em `.env.example`; todo adaptador externo tem modo simulado.
- Nenhum dado pessoal real: o seed usa nomes e e-mails fictícios em `@exemplo.test`.
- Nenhum identificador de modelo de IA em lugar nenhum (código, README, docs, assunto e corpo de commit, título de PR, issue, comentário). **Exceção:** as linhas de atribuição que o sistema indica nos commits (`Co-Authored-By: Claude …`, `Claude-Session: …`) e no corpo do PR são permitidas (decisão do Maestro dos MVPs, 03-Dez-2026, conforme o brief do programa; issue #14). Não se reescreve histórico por causa delas.

## Idioma
- Português do Brasil em código, commits, documentos e interface. Nunca variantes europeias.

## Stack e versões
- Next.js (App Router) com TypeScript estrito — leia a doc instalada (`node_modules/next/dist/docs` ou os tipos) antes de usar API nova.
- Node 22 (arquivo `.nvmrc`), o mesmo na bancada e no CI.
- Banco: SQLite local (módulo nativo `node:sqlite`, Node ≥ 22.13, sem compilação; D-04, #24), arquivo em `dados/app.db`, recriado por `npm run db:reset` (schema + seed).
- Testes: Vitest (unidade e integração das rotas) e Playwright (e2e).
- Hospedagem: nenhuma obrigatória (D4). Deploy de vitrine só na Vercel gratuita, sem login real e sem dado pessoal.

## Modos do app (decisão D-01)
`APP_MODO=vulneravel | seguro` (padrão: `seguro`). Cada falha plantada tem um ID `F-0N`, um arquivo em
`docs/falhas/F-0N.md` e um teste que **prova a falha no modo `vulneravel`** e **prova o bloqueio no modo `seguro`**.
O ponto de decisão é um só: `lib/modo.ts` (`modoSeguro()`); nenhuma rota lê `process.env.APP_MODO` direto.

## Papéis de trabalho (seção 18 do framework)
- **PM** (uma sessão): abre e fecha a sprint, escreve os briefs, revisa pelo `pm-revisor`, **integra** por
  merge commit (nunca squash, rebase nem `--force`). Só o PM toca `main`.
- **Frentes**: cada uma na própria branch `front/<nome>`, entrega PR com os portões rodados. Nunca faz merge.
- **Subagentes**: tarefa fechada, somente leitura salvo ordem escrita, devolvem no formato pedido.
- Nenhuma aprovação intermediária é pedida ao dono (decisão D6 do programa): o brief da issue `frente` já é o aceite.

## Portões (rodar separados, nunca com `| tail`)
1. `npm run lint` → exit 0 **e** saída vazia
2. `npm run typecheck` → 0
3. `npm test` → verde; teste novo precisa ter sido visto falhar
4. `npm run e2e` → suíte inteira
5. `npm run build` → 0

## Regras inegociáveis
- Nunca descartar `error`. Escrita confere as linhas afetadas (`info.changes`).
- SQL só com parâmetros (`?`/`@nome`), **exceto** no trecho da falha F-05, marcado `// FALHA PLANTADA F-05`.
- Toda falha plantada leva o comentário `// FALHA PLANTADA F-0N — ver docs/falhas/F-0N.md` na linha.
- Uma regra de negócio mora em um lugar só (autorização em `lib/acesso.ts`).
- Tamanhos em `rem`; cores em variáveis CSS de `app/globals.css`.
- Todo número citado vem de um comando rodado, com data e SHA.
- `npm ci`, nunca `npm install` (exceto ao adicionar dependência, que atualiza o lockfile).
- Commit no formato `tipo(frente): texto (#issue)`.
- Nada entra na `main` sem PR, sem o CI verde e sem o veredito `aprovar` do `pm-revisor`.

## Método
Toda saída termina com "Não medido" e "Para o framework" (até 5 lições com prova). A sessão termina com
`=== FIM DE TRABALHO ===` e a linha `Sessão:` do `get_session`.

## Gestão
Detalhe em `docs/GESTAO.md`; quadro em `docs/BOARD.md` (o GitHub Projects exige GraphQL, indisponível nesta
bancada); sprint = semana ISO, registrada em `docs/sprints/AAAA-Sss.md` e no milestone de mesmo nome.

## Desvios deste framework (motivo obrigatório)
- Quadro em `docs/BOARD.md` e milestones, não no GitHub Projects: a API GraphQL é recusada na bancada.
- Relatório de sprint no próprio repositório (`docs/sprints/`), não no framework: o PM não escreve no framework neste programa (brief do Maestro, 03-Dez-2026).
- Sem rodada da skill `analise`: a matriz SEG é aplicada como checklist pela frente de auditoria (`docs/auditoria/CHECKLIST-SEG.md`).
- Primeiro commit direto na `main` (repositório vazio não aceita PR); daí em diante, código só por PR.
- Registros de gestão do PM (`docs/BOARD.md`, `docs/sprints/`, `docs/GESTAO.md`, `docs/CRONOGRAMA.md`) vão direto na `main` pelo PM, com commit `docs(gestao): …`: não tocam código nem CI.
