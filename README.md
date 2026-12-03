# auditoria-seguranca-node

> **Projeto de estudo.** Um app de delivery genérico com **falhas de segurança plantadas de propósito**, o
> relatório de auditoria e as correções com testes que provam cada falha antes e depois.
> Roda só local, com dados fictícios. **Não use este código em produção.**

## Como rodar (só local)

Requer Node 22 (`.nvmrc`).

```bash
npm ci
cp .env.example .env.local   # opcional: sem ele, o dev usa valores de demonstração
npm run db:reset             # recria dados/app.db com o seed fictício (pode repetir)
npm run dev                  # http://127.0.0.1:3000
```

Contas de demonstração (dados fictícios): `ana@exemplo.test` e `bruno@exemplo.test` (clientes) e
`admin@exemplo.test` (admin), todas com a senha **`senha-demo-123`**.

O modo do app vem de `APP_MODO` (`seguro`, o padrão, ou `vulneravel`) e aparece na faixa do topo.

Em construção. Acompanhe o andamento em [`docs/BOARD.md`](docs/BOARD.md) e o catálogo de falhas em
[`docs/falhas/README.md`](docs/falhas/README.md).
