import { expect, test, type Page } from '@playwright/test';

const SENHA_DEMO = 'senha-demo-123';

async function entrar(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(SENHA_DEMO);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/pedidos$/);
}

async function semRolagemHorizontal(page: Page) {
  const largura = await page.evaluate(() => ({
    conteudo: document.documentElement.scrollWidth,
    janela: window.innerWidth,
  }));
  expect(largura.conteudo).toBeLessThanOrEqual(largura.janela);
}

test('cardápio com busca: "sopa" acha só a Sopa de legumes', async ({ page }) => {
  await page.goto('/cardapio');
  await page.getByLabel('Buscar prato').fill('sopa');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page).toHaveURL(/\/cardapio\?busca=sopa$/);
  const resultado = page.getByTestId('resultado-busca').getByRole('listitem');
  await expect(resultado).toHaveCount(1);
  await expect(resultado).toContainText('Sopa de legumes');
  await expect(page.getByTestId('faixa-estudo')).toBeVisible();
  await semRolagemHorizontal(page);
});

test('finalizar pedido simulado leva ao detalhe do pedido novo, aguardando pagamento', async ({ page }) => {
  // Conta admin: os testes de login-pedidos contam os pedidos da Ana e do Bruno.
  await entrar(page, 'admin@exemplo.test');
  await page.getByRole('link', { name: 'Fazer pedido' }).click();
  await expect(page.getByRole('heading', { name: 'Fazer pedido' })).toBeVisible();
  await page.getByLabel('Quantidade de Talharim ao sugo').fill('2');
  await page.getByLabel('Quantidade de Sopa de legumes').fill('1');
  await expect(page.getByTestId('total-checkout')).toHaveText(/R\$\s*85,70/);
  await page.getByLabel('Endereço de entrega').fill('Rua Exemplo, 200 — Bairro Demo');
  await semRolagemHorizontal(page);
  await page.getByRole('button', { name: 'Finalizar pedido' }).click();

  await expect(page).toHaveURL(/\/pedidos\/\d+$/);
  const id = page.url().split('/').pop();
  await expect(page.getByRole('heading', { name: `Pedido nº ${id}` })).toBeVisible();
  const detalhe = page.getByTestId('detalhe-pedido');
  await expect(detalhe).toContainText('Aguardando pagamento');
  await expect(detalhe).toContainText('2× Talharim ao sugo');
  await expect(detalhe).toContainText(/R\$\s*85,70/);
  await expect(page.getByTestId('pagamentos')).toHaveText('0');
});

test('detalhe do pedido abre a partir de Meus pedidos', async ({ page }) => {
  await entrar(page, 'ana@exemplo.test');
  await page.getByRole('link', { name: 'Ver detalhes do pedido nº 1' }).click();
  await expect(page).toHaveURL(/\/pedidos\/1$/);
  await expect(page.getByRole('heading', { name: 'Pedido nº 1' })).toBeVisible();
  const detalhe = page.getByTestId('detalhe-pedido');
  await expect(detalhe).toContainText('Ana Exemplo');
  await expect(detalhe).toContainText('Pago');
  await expect(page.getByTestId('pagamentos')).toHaveText('1');
  await semRolagemHorizontal(page);
});

test('/admin abre para o admin, lista pedidos de todos e cancela um', async ({ page }) => {
  await entrar(page, 'admin@exemplo.test');
  await page.getByRole('link', { name: 'Administração' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { name: 'Administração: todos os pedidos' })).toBeVisible();
  const pedidos = page.getByTestId('pedido-admin');
  await expect(pedidos.filter({ hasText: 'ana@exemplo.test' }).first()).toBeVisible();
  await expect(pedidos.filter({ hasText: 'bruno@exemplo.test' }).first()).toBeVisible();
  await semRolagemHorizontal(page);

  const alvo = pedidos.filter({ has: page.getByRole('button', { name: /^Cancelar pedido nº/ }) }).first();
  const titulo = await alvo.getByRole('heading').textContent();
  await alvo.getByRole('button', { name: /^Cancelar pedido nº/ }).click();
  const cancelado = pedidos.filter({ has: page.getByRole('heading', { name: titulo ?? '' }) });
  await expect(cancelado).toContainText('Cancelado');
  await expect(cancelado.getByRole('button')).toHaveCount(0);
});
