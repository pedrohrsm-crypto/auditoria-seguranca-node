// Prova da F-03 ("chave" de pagamento no bundle do navegador) — ver docs/falhas/F-03.md
//
// Onde o teste procura: no BUNDLE de `.next/static`, gerado por um `next build` feito aqui mesmo. Tudo o que
// está em `.next/static` é servido em `/_next/static/...` a qualquer visitante, sem login. O valor usado é uma
// marca aleatória `demo_falso_pk_teste_<hex>` passada só por variável de ambiente ao build: se ela aparece
// no JS público, foi o build que a copiou do ambiente para o navegador.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

const MARCA = `demo_falso_pk_teste_${randomBytes(8).toString('hex')}`;
const RAIZ = process.cwd();
const PASTA_PUBLICA = path.join(RAIZ, '.next', 'static');

function arquivosDe(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => {
    const caminho = path.join(pasta, entrada.name);
    return entrada.isDirectory() ? arquivosDe(caminho) : [caminho];
  });
}

beforeAll(() => {
  // O Vitest define NODE_ENV=test; o build de produção precisa de NODE_ENV=production.
  const ambiente: NodeJS.ProcessEnv = {
    ...process.env,
    NODE_ENV: 'production',
    APP_MODO: 'vulneravel',
    NEXT_PUBLIC_PAGAMENTOS_CHAVE: MARCA,
    NEXT_TELEMETRY_DISABLED: '1',
  };
  execFileSync(process.execPath, [path.join(RAIZ, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build'], {
    cwd: RAIZ,
    env: ambiente,
    stdio: 'pipe',
  });
}, 300_000);

describe('F-03 — modo vulneravel: a falha existe', () => {
  it('a chave de pagamentos lida de NEXT_PUBLIC_PAGAMENTOS_CHAVE aparece no JS público de .next/static', () => {
    const comMarca = arquivosDe(PASTA_PUBLICA)
      .filter((arquivo) => arquivo.endsWith('.js'))
      .filter((arquivo) => readFileSync(arquivo, 'utf8').includes(MARCA))
      .map((arquivo) => path.relative(RAIZ, arquivo));
    expect(comMarca.length).toBeGreaterThan(0);
  });
});
