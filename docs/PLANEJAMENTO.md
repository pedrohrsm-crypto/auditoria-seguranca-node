# Planejamento com as áreas — auditoria-seguranca-node

> Procedimento PFA-01, passo 1.0 (framework, capítulo 14), versão curta para um MVP de portfólio.
> **Framework:** v2.0 · **Data:** 2026-12-03 · **Escala:** S · **Aceite do dono:** o brief do Maestro de 03-Dez-2026 (D6)

## 0. O projeto em uma página
- **Problema e para quem:** demonstrar, para recrutadores e clientes, uma auditoria de segurança completa: falha → achado → correção → prova.
- **Tipo de produto:** app web (Next.js) de demonstração, só local.
- **Porte:** curto — `docs/CRONOGRAMA.md`.
- **Primeiro marco e data:** MVP pronto, 2026-12-17.
- **Fora do escopo:** login real, pagamento real, banco online, dado pessoal, marca real.

## 1. UX/UI
- **Exige:** 5 telas simples (login, cardápio com busca, meus pedidos, detalhe do pedido, painel admin) e uma faixa fixa "App de estudo — falhas intencionais" com o modo atual. Legível em 360 px.
- **Decidir:** nenhuma; visual neutro, sem imitar marca de delivery real.
- **Portão:** e2e Playwright em 360 px nas telas principais.

## 2. Segurança (área central)
- **Exige:** as 7 falhas do `docs/falhas/README.md`, cada uma isolada no modo `vulneravel`, com prova automatizada; auditoria pela `docs/auditoria/CHECKLIST-SEG.md`.
- **Arrisca:** alguém rodar o app exposto à internet → README e faixa avisam; o modo padrão é `seguro`; sem deploy do modo vulnerável.
- **Arrisca:** "segredo no front" ser confundido com chave real → valor obrigatoriamente `demo_falso_...`, nunca no formato de provedor real.
- **Portão:** `npm audit --omit=dev --audit-level=high` no CI a partir da correção da F-07.

## 3. DevOps
- **Exige:** CI no GitHub Actions com lint, typecheck, test, build e e2e; Node 22 em `.nvmrc`.
- **Portão:** CI verde para integrar.

## 4. Desempenho
- Não se aplica além do básico: app local com dezenas de linhas no banco. Motivo: demonstração.

## 5. Marketing
- **Exige:** README com prints e GIF; post do MVP para o LinkedIn em `docs/divulgacao/linkedin-mvp.md` (rascunho do PM).

## 6. Suporte
- Não se aplica: sem usuários. Motivo: projeto de estudo.

## 7. Back-end e dados
- **Exige:** schema SQLite versionado em `db/schema.sql`, seed em `db/seed.ts`, `npm run db:reset` idempotente.
- **Decidir:** SQLite (driver `node:sqlite` desde a D-04, #24; antes `better-sqlite3`) e não Postgres: o escopo não exige recursos do Postgres (D4) → registrado no README, "Decisões técnicas".

## 8. Pagamentos
- **Exige:** pagamento **simulado**: webhook local `/api/webhooks/pagamento` com segredo de exemplo no `.env.example`; nenhum processador real.

## 9. Privacidade e LGPD
- **Exige:** só dados fictícios (`@exemplo.test`); nenhum log com e-mail ou senha.

## 10. Conflitos entre áreas
| Área A quer | Área B exige | Decisão |
|---|---|---|
| Segurança: falhas reais e exploráveis | Segurança: nada exposto | Modo `vulneravel` só local e com aviso; padrão `seguro` (D-01 no `CLAUDE.md`) |
