# Checklist de segurança (derivada da matriz SEG do Framework Aprendido)

> A matriz SEG do framework (analista de Segurança, capítulo 13) foi resumida aqui como lista de verificação
> genérica para um app Node/Next com SQLite. Os casos reais da matriz ficam no framework (privado); aqui só as regras.
> Postura do analista: medido, não suposto; todo achado com `arquivo:linha` e a prova; o que não foi medido é `[não conferido]`.

| ID | Controle | Regra | Origem na matriz |
|---|---|---|---|
| SEG-C-01 | Autorização perto do dado | Toda leitura/escrita de recurso confere o dono no servidor (não só a tela ou o layout) | SEG-E-01, SEG-E-04 (classe: acesso sem checar o dono) |
| SEG-C-02 | Papel nas rotas privilegiadas | Rota de admin confere o papel no servidor, em módulo único de acesso | SEG-E-13 |
| SEG-C-03 | CSRF em POST com cookie | POST autenticado por cookie confere `Origin`/`Sec-Fetch-Site`, ou usa Server Action | SEG-E-11 |
| SEG-C-04 | Injeção | SQL só com parâmetros; nada de concatenar entrada do usuário | (OWASP A03; sem entrada na matriz → "Para a matriz") |
| SEG-C-05 | Segredo fora do cliente | Nenhum segredo em variável `NEXT_PUBLIC_*` nem no bundle; segredo isolado num módulo de servidor | SEG-P-07 |
| SEG-C-06 | Webhook assinado e idempotente | HMAC conferido com `timingSafeEqual`; `event.id` reservado antes de mudar estado | SEG-E-10, SEG-E-08 |
| SEG-C-07 | Limite de tentativas | Login e rotas anônimas que escrevem têm limite por IP/conta | SEG-E-05 |
| SEG-C-08 | Comparação e geração de segredo | Tokens por `randomBytes`; comparação em tempo constante | SEG-E-08 |
| SEG-C-09 | Dependências | `npm audit --omit=dev` sem crítica/alta de produção; portão no CI | SEG-E-07 |
| SEG-C-10 | Cabeçalhos de segurança | `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP (Report-Only primeiro) | SEG-E-06 |
| SEG-C-11 | Dado pessoal em log | Nenhum e-mail/senha/token em `console.*` nem em erro devolvido ao cliente | SEG-E-09 |
| SEG-C-12 | Senha | Hash com sal (scrypt/bcrypt), mínimo de tamanho | SEG-E-14 |
| SEG-C-13 | Rotas de teste | Endpoint de depuração responde 404 fora de dev | SEG-P-01 |
| SEG-C-14 | Verificação reexecutável | Placar `PASS`/`FALHA` por controle, reexecutável (`npm run auditoria`) | SEG-P-02 |
