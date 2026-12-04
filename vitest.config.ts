import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // `server-only` é tratado pelo próprio Next no build; fora dele (Vitest), aponta para o módulo vazio que o Next traz.
    alias: { 'server-only': path.resolve('node_modules/next/dist/compiled/server-only/empty.js') },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Cada arquivo de teste usa o próprio banco temporário (ver tests/banco-temporario.ts).
    pool: 'forks',
  },
});
