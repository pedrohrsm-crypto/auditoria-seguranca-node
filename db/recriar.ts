import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { abrirBanco, configurar, fecharDb } from '../lib/db.ts';
import { semear } from './seed.ts';

/** Apaga e recria todas as tabelas no arquivo dado (`db/schema.sql`) e aplica o seed. Idempotente. */
export async function recriarBanco(arquivo: string): Promise<void> {
  fecharDb();
  mkdirSync(path.dirname(arquivo), { recursive: true });
  const db = configurar(abrirBanco(arquivo));
  try {
    db.exec(readFileSync(path.join(process.cwd(), 'db', 'schema.sql'), 'utf8'));
    await semear(db);
  } finally {
    db.close();
  }
}
