import Database from 'better-sqlite3';
import path from 'node:path';

export type Banco = Database.Database;

const ARQUIVO_PADRAO = 'dados/app.db';

/**
 * Caminho absoluto do banco, lido de `DB_ARQUIVO` (padrão `dados/app.db`). O arquivo é dado de
 * execução, não código: fica fora do rastreio de arquivos do build.
 */
export function caminhoBanco(): string {
  return path.resolve(/* turbopackIgnore: true */ process.env.DB_ARQUIVO || ARQUIVO_PADRAO);
}

let aberto: { arquivo: string; db: Banco } | null = null;

/** PRAGMAs de toda conexão: WAL e chaves estrangeiras ligadas. */
export function configurar(db: Banco): Banco {
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

/**
 * Conexão do app. Exige o arquivo já criado por `npm run db:reset`; reabre se `DB_ARQUIVO` mudar
 * (os testes trocam de banco temporário).
 */
export function obterDb(): Banco {
  const arquivo = caminhoBanco();
  if (aberto && aberto.arquivo === arquivo) return aberto.db;
  if (aberto) fecharDb();
  let db: Banco;
  try {
    db = new Database(arquivo, { fileMustExist: true });
  } catch (erro) {
    throw new Error(`Banco não encontrado em ${arquivo}. Rode \`npm run db:reset\`.`, { cause: erro });
  }
  aberto = { arquivo, db: configurar(db) };
  return db;
}

/** Fecha a conexão do app, se houver (usado pelos testes e pelo reset). */
export function fecharDb(): void {
  if (aberto) {
    aberto.db.close();
    aberto = null;
  }
}
