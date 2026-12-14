# auditoria-seguranca-node

> **⚠️ As falhas deste projeto são intencionais.** É um projeto de estudo: um app de delivery genérico com
> **7 falhas de segurança plantadas de propósito**. Roda **só local**, com dados fictícios. **Não use este código
> em produção e não exponha o modo `vulneravel` à internet.**

**Entrega Demo** é um app de delivery fictício (Next.js + SQLite) usado como cobaia de uma auditoria de segurança
completa: cada falha foi **plantada**, **explorada**, **corrigida** e **provada** por teste — antes e depois. O
repositório traz o app, o [relatório de auditoria](docs/auditoria/RELATORIO.md) e os PRs de correção. O mesmo código
roda em dois modos (`APP_MODO=vulneravel` e `seguro`), então dá para ver a falha acontecendo e o bloqueio, lado a lado.

![Demonstração: a Ana lê o pedido do Bruno no modo vulneravel; no modo seguro, o mesmo endereço devolve "Pedido não encontrado"](docs/midia/demo.gif)

*A falha F-01 (IDOR): no modo `vulneravel`, a Ana abre `/pedidos/3` e lê o pedido do Bruno; no modo `seguro`, a mesma
URL devolve "Pedido não encontrado".*

## Como rodar (só local)

Requer Node 22, a partir do 22.13 (`.nvmrc`: 22). Não precisa de compilador C++ nem de Visual Studio: o banco usa o módulo
nativo `node:sqlite`, que já vem no Node (D-04).

```bash
npm ci
cp .env.example .env.local   # valores de demonstração; nenhum é real
npm run db:reset             # recria dados/app.db com o seed fictício (pode repetir)
npm run dev                  # modo seguro (padrão): http://127.0.0.1:3000
APP_MODO=vulneravel npm run dev   # modo com as falhas (pare o anterior antes; a faixa do topo mostra o modo)
```

O servidor escuta só em `127.0.0.1`. A faixa amarela no topo de toda tela diz "App de estudo — falhas intencionais"
e mostra o modo atual.

### Usuários de demonstração

Todos fictícios (`@exemplo.test`), com a senha **`senha-demo-123`**:

| Usuário | Papel | Pedidos no seed |
|---|---|---|
| `ana@exemplo.test` | cliente | nº 1 e 2 |
| `bruno@exemplo.test` | cliente | nº 3 e 4 |
| `admin@exemplo.test` | admin | — |

## Telas

| Tela | Celular (360 px) | Desktop |
|---|---|---|
| Login | ![](docs/midia/01-login-360.png) | [ver](docs/midia/01-login-desktop.png) |
| Cardápio com busca | ![](docs/midia/02-cardapio-busca-360.png) | [ver](docs/midia/02-cardapio-busca-desktop.png) |
| Meus pedidos | ![](docs/midia/03-meus-pedidos-360.png) | [ver](docs/midia/03-meus-pedidos-desktop.png) |
| F-01 explorada (modo `vulneravel`) | ![](docs/midia/04-f01-vulneravel-360.png) | [ver](docs/midia/04-f01-vulneravel-desktop.png) |
| F-01 bloqueada (modo `seguro`) | ![](docs/midia/05-f01-seguro-360.png) | [ver](docs/midia/05-f01-seguro-desktop.png) |
| Administração | ![](docs/midia/06-admin-360.png) | [ver](docs/midia/06-admin-desktop.png) |

Os prints (2×) e o GIF são gerados por `npm run midia` (Playwright + `ffmpeg`; ver `scripts/midia.ts`).

## As 7 falhas

Gravidade pela escala CVSS 3.1 do [relatório](docs/auditoria/RELATORIO.md). "Como explorar" resume o comando; o
passo a passo, com a saída medida, está em `docs/falhas/F-0N.md`. Todos os comandos pedem o app em
`APP_MODO=vulneravel` em `127.0.0.1:3000`.

