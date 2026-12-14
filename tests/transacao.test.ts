import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { abrirBanco, configurar, emTransacao, type Banco } from '../lib/db';

/**
 * `emTransacao` (lib/db.ts). Banco em memória, uma tabela com chave estrangeira. O caso "sem `isTransaction`"
 * imita o Node 22.13–22.15 (a propriedade só existe a partir do 22.16), piso prometido no `engines`.
 */
let real: Banco;

beforeEach(() => {
  real = configurar(abrirBanco(':memory:'));
  real.exec('CREATE TABLE pai (id INTEGER PRIMARY KEY)');
  real.exec('CREATE TABLE filho (id INTEGER PRIMARY KEY, pai_id INTEGER NOT NULL REFERENCES pai(id))');
});

afterEach(() => real.close());

/** O mesmo banco, mas sem `isTransaction` (`undefined`), como no Node 22.13–22.15. */
function semIsTransaction(db: Banco): Banco {
  return new Proxy(db, {
    get(alvo, prop) {
      if (prop === 'isTransaction') return undefined;
      const valor: unknown = Reflect.get(alvo, prop, alvo);
      return typeof valor === 'function' ? valor.bind(alvo) : valor;
    },
  });
}

const contarPais = (db: Banco) => (db.prepare('SELECT COUNT(*) AS c FROM pai').get() as { c: number }).c;

describe.each([
  ['Node ≥ 22.16 (com isTransaction)', (db: Banco) => db],
  ['Node 22.13–22.15 (sem isTransaction)', semIsTransaction],
])('emTransacao — %s', (_nome, embrulhar) => {
  it('confirma o que fn grava e devolve o resultado', () => {
    const db = embrulhar(real);
    const r = emTransacao(db, () => db.prepare('INSERT INTO pai (id) VALUES (1)').run().changes);
    expect(r).toBe(1);
    expect(contarPais(db)).toBe(1);
  });

  it('fn grava e lança: o erro original sobe, nada persiste e a transação seguinte funciona', () => {
    const db = embrulhar(real);
    const erro = new Error('falha de propósito');
    expect(() =>
      emTransacao(db, () => {
        db.prepare('INSERT INTO pai (id) VALUES (1)').run();
        throw erro;
      }),
    ).toThrow(erro);
    expect(contarPais(db)).toBe(0);
    emTransacao(db, () => db.prepare('INSERT INTO pai (id) VALUES (2)').run());
    expect(contarPais(db)).toBe(1);
  });

  it('COMMIT lança (chave estrangeira adiada): o erro sobe, nada persiste e a transação seguinte funciona', () => {
    const db = embrulhar(real);
    expect(() =>
      emTransacao(db, () => {
        db.exec('PRAGMA defer_foreign_keys = ON');
        db.prepare('INSERT INTO pai (id) VALUES (1)').run();
        db.prepare('INSERT INTO filho (id, pai_id) VALUES (1, 99)').run();
      }),
    ).toThrow(/FOREIGN KEY/);
    expect(contarPais(db)).toBe(0);
    emTransacao(db, () => db.prepare('INSERT INTO pai (id) VALUES (2)').run());
    expect(contarPais(db)).toBe(1);
  });
});
