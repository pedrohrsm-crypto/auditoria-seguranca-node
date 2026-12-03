# Dia Zero — auditoria-seguranca-node

**Framework:** v2.0 · **Data:** 2026-12-03

- [x] `docs/PLANEJAMENTO.md` preenchido (versão curta, escala S)
- [x] `CLAUDE.md` preenchido
- [x] Node 22 em `.nvmrc` e no CI
- [ ] `.env.example` completo — frente `base-app`
- [x] Labels criadas: frente, erro, licao-candidata, guarda, migration, risco, decisao, urgente, data-fixa, estrutural, bloqueado
- [x] CI desde o primeiro commit (portões pulam até existir `package-lock.json`)
- [ ] Proteção de branch na `main` — [não conferido] depende de permissão de administração do repositório
- [x] Convenção de commit `tipo(frente): texto (#issue)` (revisada pelo `pm-revisor`)
- [ ] `npm audit` no CI — entra com a correção da F-07 (a dependência vulnerável é plantada de propósito)
- [ ] Guarda de acesso como módulo puro (`lib/acesso.ts`) com testes em matriz — frentes `falhas-plantadas` e `corrige-acesso`
- [x] Escala S e `docs/GESTAO.md` preenchido; quadro em `docs/BOARD.md`
