import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Cada arquivo de teste usa o próprio banco temporário (ver tests/banco-temporario.ts).
    pool: 'forks',
  },
});
