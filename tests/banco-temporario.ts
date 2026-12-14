import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fecharDb } from '../lib/db';
import { recriarBanco } from '../db/recriar';

/** Cria um banco SQLite próprio do arquivo de teste (schema + seed) e aponta `DB_ARQUIVO` para ele. */
export async function prepararBancoTemporario(): Promise<() => void> {
  const pasta = mkdtempSync(path.join(tmpdir(), 'entrega-demo-'));
  const arquivo = path.join(pasta, 'teste.db');
  process.env.DB_ARQUIVO = arquivo;
  await recriarBanco(arquivo);
  return () => {
    fecharDb();
    // `maxRetries`: no Windows o SQLite pode demorar a soltar o arquivo depois do `close` (EBUSY).
    rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
}
