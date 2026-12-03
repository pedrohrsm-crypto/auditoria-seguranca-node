import { expect, test, type Page } from '@playwright/test';

const SENHA_DEMO = 'senha-demo-123';

async function entrar(page: Page, email: string, senha = SENHA_DEMO) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function semRolagemHorizontal(page: Page) {
  const largura = await page.evaluate(() => ({
    conteudo: document.documentElement.scrollWidth,
    janela: window.innerWidth,
  }));
  expect(largura.conteudo).toBeLessThanOrEqual(largura.janela);
}

test('a faixa de app de estudo mostra o modo atual', async ({ page }) => {
  await page.goto('/cardapio');
  await expect(page.getByTestId('faixa-estudo')).toHaveText('App de estudo — falhas intencionais · modo: seguro');
  await expect(page.getByRole('heading', { name: 'Cardápio' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(3);
  await semRolagemHorizontal(page);
});

test('login da Ana leva a Meus pedidos e mostra só os 2 pedidos dela', async ({ page }) => {
  await entrar(page, 'ana@exemplo.test');
  await expect(page).toHaveURL(/\/pedidos$/);
  await expect(page.getByRole('heading', { name: 'Meus pedidos' })).toBeVisible();
  const pedidos = page.getByTestId('pedido');
  await expect(pedidos).toHaveCount(2);
  await expect(pedidos.getByRole('heading')).toHaveText(['Pedido nº 2', 'Pedido nº 1']);
  await expect(page.getByText('Avenida Fictícia')).toHaveCount(0);
  await semRolagemHorizontal(page);
});

test('logout encerra a sessão e Meus pedidos volta a exigir login', async ({ page }) => {
  await entrar(page, 'bruno@exemplo.test');
  await expect(page).toHaveURL(/\/pedidos$/);
  await expect(page.getByTestId('pedido')).toHaveCount(2);

  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible();

  await page.goto('/pedidos');
  await expect(page).toHaveURL(/\/login$/);
  const cookies = await page.context().cookies();
  expect(cookies.find((c) => c.name === 'sessao')).toBeUndefined();
});

test('senha errada mostra erro e não entra', async ({ page }) => {
  await entrar(page, 'ana@exemplo.test', 'senha-errada-999');
  await expect(page.getByRole('alert').filter({ hasText: 'inválidos' })).toHaveText('E-mail ou senha inválidos.');
  await expect(page).toHaveURL(/\/login$/);
});
