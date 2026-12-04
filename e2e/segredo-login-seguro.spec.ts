import { expect, test } from '@playwright/test';

// Modo `seguro` (o webServer do Playwright sobe com APP_MODO=seguro): F-03, F-06 e cabeçalhos (SEG-C-10).
const SENHA_DEMO = 'senha-demo-123';
const CHAVE_PUBLICA_E2E = 'demo_falso_pk_somente_e2e';
const CHAVE_SERVIDOR_E2E = 'demo_falso_pk_servidor_somente_e2e';

test('F-03: o checkout não entrega a chave ao navegador (HTML e JS) e o pedido fecha mesmo assim', async ({ page }) => {
  const respostas: string[] = [];
  page.on('response', async (resposta) => {
    const tipo = resposta.headers()['content-type'] ?? '';
    if (/javascript|html|json|x-component/.test(tipo)) {
      respostas.push(await resposta.text().catch(() => ''));
    }
  });

  await page.goto('/login');
  await page.getByLabel('E-mail').fill('admin@exemplo.test');
  await page.getByLabel('Senha').fill(SENHA_DEMO);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/login$/);

  await page.goto('/checkout');
  await page.getByLabel('Quantidade de Sopa de legumes').fill('1');
  await page.getByLabel('Endereço de entrega').fill('Rua Exemplo, 400 — Bairro Demo');
  const pedido = page.waitForRequest((req) => req.url().endsWith('/api/pedidos') && req.method() === 'POST');
  await page.getByRole('button', { name: 'Finalizar pedido' }).click();
  expect((await pedido).headers()['x-pagamentos-chave']).toBeUndefined();
  await expect(page).toHaveURL(/\/pedidos\/\d+$/);

  expect(respostas.length).toBeGreaterThan(0);
  for (const corpo of respostas) {
    expect(corpo).not.toContain(CHAVE_PUBLICA_E2E);
    expect(corpo).not.toContain(CHAVE_SERVIDOR_E2E);
  }
});

test('F-06: a 6ª senha errada seguida na mesma conta recebe 429 com Retry-After', async ({ request }) => {
  // Conta e IP próprios deste teste, para não travar as contas usadas nos outros e2e.
  const tentar = (senha: string) =>
    request.post('/api/login', {
      data: { email: 'conta-e2e-limite@exemplo.test', senha },
      headers: { 'x-forwarded-for': '198.51.100.250' },
    });
  for (let i = 0; i < 5; i += 1) {
    expect((await tentar(`errada-${i}`)).status()).toBe(401);
  }
  const bloqueada = await tentar('errada-5');
  expect(bloqueada.status()).toBe(429);
  expect(Number(bloqueada.headers()['retry-after'])).toBeGreaterThan(0);
});

test('SEG-C-10: as páginas saem com os cabeçalhos de segurança', async ({ request }) => {
  const resposta = await request.get('/login');
  const cabecalhos = resposta.headers();
  expect(cabecalhos['x-content-type-options']).toBe('nosniff');
  expect(cabecalhos['x-frame-options']).toBe('DENY');
  expect(cabecalhos['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(cabecalhos['permissions-policy']).toContain('camera=()');
  expect(cabecalhos['x-powered-by']).toBeUndefined();
});
