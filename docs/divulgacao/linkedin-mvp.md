# Post no LinkedIn — auditoria-seguranca-node — MVP — 2026-12-04

> Autor do rascunho: PM do projeto · Onde fica: `docs/divulgacao/linkedin-mvp.md`
> Projeto: pessoal · Repositório: público · Pode publicar? sim (projeto pessoal, dados fictícios, sem marca real)

## Conferência antes de entregar
- [x] Todo número do texto tem fonte (tabela "Fontes" abaixo).
- [x] Nada de dado pessoal, segredo, URL interna ou captura com dado real (prints usam usuários fictícios `@exemplo.test`).
- [x] Projeto pessoal: não precisa de autorização de cliente.
- [x] Repositório público: o link do código pode ir no texto.
- [x] Sem exagero: o texto diz "projeto de estudo" e "falhas plantadas de propósito".
- [x] Corpo com menos de 1.300 caracteres; o gancho vem antes do "ver mais".

## Texto (português)
Plantei 7 falhas de segurança num app de delivery, auditei como se fosse de outra pessoa e corrigi uma a uma, com teste provando o antes e o depois.

O projeto é de estudo: um app genérico em Next.js que roda só local, com dados fictícios.

• 7 falhas comuns em apps web: acesso ao pedido de outro cliente, rota de admin sem permissão, chave exposta no front, webhook sem assinatura, injeção de SQL, login sem limite de tentativas e dependência vulnerável.
• Relatório de auditoria com gravidade (CVSS 3.1), local no código e correção para cada achado.
• Um placar reexecutável (`npm run auditoria`): no modo vulnerável a falha é explorada; no modo seguro, as 7 estão bloqueadas.
• 110 testes automatizados e CI no GitHub Actions com `npm audit` como portão.

Como foi feito: Next.js, TypeScript e SQLite, com agentes de IA coordenados por um método próprio (frentes com brief, revisão antes de cada merge e devolução quando a prova não fecha).

O que aprendi: a revisão pegou duas falhas na própria correção do limite de login (tentativas simultâneas e despejo de memória), e só um teste com requisições paralelas mostrou isso.

Código, relatório e GIF da demonstração: https://github.com/pedrohrsm-crypto/auditoria-seguranca-node

#SegurancaDaInformacao #AppSec #NodeJS #NextJS #OWASP

## Imagem sugerida
`docs/midia/demo.gif` (exploração da F-01 no modo vulnerável e bloqueio no modo seguro) ou `docs/midia/04-f01-vulneravel-desktop.png` ao lado de `docs/midia/05-f01-seguro-desktop.png`. Só usuários fictícios.

## Fontes dos números
| Número no texto | Fonte | Data |
|---|---|---|
| 7 falhas | `docs/falhas/README.md` (F-01 a F-07) | 2026-12-04 |
| 7 bloqueadas no modo seguro | `npm run auditoria` na revisão do PR #20 e do PR #21 ("Modo seguro: 7 PASS · 0 FALHA") | 2026-12-04 |
| 110 testes | `npm test` na revisão do PR #21 @ `4012af5` (15 arquivos, 110 testes) | 2026-12-04 |
| CVSS 3.1 por achado | `docs/auditoria/RELATORIO.md`; 11 notas recalculadas na revisão do PR #18 | 2026-12-04 |
| `npm audit` no CI | `.github/workflows/ci.yml` (PR #20); `npm audit --omit=dev --audit-level=high` exit 0 | 2026-12-04 |
| 2 falhas na correção do login | devolutiva do PR #20 (corrida: 50 simultâneas → 50×401; despejo: 429 → 401 após 5.000 logins) | 2026-12-04 |
