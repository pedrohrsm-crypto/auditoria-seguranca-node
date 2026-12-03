import { obterDb } from './db';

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
