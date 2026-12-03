import { obterDb } from './db';

export type StatusPedido = 'aguardando_pagamento' | 'pago' | 'cancelado';

export type ItemPedido = { prato: string; quantidade: number; preco_unitario_centavos: number };

export type Pedido = {
  id: number;
  status: StatusPedido;
  total_centavos: number;
  endereco: string;
  criado_em: string;
  itens: ItemPedido[];
};

type LinhaItem = ItemPedido & { pedido_id: number };

/** Pedidos de UM usuário, filtrados pelo dono no servidor (SEG-C-01). Mais recentes primeiro. */
export function listarPedidosDoUsuario(usuarioId: number): Pedido[] {
  const db = obterDb();
  const pedidos = db
    .prepare(
      `SELECT id, status, total_centavos, endereco, criado_em
         FROM pedidos
        WHERE usuario_id = ?
        ORDER BY criado_em DESC, id DESC`,
    )
    .all(usuarioId) as Omit<Pedido, 'itens'>[];
  if (pedidos.length === 0) return [];

  const itens = db
    .prepare(
      `SELECT i.pedido_id, p.nome AS prato, i.quantidade, i.preco_unitario_centavos
         FROM itens_pedido i
         JOIN pratos p ON p.id = i.prato_id
         JOIN pedidos pe ON pe.id = i.pedido_id
        WHERE pe.usuario_id = ?
        ORDER BY i.id`,
    )
    .all(usuarioId) as LinhaItem[];

  return pedidos.map((pedido) => ({
    ...pedido,
    itens: itens
      .filter((it) => it.pedido_id === pedido.id)
      .map(({ prato, quantidade, preco_unitario_centavos }) => ({ prato, quantidade, preco_unitario_centavos })),
  }));
}
