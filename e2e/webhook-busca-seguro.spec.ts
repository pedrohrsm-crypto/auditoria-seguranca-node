import { expect, test } from '@playwright/test';

// O webServer do Playwright sobe o app em APP_MODO=seguro (playwright.config.ts): F-04 e F-05 bloqueadas.
const INJECAO = "' UNION SELECT id, 0, email, senha_hash, 1 FROM usuarios --";

test('F-05 (modo seguro): a busca com UNION SELECT mostra "Nenhum prato encontrado", sem e-mails nem hashes', async ({
  page,
}) => {
  await page.goto('/cardapio');
  await page.getByLabel('Buscar prato').fill(INJECAO);
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByText('Nenhum prato encontrado.')).toBeVisible();
  await expect(page.getByTestId('resultado-busca').getByRole('listitem')).toHaveCount(0);
  await expect(page.getByText('@exemplo.test')).toHaveCount(0);
  await expect(page.getByText('scrypt$')).toHaveCount(0);
});

test('F-04 (modo seguro): POST no webhook sem assinatura devolve 401', async ({ request }) => {
  const resposta = await request.post('/api/webhooks/pagamento', {
    data: { evento_id: 'evt_e2e_forjado', pedido_id: 2, status: 'pago' },
  });
  expect(resposta.status()).toBe(401);
});