| ID | Falha | Gravidade | Onde | Correção | Como explorar no modo `vulneravel` |
|---|---|---|---|---|---|
| [F-01](docs/falhas/F-01.md) | Cliente lê pedido de outro (IDOR) | Média 6,5 | `lib/acesso.ts` | [PR #17](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/17) | Logada como Ana, abra `/pedidos/3` (é do Bruno) ou `curl -b ana.txt /api/pedidos/3` |
| [F-02](docs/falhas/F-02.md) | Administração sem verificação de papel | Alta 7,1 | `lib/acesso.ts` | [PR #17](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/17) | Como Ana, abra `/admin` ou `curl -b ana.txt /api/admin/pedidos` |
| [F-03](docs/falhas/F-03.md) | "Chave" de pagamento (falsa) no JS do navegador | Alta 7,5 | `app/checkout/form-checkout.tsx` | [PR #20](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/20) | Procure `demo_falso_pk_` nos JS de `/_next/static` que `/checkout` carrega |
| [F-04](docs/falhas/F-04.md) | Webhook de pagamento sem assinatura nem idempotência | Alta 7,5 | `app/api/webhooks/pagamento/route.ts`, `lib/pagamentos.ts` | [PR #19](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/19) | `curl -d '{"evento_id":"e1","pedido_id":2,"status":"pago"}' /api/webhooks/pagamento`, duas vezes |
| [F-05](docs/falhas/F-05.md) | Injeção de SQL na busca do cardápio | Alta 7,5 | `lib/cardapio.ts` | [PR #19](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/19) | Busca com `' UNION SELECT id, 0, email, senha_hash, 1 FROM usuarios --` |
| [F-06](docs/falhas/F-06.md) | Login sem limite de tentativas | Alta 7,4 | `app/api/login/route.ts` | [PR #20](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/20) | 30 `POST /api/login` com senha errada: 30 × 401, nenhum 429 |
| [F-07](docs/falhas/F-07.md) | Dependência vulnerável (`jsonwebtoken@8.5.1`) | Média 4,8 | `package.json` | [PR #20](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/pull/20) | `npm audit --omit=dev` no estado `estado/v0.1-vulneravel` |

**Estado vulnerável completo (F-01 a F-07):** branch
[`estado/v0.1-vulneravel`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/tree/estado/v0.1-vulneravel)
(`129fb88`), que não recebe commits. A F-07 é a exceção da decisão D-01: dependência não alterna por modo, então a
correção sobe a versão na `main` e o estado antigo fica só nessa branch. Para listar as marcas no código:
`grep -rn "FALHA PLANTADA" app lib`.

Além das 7 plantadas, a auditoria achou 4 falhas **não plantadas** (N-01 a N-04: cabeçalhos de segurança, CSRF no
login, logout que não invalida o token e `vitest` com avisos de segurança), descritas no relatório.

## Auditoria reexecutável

```bash
npm run auditoria
```

Roda as provas de `tests/seguranca/` (Vitest) e imprime, por falha, o estado do controle em cada modo. Saída colada
abaixo, medida em 2026-12-04 09:30 UTC sobre a `main` `9b354ff`:

```text
Placar da auditoria (SEG-C-14) — 2026-12-04T09:30:31.469Z · Node v22.23.5
Provas: tests/seguranca (descobertas pelo nome do describe) · catálogo: docs/falhas/README.md

ID   · controle · modo vulnerável · modo seguro · nota
-----·----------·-----------------·-------------·---------------------------------------------------------------------------
F-01 · SEG-C-01 · FALHA           · PASS        · testes vulnerável 3/3 · seguro 6/6
F-02 · SEG-C-02 · FALHA           · PASS        · testes vulnerável 4/4 · seguro 6/6
F-03 · SEG-C-05 · FALHA           · PASS        · testes vulnerável 1/1 · seguro 5/5
F-04 · SEG-C-06 · FALHA           · PASS        · testes vulnerável 3/3 · seguro 11/11
F-05 · SEG-C-04 · FALHA           · PASS        · testes vulnerável 3/3 · seguro 5/5
F-06 · SEG-C-07 · FALHA           · PASS        · testes vulnerável 2/2 · seguro 10/10
F-07 · SEG-C-09 · PASS            · PASS        · npm audit --omit=dev: 0 crítica(s), 0 alta(s); não alterna por modo (D-01)

Modo vulnerável: 6 FALHA · 1 PASS | Modo seguro: 7 PASS · 0 FALHA · 0 não implementado
```

Leitura: `FALHA` no modo vulnerável é o esperado (a falha existe e está provada); no modo seguro, `PASS` é o bloqueio
provado. O relatório completo — achados, gravidade, correção recomendada e o que não foi medido — está em
[`docs/auditoria/RELATORIO.md`](docs/auditoria/RELATORIO.md).

## Competências

**Principais:** Segurança de aplicações · Análise de vulnerabilidades · OWASP · Next.js · TypeScript

**Também usadas:** Code review · SQLite · Testes automatizados · Playwright · GitHub Actions

## Decisões técnicas

- **D-01 — modo duplo no mesmo código** ([#1](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/issues/1)).
  `APP_MODO=vulneravel | seguro` (padrão `seguro`). Se a correção apagasse a falha, o "antes" sumiria da `main` e a
  demonstração deixaria de rodar; duas pastas de app duplicariam regra de negócio. A decisão fica num ponto só,
  `lib/modo.ts` (`modoSeguro()`), e cada falha tem `// FALHA PLANTADA F-0N` na linha. Exceção: a F-07 (dependência).
- **D-02 — stack: Next.js (App Router) + TypeScript estrito + SQLite** ([#2](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/issues/2)).
  O escopo não usa nada que só o Postgres tenha, e o SQLite roda com `npm ci`, sem serviço extra.
- **D-04 — driver `node:sqlite`** ([#24](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/issues/24)).
  Módulo nativo do Node (≥ 22.13), síncrono, sem processo de servidor e **sem compilação na instalação**: o
  `better-sqlite3` da D-02 caía no `node-gyp` no Windows sem compilador C++ e o `npm ci` falhava. Um job de CI em
  `windows-latest` (`npm ci`, `db:reset`, `test`) guarda isso. O `prepare` executa só a primeira instrução, o que
  continua limitando a injeção da F-05 à leitura (`docs/falhas/F-05.md`).
- **Sessão: JWT HS256 em cookie `httpOnly`** assinado com `jsonwebtoken`. A versão antiga (8.5.1) foi fixada de
  propósito para ser a F-07; a correção sobe para a 9.x.
- **Testes de exploração como prova:** cada falha tem um teste que passa no modo `vulneravel` (a falha existe) e outro
  que passa no `seguro` (o bloqueio), e o teste novo só vale depois de ter sido visto falhar. É isso que o placar conta.
- **Autorização num lugar só** (`lib/acesso.ts`) e **SQL só com parâmetros** — a única exceção é o trecho marcado da F-05.
- **Pagamento simulado:** nenhum provedor real; o webhook é local e o segredo de exemplo é falso (`demo_falso_...`).
- **D-03 — atribuição** ([#14](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/issues/14)): as linhas de
  atribuição de commit e de PR são permitidas; identificador de modelo em qualquer outro lugar, não.

## O que ficaria para a versão completa

- **CSP aplicada** (a N-01 está só parcialmente corrigida: os cabeçalhos básicos entraram pelo PR #20, a CSP não), mais `Strict-Transport-Security` e cookie `secure` sob HTTPS.
- **MFA no painel de administração.**
- **Limite de tentativas distribuído** (ex.: Redis). O limitador do PR #20 é em memória, por processo; uma versão
  completa também confiaria no IP do cliente só atrás de proxy conhecido (hoje o IP pode ser forjado), trataria o
  mapa cheio — que falha fechado e pode bloquear todos por 15 min sob inundação, com poda O(n) — e limitaria o webhook.
- **SAST e DAST no CI** (hoje o CI roda lint, typecheck, testes, build, e2e e `npm audit` de produção).
- **Postgres com RLS**, para a autorização valer também no banco e não só em `lib/acesso.ts`.
- **Logs com redação** de dado pessoal e trilha de auditoria das ações do admin.
- **Rotação de segredos** (sessão, webhook, chave do provedor) e logout que invalida o token (N-03).
- **Webhook:** recusar cabeçalho `x-assinatura` com `=` extra e chave repetida (`lib/webhook.ts`); idempotência também
  por pedido — hoje, outro `evento_id` assinado para um pedido já pago grava um segundo pagamento.
- **404 de pedido alheio:** igualar também o **tempo de resposta** ao do pedido inexistente (a tela já é a mesma).
- Subir o `vitest` (N-04) e defesa de CSRF no login e no logout (N-02).

## Estrutura de pastas

```text
app/        telas e rotas da API (Next.js App Router)
lib/        regras de negócio: acesso.ts, modo.ts, pedidos, cardápio, sessão, webhook, limite de login
db/         schema.sql, seed.ts e o reset do banco local (npm run db:reset)
tests/      Vitest: unidade, rotas e tests/seguranca/ (as provas de cada falha)
e2e/        Playwright (celular 360 px)
scripts/    auditoria.ts (placar), midia.ts (prints e GIF), enviar-webhook.ts
docs/       falhas/ (F-0N.md), auditoria/ (relatório e checklist), midia/, gestão e decisões
```

## Licença

[MIT](LICENSE) — © 2026 Pedro. Projeto de estudo; sem garantia, e sem uso em produção.
