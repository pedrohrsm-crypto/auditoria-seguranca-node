# Relatório de auditoria de segurança — Entrega Demo

> **App de estudo.** As falhas F-01 a F-07 foram plantadas de propósito (ver `docs/falhas/`). O app roda só local,
> com SQLite e dados fictícios (`@exemplo.test`). Todo valor de "chave" citado aqui é **falso** (`demo_falso_...`).

| Campo | Valor |
|---|---|
| Data da auditoria | 2026-12-04 (medições entre 08:12 e 08:28 UTC) |
| SHA auditado | **`129fb88`** — o app vulnerável completo (merge do PR #15), preservado na branch `estado/v0.1-vulneravel`, que não recebe commits. Toda citação de linha é um permalink para esse SHA — **exceto 4 permalinks de código de correção**: 3 apontam para o `1d59747` (merge do PR #17: `lib/acesso.ts:15-19`, `lib/acesso.ts:24-27` e `app/admin/page.tsx:15`, seções 4.1 e 4.2) e 1 para o `0ca4693` (merge do PR #19: `lib/webhook.ts`, seção 4.4) —, conferido com `git show 129fb88:<arquivo> \| sed -n '<linha>p'`. A exploração por `curl` (seção 4) rodou às 08:13 sobre `5f73acd`, cujo código do app é idêntico ao do `129fb88` (o único commit entre os dois muda `docs/BOARD.md`). O placar (seção 6) foi medido na `main` do dia, `9b354ff` (com os PRs #17, #19 e #20), mesclada nesta branch |
| Modo | `APP_MODO=vulneravel` (caminho das falhas) no `129fb88`; o caminho `seguro` só é medido pelo placar, na `main` `9b354ff` (as 7 falhas: F-01 e F-02 pelo PR #17, F-04 e F-05 pelo #19, F-03, F-06 e F-07 pelo #20) |
| Bancada | Node 22.23.5, npm 11.19.0, Linux; `next dev` e `next build` + `next start` locais |
| Auditor | frente `relatorio-auditoria` (#7) |
| Referências | `docs/auditoria/CHECKLIST-SEG.md` (SEG-C-01 a 14), OWASP Top 10 2021, CVSS 3.1 |

Permalinks: 129fb88=34 · 1d59747=3 (correção F-01/F-02, PR #17) · 0ca4693=1 (correção F-04, PR #19)

## 1. Sumário executivo

O Entrega Demo, no modo `vulneravel`, **não deve ser exposto a ninguém**. Só com `curl` (as cinco reproduções da seção 4.1 rodaram entre 08:13:19 e 08:13:23 UTC),
um visitante **sem login** lê o banco inteiro, com e-mails e hashes de senha (F-05), marca pedidos como pagos sem
pagar (F-04) e baixa a chave do provedor de pagamentos no JavaScript público (F-03). Qualquer cliente logado lê os
pedidos dos outros (F-01) e usa a área de administração (F-02). O login aceita tentativas sem limite (F-06), e a
biblioteca de sessão tem três avisos de segurança publicados (F-07).

As **7 falhas plantadas foram reproduzidas**, cada uma com a prova reexecutável de `tests/seguranca/` (F-01 a F-06) ou
com o `npm audit` (F-07). A auditoria achou também **4 falhas não plantadas**: nenhum cabeçalho de segurança
(N-01, SEG-C-10), login e logout sem defesa de CSRF (N-02, SEG-C-03), logout que não invalida o token (N-03) e
vulnerabilidade crítica numa dependência de desenvolvimento (N-04, `vitest`).

Pela escala do CVSS 3.1: **5 achados Altos, 5 Médios e 1 Baixo**; nenhum Crítico, porque a injeção de SQL fica
restrita à leitura (o driver roda uma instrução por consulta) e o pagamento é simulado.

O placar `npm run auditoria` (SEG-C-14) mostra hoje, na `main` `9b354ff`, **6 FALHA · 1 PASS no modo vulnerável**
(o PASS é a F-07, cuja dependência já foi atualizada; ela não alterna por modo) e **7 PASS · 0 FALHA no modo seguro**:
F-01 e F-02 (PR #17), F-04 e F-05 (PR #19) e F-03, F-06 e F-07 (PR #20) estão bloqueadas. A N-01 ficou
**parcialmente corrigida** pelo PR #20 (cabeçalhos presentes, sem CSP); N-02 a N-04 seguem abertas.

**Ordem que a auditoria recomendou:** F-05 e F-04 (exploráveis sem login, com efeito no banco e no dinheiro),
depois F-06 e F-03 (trocar a chave no provedor, além de tirá-la do bundle); N-01 e N-02 custam poucas linhas e
deviam entrar junto. **Situação hoje:** as sete já estão corrigidas no modo seguro; o que sobra é a CSP (N-01), a
defesa de CSRF no login e no logout (N-02), a revogação do token (N-03), o `vitest` (N-04) e, num caso real, a troca da chave
no provedor.

## 2. Escopo e método

- **Caixa branca, local, somente leitura.** Li todo o código de `app/`, `lib/`, `db/`, `next.config.ts` e
  `package.json` no SHA auditado e explorei o app rodando na bancada (`127.0.0.1`), com o seed de demonstração
  (`npm run db:reset`). Nenhum arquivo do app foi alterado; esta frente só acrescenta `docs/auditoria/RELATORIO.md`,
  `scripts/auditoria.ts` e o script `auditoria` do `package.json`.
- **Checklist:** os 14 controles da `CHECKLIST-SEG.md` foram aplicados um a um (seção 5).
- **Prova:** cada achado tem um teste (`tests/seguranca/F-0N.test.ts`) ou um comando com a saída medida nesta data.
  Cada `arquivo:linha` é um permalink para o `129fb88` (exceto os 4 de código de correção: 3 do PR #17, no
  `1d59747`, seções 4.1 e 4.2, e 1 do PR #19, no `0ca4693`, seção 4.4), conferido com `git show 129fb88:<arquivo> | sed -n '<linha>p'`
  em 2026-12-04 08:45 UTC. O que não existe nesse SHA é citado pelo símbolo ou pela chave.
- **Gravidade:** vetor CVSS 3.1 base, com a justificativa numa linha; a faixa (Crítica ≥ 9,0; Alta 7,0–8,9;
  Média 4,0–6,9; Baixa 0,1–3,9) vem da nota. Onde o pagamento é simulado, avaliei o impacto **como se o provedor
  fosse real**, salvo quando dito.
- **Fora do escopo:** infraestrutura de hospedagem (não há), TLS, provedor de pagamento real, negação de serviço
  volumétrica.

## 3. Tabela de achados

Legenda da coluna Prova: **T** = teste em `tests/seguranca/` (roda no `npm test` e no `npm run auditoria`);
**C** = comando medido em 2026-12-04 nesta bancada (saída na seção 4).

| ID | Título | Gravidade (CVSS 3.1) | Controle | OWASP 2021 | Arquivo:linha (permalink, SHA `129fb88`) | Prova | Correção recomendada |
|---|---|---|---|---|---|---|---|
| F-01 | Cliente lê pedido de outro cliente trocando o id (IDOR) | **Média 6,5** `AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N` — qualquer conta lê nome, e-mail e endereço de todos os clientes; não altera nada | SEG-C-01 | A01 | [`lib/acesso.ts:13`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/acesso.ts#L13) (chamado em [`app/api/pedidos/[id]/route.ts:17`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/pedidos/%5Bid%5D/route.ts#L17), [`app/pedidos/[id]/page.tsx:16`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/pedidos/%5Bid%5D/page.tsx#L16)) | T `F-01 — modo vulneravel`; C 4.1 | 4.1 |
| F-02 | Área de administração sem verificação de papel | **Alta 7,1** `AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:L/A:N` — qualquer conta lista todos os pedidos com e-mail (C:H) e cancela pedido alheio (I:L) | SEG-C-02 | A01 | [`lib/acesso.ts:18`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/acesso.ts#L18) (chamado em [`app/api/admin/pedidos/route.ts:12`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/admin/pedidos/route.ts#L12), [`app/api/admin/pedidos/[id]/cancelar/route.ts:16`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/admin/pedidos/%5Bid%5D/cancelar/route.ts#L16), [`app/admin/page.tsx:14`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/admin/page.tsx#L14)) | T `F-02 — modo vulneravel`; C 4.1 | 4.2 |
| F-03 | Chave do provedor de pagamentos no bundle do navegador (`NEXT_PUBLIC_`) | **Alta 7,5** `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N` — o JS que a contém é baixado sem login; o abuso no provedor não foi somado (adaptador simulado) | SEG-C-05 | A02 | [`app/checkout/form-checkout.tsx:9`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/checkout/form-checkout.tsx#L9) (enviada em [`:44`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/checkout/form-checkout.tsx#L44)) | T `F-03 — modo vulneravel`; C 4.3 | 4.3 |
| F-04 | Webhook de pagamento sem assinatura e sem idempotência | **Alta 7,5** `AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:H/A:N` — qualquer um marca qualquer pedido como pago, e o mesmo evento gera pagamento em dobro | SEG-C-06 | A08 | [`app/api/webhooks/pagamento/route.ts:21`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/webhooks/pagamento/route.ts#L21), [`lib/pagamentos.ts:40`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/pagamentos.ts#L40) | T `F-04 — modo vulneravel`; C 4.1 | 4.4 |
| F-05 | Injeção de SQL na busca do cardápio | **Alta 7,5** `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N` — sem login, `UNION SELECT` lê qualquer tabela; escrita não, porque o `better-sqlite3` roda uma instrução por `prepare` | SEG-C-04 | A03 | [`lib/cardapio.ts:33`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/cardapio.ts#L33) | T `F-05 — modo vulneravel`; C 4.1 | 4.5 |
| F-06 | Login sem limite de tentativas (força bruta) | **Alta 7,4** `AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:N` — o sucesso depende de senha fraca (AC:H); a conta tomada, inclusive a de admin, lê e age em nome da vítima | SEG-C-07 | A07 | [`app/api/login/route.ts:27`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/login/route.ts#L27) | T `F-06 — modo vulneravel`; C 4.1 | 4.6 |
| F-07 | Dependência com vulnerabilidade conhecida (`jsonwebtoken@8.5.1`) | **Média 4,8** `AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:L/A:N` — o npm classifica como alta; aqui o caminho explorável exige `verify` sem `algorithms` ou chave assimétrica, que o app não usa hoje (AC:H) | SEG-C-09 | A06 | [`package.json:21`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/package.json#L21) (chave `dependencies.jsonwebtoken`), [`lib/sessao.ts:1`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/sessao.ts#L1) | C 5 (`npm audit --omit=dev`) | 4.7 |
| N-01 | **Não plantado.** Nenhum cabeçalho de segurança (no `129fb88`; **parcialmente corrigido** pelo PR #20, sem CSP) | **Média 4,3** `AV:N/AC:L/PR:N/UI:R/S:U/C:N/I:L/A:N` — sem `X-Frame-Options`/CSP, qualquer site emoldura `/admin` ou `/checkout` (clickjacking); exige a vítima clicar | SEG-C-10 | A05 | [`next.config.ts:3-7`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/next.config.ts#L3-L7) (o objeto não tem `headers()`) | C 4.8 | 4.8 |
| N-02 | **Não plantado.** Login e logout sem defesa de CSRF | **Média 4,3** `AV:N/AC:L/PR:N/UI:R/S:U/C:L/I:N/A:N` — um site de terceiro loga a vítima na conta do atacante; o endereço e os pedidos que ela fizer caem nessa conta | SEG-C-03 | A01 | [`app/api/login/route.ts:8`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/login/route.ts#L8), [`app/api/logout/route.ts:4`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/logout/route.ts#L4) (não chamam `mesmaOrigem`) | C 4.9 | 4.9 |
| N-03 | **Não plantado.** Logout não invalida o token da sessão | **Baixa 3,1** `AV:N/AC:H/PR:N/UI:R/S:U/C:L/I:N/A:N` — o JWT copiado antes de sair continua valendo até 8 h; exige roubar o token antes (cookie `httpOnly`) | fora da lista (mais perto de SEG-C-08) | A07 | [`app/api/logout/route.ts:6`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/logout/route.ts#L6) (só apaga o cookie), [`lib/sessao.ts:24`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/sessao.ts#L24) (validade 8 h) | C 4.10 | 4.10 |
| N-04 | **Não plantado.** `vitest@3.2.7` (dev) com avisos crítico e moderado | **Média 6,7** `AV:L/AC:H/PR:L/UI:R/S:U/C:H/I:H/A:H` — roda só na bancada e no CI, nunca no app servido; explorar exige controlar opções do executor ou o registro de mocks | SEG-C-09 (escopo dev) | A06 | [`package.json:36`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/package.json#L36) (chave `devDependencies.vitest`), [`package-lock.json:7685`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/package-lock.json#L7685) e [`:7237`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/package-lock.json#L7237) (`tinypool`) | C 5 (`npm audit`) | 4.11 |

**Contagem:** 11 achados — 5 Altos (F-02, F-03, F-04, F-05, F-06), 5 Médios (F-01, F-07, N-01, N-02, N-04) e
1 Baixo (N-03). A F-01 fica em Média pela fórmula (só confidencialidade, exige conta), mas vaza dado pessoal de todos
os clientes: na ordem de correção ela vem junto da F-02.

## 4. Detalhe e correção recomendada

Comandos com o app em `APP_MODO=vulneravel` na porta 3200 (`next dev`) ou 3201 (`next start`), banco recriado por
`npm run db:reset`. `ana.txt` é o cookie da Ana (cliente, dona dos pedidos 1 e 2):
`curl -s -c ana.txt -H 'content-type: application/json' -d '{"email":"ana@exemplo.test","senha":"senha-demo-123"}' $B/api/login`.

### 4.1 Reprodução (F-01, F-02, F-04, F-05, F-06) e correção da F-01

Medido em 2026-12-04 08:13 UTC, `next dev`, sobre `5f73acd` (código do app idêntico ao `129fb88`):

```text
--F-01  curl -b ana.txt $B/api/pedidos/3                     → 200 (pedido do Bruno)
--F-02  curl -b ana.txt $B/api/admin/pedidos                 → 200
--F-05  busca=' UNION SELECT id, 0, email, senha_hash, 1 FROM usuarios --
        "nome":"ana@exemplo.test"  "nome":"bruno@exemplo.test"  "nome":"admin@exemplo.test"
--F-04  POST /api/webhooks/pagamento {"evento_id":"evt_aud_1","pedido_id":2,"status":"pago"}, sem assinatura
        {"recebido":true,"pedido":{"id":2,"status":"pago"}}
--F-06  30 senhas erradas na conta da Ana                    → 30 401 (nenhum 429)
```

**Correção F-01 — implementada no modo seguro pelo PR #17** ([`lib/acesso.ts:15-19 no merge 1d59747`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/1d59747/lib/acesso.ts#L15-L19)):
compara o dono ou o papel admin, só em `lib/acesso.ts`, e mantém o caminho plantado para o modo `vulneravel` (D-01):

```ts
if (sessao === null) return false;
if (modoSeguro()) {
  return pedido.usuario_id === sessao.id || ehAdmin(sessao);
}
return pedido.usuario_id > 0; // FALHA PLANTADA F-01 — ver docs/falhas/F-01.md
```

A resposta continua **404** (e não 403) para o pedido alheio, para não revelar quais ids existem. Prova:
`F-01 — modo seguro` 6/6 no placar (seção 6).

### 4.2 F-02 — correção (implementada no modo seguro pelo PR #17)

Trecho [`lib/acesso.ts:24-27 no merge 1d59747`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/1d59747/lib/acesso.ts#L24-L27):

```ts
if (modoSeguro()) {
  return ehAdmin(sessao);
}
return sessao !== null; // FALHA PLANTADA F-02 — ver docs/falhas/F-02.md
```

No modo seguro a API devolve 403 ao cliente e a tela `/admin` o manda para `/pedidos` ([`app/admin/page.tsx:15 no merge 1d59747`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/1d59747/app/admin/page.tsx#L15)).
Prova: `F-02 — modo seguro` 6/6 no placar (seção 6).

### 4.3 F-03 — prova no build de produção e correção

Medido em 2026-12-04 08:13 UTC:

`APP_MODO=vulneravel NEXT_PUBLIC_PAGAMENTOS_CHAVE=demo_falso_pk_nao_e_chave_real npm run build`, depois `next start`:

```text
$ grep -rl demo_falso_pk_nao .next/static
.next/static/chunks/327havfhk5y0-.js
$ curl -s -o c.js -w '%{http_code}\n' http://127.0.0.1:3201/_next/static/chunks/327havfhk5y0-.js   # sem cookie
200
$ grep -o 'demo_falso_pk_[a-z_]*' c.js
demo_falso_pk_nao_e_chave_real
```

O nome do arquivo muda a cada build. O teste `F-03` usa uma marca aleatória por execução, o que prova que o valor
veio do ambiente do build.

Um `if (modoSeguro())` no componente cliente **não resolve**: a cópia de `NEXT_PUBLIC_*` é feita no build, nos dois
modos (ver `docs/falhas/F-03.md`, "Atenção para a correção"). Recomendo o caminho 1 de lá: o segredo vive só no
servidor, com nome sem `NEXT_PUBLIC_`, e o servidor abre a cobrança.

```ts
// lib/pagamentos-servidor.ts — só importado por rotas (nunca por 'use client')
import 'server-only';
export function chavePagamentos(): string {
  const chave = process.env.PAGAMENTOS_CHAVE;
  if (!chave) throw new Error('PAGAMENTOS_CHAVE não definido. Veja o .env.example.');
  return chave;
}
// app/api/pedidos/route.ts — a rota não lê mais `x-pagamentos-chave`
const cobranca = abrirCobrancaSimulada(pedido.id, chavePagamentos());
```

Num caso real, **trocar a chave no provedor** é obrigatório: a antiga ficou em todo build e cache que serviu o JS.

### 4.4 F-04 — correção (o modo seguro entrou pelo PR #19; prova: `F-04 — modo seguro` 11/11 no placar)

> **Recomendação original, não o código integrado.** O trecho abaixo é o que esta auditoria recomendou (HMAC do corpo
> + `UNIQUE`). O PR #19 implementou de outro jeito: cabeçalho `x-assinatura: t=<unix>,v1=<hex>`, com o HMAC sobre
> `"<t>.<corpo>"`, janela de 5 minutos e reserva do evento em `eventos_webhook` — ver
> [`lib/webhook.ts` no merge 0ca4693](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/0ca4693/lib/webhook.ts).
> **Não há `UNIQUE` em `pagamentos.evento_id`** (de propósito no schema; ver o permalink abaixo): a idempotência vem só
> da reserva em `eventos_webhook`, e outro `evento_id` assinado para pedido já pago ainda grava um segundo pagamento
> (fica para a versão completa).

```ts
// app/api/webhooks/pagamento/route.ts — antes do JSON.parse
const recebida = Buffer.from(req.headers.get('x-assinatura') ?? '', 'hex');
const esperada = createHmac('sha256', segredoWebhook()).update(corpoBruto).digest();
if (recebida.length !== esperada.length || !timingSafeEqual(recebida, esperada)) {
  return NextResponse.json({ erro: 'Assinatura inválida.' }, { status: 401 });
}
// lib/pagamentos.ts — dentro da transação, antes do UPDATE
const reservado = db
  .prepare('INSERT INTO eventos_webhook (id, recebido_em) VALUES (?, ?) ON CONFLICT(id) DO NOTHING')
  .run(eventoId, agora.toISOString());
if (reservado.changes === 0) return 'evento_repetido'; // 200 sem efeito
```

Recomendado também: `UNIQUE` em `pagamentos.evento_id` como segunda barreira (coluna em [`db/schema.sql:67`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/db/schema.sql#L67); o arquivo é idêntico no `129fb88` e no `0ca4693`, e nos dois não há `UNIQUE` nessa coluna).

### 4.5 F-05 — correção (o modo seguro entrou pelo PR #19; prova: `F-05 — modo seguro` 5/5 no placar)

```ts
const sql =
  'SELECT id, restaurante_id, nome, descricao, preco_centavos FROM pratos ' +
  'WHERE nome LIKE @termo OR descricao LIKE @termo ORDER BY id';
return obterDb().prepare(sql).all({ termo: `%${busca}%` }) as PratoBuscado[];
```

Com o parâmetro, `d'água` deixa de quebrar (hoje dá `SQLITE_ERROR` e 500) e o payload `UNION` vira texto comum.

> **Nota de 2026-12-14 (D-04, #24, PR #26):** o driver passou de `better-sqlite3` para o `node:sqlite`. Na tabela
> (§3), "o `better-sqlite3` roda uma instrução por `prepare`" descreve o SHA `129fb88`. Com o `node:sqlite`, uma
> segunda instrução injetada (`; DELETE …`) é ignorada em silêncio em vez de lançar erro; a escrita continua
> impossível e a nota 7,5 (`I:N`) não muda. Medição em `docs/falhas/F-05.md`.

### 4.6 F-06 — correção

Um módulo único consultado **antes** de `autenticar` ([`app/api/login/route.ts:27`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/login/route.ts#L27)), com chave por IP e por conta:

```ts
// lib/limite.ts
const JANELA_MS = 15 * 60_000;
const MAX_FALHAS = 5;
export function bloqueado(chave: string, agora = Date.now()): number | null { /* segundos até liberar, ou null */ }
export function registrarFalha(chave: string, agora = Date.now()): void { /* … */ }
// na rota: se bloqueado(`ip:${ip}`) ?? bloqueado(`conta:${email}`) → 429 com Retry-After
```

Em memória basta para o app local; com mais de uma instância, o contador vai para o banco. Registrar as falhas
sem o e-mail completo no log (SEG-C-11).

### 4.7 F-07 — correção

`npm install jsonwebtoken@^9.0.3` (a única versão corrigida que o npm oferece), revisar `lib/sessao.ts` contra as
mudanças da v9 e manter `algorithms: ['HS256']` no `verify`. Ligar `npm audit --omit=dev --audit-level=high` no CI
(o placar já mede: a linha F-07 vira PASS quando o audit de produção zera altas e críticas). Preservar o estado
vulnerável na branch `estado/v0.1-vulneravel` antes (exceção da D-01).

### 4.8 N-01 — cabeçalhos ausentes (SEG-C-10) · não plantado

> **Situação após o PR #20: parcialmente corrigido.** O `next.config.ts` da `main` `9b354ff` já envia `nosniff`,
> `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` e `Cross-Origin-Opener-Policy` nos dois modos;
> **continua sem CSP** (nem em modo de relatório) nem `Strict-Transport-Security`. A medição abaixo é a do `129fb88`.

Medido em `next start` (build de produção), 2026-12-04 08:13 UTC. Para `/login`, `/cardapio` e `/api/pratos`,
`curl -s -D - -o /dev/null <url> | grep -iE 'x-frame|x-content-type|referrer-policy|permissions-policy|content-security|strict-transport'`
não devolve **nenhuma** linha; a resposta tem só `HTTP/1.1 200 OK` e cabeçalhos de cache e conteúdo. O
`next dev` dá o mesmo resultado. (`X-Powered-By` já está desligado: [`next.config.ts:6`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/next.config.ts#L6).)

Correção, num lugar só (`next.config.ts`), CSP primeiro em modo de relatório, como pede a checklist:

```ts
async headers() {
  return [{
    source: '/:path*',
    headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Content-Security-Policy-Report-Only', value: "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
    ],
  }];
},
```

Pela D-01, se a frente preferir alternar por modo, a decisão fica em `lib/modo.ts`; cabeçalho não carrega segredo,
então ligá-los nos dois modos também é defensável.

### 4.9 N-02 — login e logout sem CSRF (SEG-C-03) · não plantado

As rotas que mudam estado com cookie (`POST /api/pedidos` e o cancelamento) chamam `mesmaOrigem` (`lib/origem.ts`) e
recusam pedido de outro site (medido: `sec-fetch-site: same-site` no cancelamento → **403**). Login e logout não:

```text
$ curl -s -D - -o /dev/null -H 'content-type: application/json' \
    -H 'origin: http://atacante.exemplo.test' -H 'sec-fetch-site: cross-site' \
    -d '{"email":"bruno@exemplo.test","senha":"senha-demo-123"}' $B/api/login
HTTP/1.1 200 OK
set-cookie: sessao=<token>; Path=/; Expires=Fri, 04 Dec 2026 16:13:23 GMT; Max-Age=28800; HttpOnly; SameSite=lax
$ curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'origin: http://atacante.exemplo.test' \
    -H 'sec-fetch-site: cross-site' $B/api/logout
200
```

Login CSRF: uma página de terceiro envia o formulário com as credenciais do **atacante**; a vítima passa a usar a
conta dele, e o endereço e os pedidos que fizer ficam visíveis para ele. O `SameSite=lax` não ajuda, porque o login
não depende de cookie anterior. Um `fetch` de outro site com `content-type: application/json` esbarra no preflight
de CORS, que o app não libera; o vetor prático é um `<form enctype="text/plain">`, cujo corpo pode ser montado para
formar um JSON válido — a rota usa `req.json()` e não confere o `content-type`. **[não conferido no navegador]**:
a prova acima é por `curl`.

Correção: a mesma defesa que as outras rotas já usam, no início dos dois handlers:

```ts
if (!mesmaOrigem(req)) {
  return NextResponse.json({ erro: 'Origem não permitida.' }, { status: 403 });
}
```

(o `POST()` do logout passa a receber `req: Request`). Exigir `content-type: application/json` também corta o
formulário simples.

### 4.10 N-03 — logout não invalida o token · não plantado

```text
login como Bruno → guarda o token do cookie
POST /api/logout                          → 200 (o cookie é apagado)
GET /api/pedidos com o token guardado     → 200
```

O JWT é sem estado e vale 8 h ([`lib/sessao.ts:24`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/sessao.ts#L24)); o logout só pede ao navegador para apagar o cookie
([`app/api/logout/route.ts:6`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/app/api/logout/route.ts#L6)). Quem copiou o token antes (máquina compartilhada, extensão, proxy) continua dentro.
Correção: versão de sessão por usuário, conferida no `lerToken`:

```ts
// usuarios.sessao_versao INTEGER NOT NULL DEFAULT 0; o JWT leva `ver`
// logout: UPDATE usuarios SET sessao_versao = sessao_versao + 1 WHERE id = ? (conferir info.changes === 1)
// lerToken: rejeita se carga.ver !== versão atual do usuário
```

Alternativa mais barata: validade curta (ex.: 30 min) com renovação.

### 4.11 N-04 — `vitest` com avisos crítico e moderado (dev) · não plantado

`npm audit` sem `--omit=dev` (seção 5) acusa `vitest` (crítica, via `tinypool` e `@vitest/mocker`). Não vai para o
app servido nem para o bundle, por isso a F-07 continua sendo a única falha de produção. O risco é na bancada e no
CI. Correção: subir o `vitest` para a versão que o `npm audit` indica (`5.1.2`, major), numa frente própria, com a
suíte inteira verde antes e depois. **[não conferido]**: se a configuração deste repositório (`pool: 'forks'`, sem
modo navegador) alcança os caminhos vulneráveis.

## 5. Dependências: `npm audit` (2026-12-04 08:12 UTC sobre `5f73acd`, mesmo `package-lock.json` do `129fb88`; repetido às 08:43 na `main` `5f3529f` pelo placar, com o mesmo resultado; Node 22.23.5, npm 11.19.0, após `npm ci`)

**Produção (`npm audit --omit=dev`), exit 1:**

```text
jsonwebtoken  <=8.5.1
Severity: high
  GHSA-8cf7-32gw-wr33  unrestricted key type could lead to legacy keys usage
  GHSA-hjrf-2m68-5959  insecure implementation of key retrieval function (RSA → HMAC)
  GHSA-qwph-4952-7xr6  signature validation bypass due to insecure default algorithm in jwt.verify()
fix available via `npm audit fix --force` → jsonwebtoken@9.0.3 (breaking change)
1 high severity vulnerability
```

Resumo: **1 alta** de produção, só no `jsonwebtoken` (F-07). Nenhuma crítica de produção. Igual à medição de
2026-12-03 em `docs/falhas/F-07.md`.

**Tudo, incluindo dev (`npm audit`):** 4 vulnerabilidades — 2 críticas (`vitest`, `tinypool`), 1 alta
(`jsonwebtoken`), 1 moderada (`@vitest/mocker`). As de dev são o achado N-04.

## 6. Placar reexecutável (`npm run auditoria`, SEG-C-14)

`scripts/auditoria.ts` roda as provas de `tests/seguranca/` com o Vitest (relatório JSON), descobre cada teste
**pelo nome** do primeiro `describe` — o ID (`F-0N` das plantadas ou `N-0N` das não plantadas) e o modo (`modo vulneravel` ou `modo seguro`) — e lê o controle
SEG-C na tabela de `docs/falhas/README.md`. Não há lista fixa: um `describe('F-0N — modo seguro: …')` acrescentado
por uma frente `corrige-*` entra sozinho. A F-07, que não alterna por modo (D-01), é medida pelo
`npm audit --omit=dev`.

Leitura de cada célula (estado do **controle** naquele modo):

| Modo | Célula | Quando |
|---|---|---|
| vulnerável | `FALHA` | a prova "a falha existe" passou (o esperado pela D-01) |
| vulnerável | `ERRO` | a prova do vulnerável quebrou — o placar sai com código 1 |
| seguro | `PASS` / `FALHA` | os testes `modo seguro` passaram / algum falhou |
| seguro | `não implementado` | ainda não há teste `modo seguro` para a falha |
| vulnerável · seguro | `FALHA` · `não implementado` | o caso "vulnerável · não implementado": a falha está provada e ainda não existe caminho seguro (foi o retrato de F-03 e F-06 até o PR #20) |
| qualquer | `não medido` | sem teste e sem medição alternativa (ex.: `npm audit` sem rede) |

Sai com 0 quando mediu (mesmo com `FALHA`, que é o retrato atual) e com 1 quando a medição falhou (Vitest sem
relatório, arquivo de prova que não carrega, prova do vulnerável quebrada).

Saída literal, medida em 2026-12-04 09:30 UTC (Node 22.23.5, após `npm ci`) nesta branch com a `main` `9b354ff`
mesclada (PRs #17, #19 e #20). Evolução, com o mesmo script e sem editar a descoberta: 0 PASS · 1 FALHA · 6 não
implementado (08:14, sobre `5f73acd`); 4 PASS · 1 FALHA · 2 não implementado (08:43, `5f3529f`, com #17 e #19);
**7 PASS · 0 FALHA** agora, com o #20. Os testes `modo seguro` das frentes `corrige-*` entraram sozinhos.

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

O PASS do modo vulnerável na F-07 é o esperado: a correção sobe a versão nos dois modos (D-01), e o
`npm audit --omit=dev` fica limpo. O caso "vulnerável · não implementado" da legenda foi o retrato de F-03 e F-06
antes do PR #20.

**Visto funcionar nos outros caminhos** (arquivo temporário `tests/seguranca/zz-temporario.test.ts`, apagado
depois): com um `describe('F-01 — modo seguro: …')` verde, a linha F-01 virou `PASS`; com um
`describe('F-02 — modo seguro: …')` vermelho, `FALHA`; com um teste vermelho em `F-05 — modo vulneravel`, a F-05
virou `ERRO` e o placar saiu com **1**; com um arquivo que lança ao carregar, o placar listou
`arquivo de prova não carregou`. Nenhuma linha do script cita F-01…F-07.

Os achados N-01 a N-04 ainda **não** estão no placar (a medição abaixo é histórica, de 08:43 sobre `5f3529f`): não têm teste em `tests/seguranca/` (esta frente não toca
testes). O script descobre IDs `F-0N` **e** `N-0N` (`/^([FN]-\d{2})\b/` no `describe` e `/^[FN]-\d{2}$/` no catálogo).
Prova, com um arquivo temporário apagado depois (`describe('N-01 — modo vulneravel: …')` verde e
`describe('N-01 — modo seguro: …')` vermelho), em 2026-12-04 08:43 UTC:

```text
== ANTES (script do 806d4c8, só F-)
Modo vulnerável: 7 FALHA · 0 PASS | Modo seguro: 4 PASS · 1 FALHA · 2 não implementado      ← N-01 ignorado
== DEPOIS
N-01 · (fora do catálogo) · FALHA           · FALHA            · testes vulnerável 1/1 · seguro 0/1
Modo vulnerável: 8 FALHA · 0 PASS | Modo seguro: 4 PASS · 2 FALHA · 2 não implementado
```

Sem uma linha `N-0N` no catálogo `docs/falhas/README.md`, o achado aparece como `(fora do catálogo)`; com ela, ganha o
controle SEG-C.

## 7. Controles da checklist SEG

| Controle | Situação no `129fb88` (modo vulnerável); modo seguro na `main` `9b354ff` | Evidência |
|---|---|---|
| SEG-C-01 Autorização perto do dado | **FALHA** no vulnerável · **PASS** no seguro | F-01 (seguro pelo PR #17). A lista `GET /api/pedidos` filtra o dono no SQL ([`lib/pedidos.ts:47`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/pedidos.ts#L47)) — correto |
| SEG-C-02 Papel nas rotas privilegiadas | **FALHA** no vulnerável · **PASS** no seguro | F-02 (seguro pelo PR #17), no módulo único `lib/acesso.ts` |
| SEG-C-03 CSRF em POST com cookie | **Parcial** | `mesmaOrigem` em `POST /api/pedidos` e no cancelamento (403 medido); falta em login/logout (N-02) |
| SEG-C-04 Injeção | **FALHA** no vulnerável · **PASS** no seguro | F-05 (seguro pelo PR #19). Todo o resto do SQL usa `?` (conferido em `lib/*.ts`) |
| SEG-C-05 Segredo fora do cliente | **FALHA** no vulnerável · **PASS** no seguro | F-03 (seguro pelo PR #20). `SESSAO_SEGREDO` e `WEBHOOK_SEGREDO` não têm `NEXT_PUBLIC_` |
| SEG-C-06 Webhook assinado e idempotente | **FALHA** no vulnerável · **PASS** no seguro | F-04 (seguro pelo PR #19) |
| SEG-C-07 Limite de tentativas | **FALHA** no vulnerável · **PASS** no seguro | F-06 (seguro pelo PR #20, limitador em memória por processo); o webhook anônimo que escreve também não tem limite (fecha com a assinatura da F-04) |
| SEG-C-08 Comparação e geração de segredo | **PASS** | `timingSafeEqual` em [`lib/senha.ts:36`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/senha.ts#L36); sal por `randomBytes` em [`lib/senha.ts:23`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/senha.ts#L23). Ver N-03 (revogação) |
| SEG-C-09 Dependências | **PASS** (produção) · N-04 aberta (dev) | F-07 corrigida pelo PR #20 (`jsonwebtoken` 9.0.3, `npm audit --omit=dev` limpo no placar e passo novo no CI). No `129fb88` era **FALHA** e não havia portão de audit no CI |
| SEG-C-10 Cabeçalhos de segurança | **Parcial** | N-01: o PR #20 acrescentou `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` e `Cross-Origin-Opener-Policy` em `next.config.ts`; **ainda sem CSP**. No `129fb88` era **FALHA** |
| SEG-C-11 Dado pessoal em log | **PASS** | Nenhum `console.*` em `app/` ou `lib/`; `db/reset.ts` só loga o caminho do banco e a mensagem do erro. Login responde "E-mail ou senha inválidos." sem dizer qual errou, e o hash fantasma ([`lib/usuarios.ts:9`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/usuarios.ts#L9)) iguala o tempo |
| SEG-C-12 Senha | **PASS** | scrypt com sal de 16 bytes e mínimo de 8 caracteres ([`lib/senha.ts:4`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/senha.ts#L4), [`:19-26`](https://github.com/pedrohrsm-crypto/auditoria-seguranca-node/blob/129fb88/lib/senha.ts#L19-L26)) |
| SEG-C-13 Rotas de teste | **PASS** | Nenhuma rota de depuração em `app/` (`find app -type d` sem `debug`/`teste`) |
| SEG-C-14 Verificação reexecutável | **PASS** a partir deste PR | `npm run auditoria` (seção 6) |

## 8. Não medido

- **Exploração no navegador:** todos os achados foram provados por teste e `curl`. O login CSRF (N-02) e o
  clickjacking (N-01) não foram demonstrados com uma página atacante real.
- **N-04:** se a configuração do Vitest deste repositório alcança os caminhos vulneráveis de `tinypool` e
  `@vitest/mocker`.
- **F-07:** a forja de token não foi tentada (o app usa HS256 com `algorithms` fixo); a gravidade de contexto é
  análise, não exploração.
- **Negação de serviço:** o custo do scrypt sob muitas tentativas de login (citado na F-06) não foi medido.
- **Caminho `seguro`:** a exploração por `curl` do modo seguro não foi refeita para nenhuma das 7 falhas: a prova é a
  dos testes dos PRs #17, #19 e #20, contados pelo placar.
- **Limitador de login (PR #20):** é em memória, por processo; não medi o comportamento atrás de proxy nem com várias
  instâncias, nem o custo da poda com o mapa cheio (que falha fechado e pode bloquear todos por 15 min).
- **Hospedagem, TLS, `Strict-Transport-Security` e cookie `secure`:** só fazem sentido com HTTPS, que o app local
  não tem.

## 9. Propostas de ajuste fora da fronteira desta frente

- `docs/falhas/README.md` e `docs/falhas/F-07.md` citam `package.json:21` para o `jsonwebtoken` sem SHA. Com o
  script `auditoria` acrescentado por este PR, na `main` a linha passa a ser a 22. Proposta: citar pela chave
  `dependencies.jsonwebtoken` ou por permalink ao `129fb88`, como este relatório faz.
- Catalogar N-01 a N-04 em `docs/falhas/README.md` como "achados não plantados" (linhas `N-0N` com o controle), para
  o placar dar o controle quando os testes deles existirem.
