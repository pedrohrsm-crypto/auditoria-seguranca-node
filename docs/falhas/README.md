# Catálogo das falhas plantadas

> **As falhas abaixo são intencionais.** Este app existe só para estudo e roda só local, com dados fictícios.
> Não use este código em produção. Cada falha só existe no modo `APP_MODO=vulneravel`.

| ID | Falha | Classe (OWASP Top 10 2021) | Item da checklist SEG | Onde (preenchido pela frente) | Correção (PR) |
|---|---|---|---|---|---|
| F-01 | Cliente lê o pedido de outro cliente trocando o id na URL (IDOR) | A01 Quebra de controle de acesso | SEG-C-01 | | |
| F-02 | Rota de administração sem verificação de papel | A01 Quebra de controle de acesso | SEG-C-02 | | |
| F-03 | "Chave" de pagamento exposta no bundle do navegador (`NEXT_PUBLIC_`) — valor **falso** | A02 Falhas criptográficas / exposição de segredo | SEG-C-05 | | |
| F-04 | Webhook de pagamento aceita evento sem assinatura (e sem idempotência) | A08 Falhas de integridade | SEG-C-06 | | |
| F-05 | Injeção de SQL na busca do cardápio | A03 Injeção | SEG-C-04 | | |
| F-06 | Login sem limite de tentativas (força bruta) | A07 Falhas de identificação e autenticação | SEG-C-07 | | |
| F-07 | Dependência com vulnerabilidade conhecida (`jsonwebtoken@8.5.1`) | A06 Componentes vulneráveis | SEG-C-09 | `package.json:21`, `lib/sessao.ts:1` — [F-07.md](F-07.md) | |

Cada falha tem (ou terá) um arquivo `F-0N.md` com: o que é, onde está (`arquivo:linha`), como explorar
localmente, impacto, como o teste prova a falha no modo `vulneravel` e o bloqueio no modo `seguro`.
