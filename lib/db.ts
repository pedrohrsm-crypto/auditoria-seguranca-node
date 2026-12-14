import { existsSync } from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

/**
 * Driver: o módulo nativo `node:sqlite` (Node ≥ 22.13), sem compilação na instalação (D-04, #24). Substitui o
 * `better-sqlite3`, que no Windows sem compilador C++ fazia o `npm ci` falhar no `node-gyp`.
 */
export type Banco = DatabaseSync;

/**
 * Carrega o `node:sqlite` em tempo de execução, descartando só o `ExperimentalWarning` do próprio SQLite, que o
 * Node 22 emite no primeiro carregamento e sujaria a saída dos portões, dos testes e do placar. Qualquer outro
 * aviso segue normal. Carregar por `process.getBuiltinModule` (e não por `import`) deixa o empacotador do Next fora
 * do caminho: o módulo é do próprio Node.
 */
function carregarSqlite(): typeof import('node:sqlite') {
  const emitirOriginal = process.emitWarning;
  process.emitWarning = function (this: NodeJS.Process, aviso: string | Error, ...resto: unknown[]) {
    const texto = typeof aviso === 'string' ? aviso : aviso.message;
    const tipo = typeof resto[0] === 'string' ? resto[0] : (resto[0] as { type?: string } | undefined)?.type;
    const nome = typeof aviso === 'string' ? tipo : aviso.name;
    if (nome === 'ExperimentalWarning' && /SQLite/.test(texto)) return;
    return (emitirOriginal as (...args: unknown[]) => void).call(this, aviso, ...resto);
  } as typeof process.emitWarning;
  try {
    return process.getBuiltinModule('node:sqlite');
  } finally {
    process.emitWarning = emitirOriginal;
  }
}

const sqlite = carregarSqlite();

/** Abre (ou cria) o banco SQLite no arquivo dado, sem configurar. */
export function abrirBanco(arquivo: string): Banco {
  return new sqlite.DatabaseSync(arquivo);
}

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
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  return db;
}

/**
 * Roda `fn` numa transação (`BEGIN`/`COMMIT`). Se `fn` ou o `COMMIT` lançar, faz `ROLLBACK` e relança o erro
 * original; se o próprio `ROLLBACK` lançar, sobe um `AggregateError` com os dois (nada é engolido). Único lugar das
 * transações do app: o `node:sqlite` não tem `db.transaction()`. `fn` é síncrona, como todo acesso ao banco.
 */
export function emTransacao<T>(db: Banco, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const resultado = fn();
    db.exec('COMMIT');
    return resultado;
  } catch (erro) {
    desfazer(db, erro);
  }
}

/**
 * `ROLLBACK` depois de um erro, e relança. `isTransaction` só existe a partir do Node 22.16: no 22.13–22.15 vem
 * `undefined` e o `ROLLBACK` roda sempre; só é pulado quando o SQLite afirma (`false`) que já não há transação.
 */
function desfazer(db: Banco, erro: unknown): never {
  if (db.isTransaction !== false) {
    try {
      db.exec('ROLLBACK');
    } catch (erroRollback) {
      throw new AggregateError([erro, erroRollback], 'A transação falhou e o ROLLBACK também falhou.', {
        cause: erro,
      });
    }
  }
  throw erro;
}

/**
 * Conexão do app. Exige o arquivo já criado por `npm run db:reset`; reabre se `DB_ARQUIVO` mudar
 * (os testes trocam de banco temporário).
 */
export function obterDb(): Banco {
  const arquivo = caminhoBanco();
  if (aberto && aberto.arquivo === arquivo) return aberto.db;
  if (aberto) fecharDb();
  if (!existsSync(arquivo)) {
    throw new Error(`Banco não encontrado em ${arquivo}. Rode \`npm run db:reset\`.`);
  }
  const db = abrirBanco(arquivo);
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
