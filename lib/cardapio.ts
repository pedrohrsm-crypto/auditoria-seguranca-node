import { obterDb } from './db';
import { modoSeguro } from './modo';

export type Prato = { id: number; nome: string; descricao: string; preco_centavos: number };
export type Restaurante = { id: number; nome: string; descricao: string; pratos: Prato[] };

/** Cardápio completo: restaurantes com seus pratos, em ordem de id. */
export function listarCardapio(): Restaurante[] {
  const db = obterDb();
  const restaurantes = db
    .prepare('SELECT id, nome, descricao FROM restaurantes ORDER BY id')
    .all() as Omit<Restaurante, 'pratos'>[];
  const pratos = db
    .prepare('SELECT id, restaurante_id, nome, descricao, preco_centavos FROM pratos ORDER BY id')
    .all() as (Prato & { restaurante_id: number })[];
  return restaurantes.map((r) => ({
    ...r,
    pratos: pratos
      .filter((p) => p.restaurante_id === r.id)
      .map(({ id, nome, descricao, preco_centavos }) => ({ id, nome, descricao, preco_centavos })),
  }));
}

/** Prato achado pela busca, com o restaurante a que pertence. */
export type PratoBuscado = Prato & { restaurante_id: number };

/**
 * Busca de pratos pelo nome ou pela descrição (`GET /api/pratos?busca=` e o campo de busca de `/cardapio`).
 * Busca vazia devolve todos os pratos. No modo `seguro`, o texto vai como parâmetro (SEG-C-04): nunca vira SQL.
 */
export function buscarPratos(busca: string): PratoBuscado[] {
  if (modoSeguro()) {
    return obterDb()
      .prepare(
        'SELECT id, restaurante_id, nome, descricao, preco_centavos FROM pratos ' +
          'WHERE nome LIKE @termo OR descricao LIKE @termo ORDER BY id',
      )
      .all({ termo: `%${busca}%` }) as PratoBuscado[];
  }
  const sql =
    `SELECT id, restaurante_id, nome, descricao, preco_centavos FROM pratos ` +
    `WHERE nome LIKE '%${busca}%' OR descricao LIKE '%${busca}%' ORDER BY id`; // FALHA PLANTADA F-05 — ver docs/falhas/F-05.md
  return obterDb().prepare(sql).all() as PratoBuscado[];
}
