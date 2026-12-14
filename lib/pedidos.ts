import { emTransacao, obterDb } from './db';
import { exigirUmaLinha } from './linhas';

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

/** Pedido com o dono e os pagamentos registrados: o que o detalhe e a administração mostram. */
export type PedidoDetalhado = Pedido & {
  usuario_id: number;
  cliente_nome: string;
  cliente_email: string;
  pagamentos: number;
};

type LinhaItem = ItemPedido & { pedido_id: number };

const COLUNAS_DETALHE = `pe.id, pe.status, pe.total_centavos, pe.endereco, pe.criado_em,
       pe.usuario_id, u.nome AS cliente_nome, u.email AS cliente_email,
       (SELECT COUNT(*) FROM pagamentos pg WHERE pg.pedido_id = pe.id) AS pagamentos`;

function juntarItens<P extends { id: number }>(pedidos: P[], itens: LinhaItem[]): (P & { itens: ItemPedido[] })[] {
  return pedidos.map((pedido) => ({
    ...pedido,
    itens: itens
      .filter((it) => it.pedido_id === pedido.id)
      .map(({ prato, quantidade, preco_unitario_centavos }) => ({ prato, quantidade, preco_unitario_centavos })),
  }));
}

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

  return juntarItens(pedidos, itens);
}

/**
 * Um pedido pelo id, com dono e itens, ou `null` se não existe. NÃO confere quem pede: quem chama decide
 * com `podeVerPedido` (`lib/acesso.ts`).
 */
export function obterPedido(id: number): PedidoDetalhado | null {
  const db = obterDb();
  const pedido = db
    .prepare(
      `SELECT ${COLUNAS_DETALHE}
         FROM pedidos pe
         JOIN usuarios u ON u.id = pe.usuario_id
        WHERE pe.id = ?`,
    )
    .get(id) as Omit<PedidoDetalhado, 'itens'> | undefined;
  if (!pedido) return null;
  const itens = db
    .prepare(
      `SELECT i.pedido_id, p.nome AS prato, i.quantidade, i.preco_unitario_centavos
         FROM itens_pedido i
         JOIN pratos p ON p.id = i.prato_id
        WHERE i.pedido_id = ?
        ORDER BY i.id`,
    )
    .all(id) as LinhaItem[];
  return juntarItens([pedido], itens)[0] ?? null;
}

/** Todos os pedidos, de todos os clientes (área de administração). Mais recentes primeiro. */
export function listarTodosPedidos(): PedidoDetalhado[] {
  const db = obterDb();
  const pedidos = db
    .prepare(
      `SELECT ${COLUNAS_DETALHE}
         FROM pedidos pe
         JOIN usuarios u ON u.id = pe.usuario_id
        ORDER BY pe.criado_em DESC, pe.id DESC`,
    )
    .all() as Omit<PedidoDetalhado, 'itens'>[];
  if (pedidos.length === 0) return [];
  const itens = db
    .prepare(
      `SELECT i.pedido_id, p.nome AS prato, i.quantidade, i.preco_unitario_centavos
         FROM itens_pedido i
         JOIN pratos p ON p.id = i.prato_id
        ORDER BY i.id`,
    )
    .all() as LinhaItem[];
  return juntarItens(pedidos, itens);
}

export type ResultadoCancelar = 'cancelado' | 'inexistente' | 'ja_cancelado';

/** Cancela um pedido que ainda não foi cancelado. Confere a linha afetada. */
export function cancelarPedido(id: number): ResultadoCancelar {
  const db = obterDb();
  const info = db.prepare(`UPDATE pedidos SET status = 'cancelado' WHERE id = ? AND status <> 'cancelado'`).run(id);
  if (info.changes === 1) return 'cancelado';
  if (info.changes > 1) throw new Error(`Cancelar pedido ${id}: ${info.changes} linhas afetadas, esperava 1.`);
  const existe = db.prepare('SELECT 1 FROM pedidos WHERE id = ?').get(id);
  return existe ? 'ja_cancelado' : 'inexistente';
}

/** Item pedido pelo cliente: só o prato e a quantidade. O preço vem sempre do banco. */
export type ItemNovo = { prato_id: number; quantidade: number };

export class ErroPedido extends Error {}

/**
 * Cria um pedido `aguardando_pagamento` do usuário, com preços lidos do banco (nunca do cliente).
 * Lança `ErroPedido` se algum prato não existe. Tudo numa transação.
 */
export function criarPedido(usuarioId: number, itens: ItemNovo[], endereco: string, agora = new Date()): Pedido {
  const db = obterDb();
  const precoDe = db.prepare('SELECT preco_centavos FROM pratos WHERE id = ?');
  const inserirPedido = db.prepare(
    `INSERT INTO pedidos (usuario_id, status, total_centavos, endereco, criado_em)
     VALUES (?, 'aguardando_pagamento', ?, ?, ?)`,
  );
  const inserirItem = db.prepare(
    'INSERT INTO itens_pedido (pedido_id, prato_id, quantidade, preco_unitario_centavos) VALUES (?, ?, ?, ?)',
  );

  const id = emTransacao(db, () => {
    const precos = itens.map((it) => {
      const linha = precoDe.get(it.prato_id) as { preco_centavos: number } | undefined;
      if (!linha) throw new ErroPedido(`Prato ${it.prato_id} não existe.`);
      return linha.preco_centavos;
    });
    const total = itens.reduce((soma, it, i) => soma + it.quantidade * (precos[i] ?? 0), 0);
    const info = inserirPedido.run(usuarioId, total, endereco, agora.toISOString());
    exigirUmaLinha(info.changes, 'Criar pedido');
    const pedidoId = Number(info.lastInsertRowid);
    itens.forEach((it, i) => {
      const preco = precos[i];
      if (preco === undefined) throw new Error(`Criar item do pedido: preço do prato ${it.prato_id} ausente.`);
      exigirUmaLinha(inserirItem.run(pedidoId, it.prato_id, it.quantidade, preco).changes, 'Criar item do pedido');
    });
    return pedidoId;
  });

  const criado = obterPedido(id);
  if (!criado) throw new Error(`Pedido ${id} criado mas não encontrado.`);
  const { status, total_centavos, criado_em, itens: itensCriados } = criado;
  return { id, status, total_centavos, endereco: criado.endereco, criado_em, itens: itensCriados };
}

/** Converte o segmento `[id]` da URL num id de pedido válido, ou `null`. */
export function lerIdPedido(texto: string): number | null {
  if (!/^[1-9]\d{0,9}$/.test(texto)) return null;
  const id = Number(texto);
  return Number.isSafeInteger(id) ? id : null;
}
