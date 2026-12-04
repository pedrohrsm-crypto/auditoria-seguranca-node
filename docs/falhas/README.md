# Catálogo das falhas plantadas

> **As falhas abaixo são intencionais.** Este app existe só para estudo e roda só local, com dados fictícios.
> Não use este código em produção. Pela decisão D-01 (#1), cada falha fica no modo `APP_MODO=vulneravel` e a
> correção acrescenta o caminho do modo `seguro`. **Ressalva:** a F-07 é a exceção da D-01 — dependência não
> alterna por modo; foi corrigida nos dois modos (`jsonwebtoken` 9.0.3) e o estado vulnerável fica na branch
> `estado/v0.1-vulneravel`. F-01 e F-02 têm o caminho `seguro` (frente `corrige-acesso`), F-04 e F-05 também (frente
> `corrige-webhook-injecao`), e F-03 e F-06 também (frente `corrige-segredo-login-dep`). **Ressalva da F-03:** ela é
> decidida pelo `APP_MODO` do **build** (`next build`), não só da execução — ver [F-03.md](F-03.md).

| ID | Falha | Classe (OWASP Top 10 2021) | Item da checklist SEG | Onde (preenchido pela frente) | Correção (PR) |
|---|---|---|---|---|---|
| F-01 | Cliente lê o pedido de outro cliente trocando o id na URL (IDOR) | A01 Quebra de controle de acesso | SEG-C-01 | `lib/acesso.ts:19` (rotas: `app/api/pedidos/[id]/route.ts:17`, `app/pedidos/[id]/page.tsx:16`) — [F-01.md](F-01.md) | [PR #17](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/17) (modo `seguro`) |
| F-02 | Rota de administração sem verificação de papel | A01 Quebra de controle de acesso | SEG-C-02 | `lib/acesso.ts:27` (rotas: `app/api/admin/pedidos/route.ts:12`, `app/api/admin/pedidos/[id]/cancelar/route.ts:16`, `app/admin/page.tsx:15`) — [F-02.md](F-02.md) | [PR #17](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/17) (modo `seguro`) |
| F-03 | "Chave" de pagamento exposta no bundle do navegador (`NEXT_PUBLIC_`) — valor **falso** | A02 Falhas criptográficas / exposição de segredo | SEG-C-05 | `app/checkout/form-checkout.tsx:9` (correção: `lib/pagamentos-chave.ts`, `next.config.ts`) — [F-03.md](F-03.md) | [PR #20](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/20) (modo `seguro`) |
| F-04 | Webhook de pagamento aceita evento sem assinatura (e sem idempotência) | A08 Falhas de integridade | SEG-C-06 | `app/api/webhooks/pagamento/route.ts:37`, `lib/pagamentos.ts:52` (correção: `lib/webhook.ts`) — [F-04.md](F-04.md) | [PR #19](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/19) (modo `seguro`) |
| F-05 | Injeção de SQL na busca do cardápio | A03 Injeção | SEG-C-04 | `lib/cardapio.ts:42` — [F-05.md](F-05.md) | [PR #19](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/19) (modo `seguro`) |
| F-06 | Login sem limite de tentativas (força bruta) | A07 Falhas de identificação e autenticação | SEG-C-07 | `app/api/login/route.ts:30` (correção: `lib/limite.ts`) — [F-06.md](F-06.md) | [PR #20](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/20) (modo `seguro`) |
| F-07 | Dependência com vulnerabilidade conhecida (`jsonwebtoken@8.5.1`) | A06 Componentes vulneráveis | SEG-C-09 | `package.json:21`, `lib/sessao.ts:1` (até a correção; hoje `package.json:22`, 9.0.3) — [F-07.md](F-07.md) | [PR #20](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/20) (nos dois modos; `npm audit` no CI) |

Cada falha tem um arquivo `F-0N.md` com: o que é, onde está (`arquivo:linha`), como explorar localmente (curl),
impacto, classe OWASP e como o teste `tests/seguranca/F-0N.test.ts` prova a falha no modo `vulneravel`. A prova do
bloqueio no modo `seguro` entra com cada PR de correção.

Para listar as marcas no código: `grep -rn "FALHA PLANTADA" app lib`.
