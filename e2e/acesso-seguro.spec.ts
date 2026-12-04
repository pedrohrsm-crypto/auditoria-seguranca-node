import { expect, test, type Page } from '@playwright/test';

// O webServer do Playwright sobe o app em APP_MODO=seguro (playwright.config.ts): F-01 e F-02 bloqueadas.
const SENHA_DEMO = 'senha-demo-123';

async function entrar(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(SENHA_DEMO);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/pedidos$/);
}

test('F-01 (modo seguro): Ana abre o pedido do Bruno e vê "Pedido não encontrado"', async ({ page }) => {
  await entrar(page, 'ana@exemplo.test');
  await page.goto('/pedidos/3');
  await expect(page.getByRole('heading', { name: 'Pedido não encontrado' })).toBeVisible();
  await expect(page.getByTestId('detalhe-pedido')).toHaveCount(0);
  await expect(page.getByText('Bruno Exemplo')).toHaveCount(0);
  await expect(page.getByText('Avenida Fictícia')).toHaveCount(0);
});

test('F-01 (modo seguro): Ana continua vendo o próprio pedido', async ({ page }) => {
  await entrar(page, 'ana@exemplo.test');
  await page.goto('/pedidos/1');
  await expect(page.getByRole('heading', { name: 'Pedido nº 1' })).toBeVisible();
  await expect(page.getByTestId('detalhe-pedido')).toBeVisible();
});

test('F-02 (modo seguro): cliente que abre /admin volta para Meus pedidos', async ({ page }) => {
  await entrar(page, 'ana@exemplo.test');
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/pedidos$/);
  await expect(page.getByRole('heading', { name: 'Meus pedidos' })).toBeVisible();
  await expect(page.getByTestId('pedido-admin')).toHaveCount(0);
});

test('F-02 (modo seguro): o admin abre /admin e vê todos os pedidos', async ({ page }) => {
  await entrar(page, 'admin@exemplo.test');
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Administração: todos os pedidos' })).toBeVisible();
  await expect(page.getByTestId('pedido-admin')).toHaveCount(4);
});
