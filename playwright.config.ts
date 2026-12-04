import { defineConfig, devices } from '@playwright/test';

const PORTA = 3100;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORTA}`,
    trace: 'off',
  },
  projects: [
    {
      name: 'celular-360',
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 740 } },
    },
  ],
  webServer: {
    command: `npm run db:reset && npm run dev -- --port ${PORTA}`,
    url: `http://127.0.0.1:${PORTA}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      APP_MODO: 'seguro',
      DB_ARQUIVO: 'dados/e2e.db',
      SESSAO_SEGREDO: 'demo_falso_somente_e2e',
      NEXT_PUBLIC_PAGAMENTOS_CHAVE: 'demo_falso_pk_somente_e2e',
      PAGAMENTOS_CHAVE: 'demo_falso_pk_servidor_somente_e2e',
      WEBHOOK_SEGREDO: 'demo_falso_whsec_somente_e2e',
    },
  },
});
