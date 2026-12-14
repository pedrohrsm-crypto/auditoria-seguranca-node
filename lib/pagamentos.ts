import { emTransacao, obterDb } from './db';
import { modoSeguro } from './modo';

/**
 * Adaptador de pagamento em MODO SIMULADO: nada sai da máquina, nenhum provedor real é chamado.
 * O "provedor" confirma o pagamento depois, chamando o webhook `POST /api/webhooks/pagamento`.
 */

export type CobrancaSimulada = { modo: 'simulado'; referencia: string; status: 'aguardando_confirmacao' };

/**
 * Abre a cobrança simulada de um pedido. A chamada vem "assinada" pelo navegador com a chave de pagamentos
 * (cabeçalho `x-pagamentos-chave`); o simulador só exige que ela venha. Devolve `null` sem chave.
 */
export function abrirCobrancaSimulada(pedidoId: number, chave: string | null): CobrancaSimulada | null {
  if (!chave) return null;
  return { modo: 'simulado', referencia: `sim_${pedidoId}`, status: 'aguardando_confirmacao' };
}

export type ResultadoConfirmacao = 'pago' | 'pedido_inexistente' | 'pedido_cancelado' | 'evento_repetido';

/**
 * Processa a confirmação de pagamento vinda do webhook: marca o pedido como `pago` e registra o pagamento.
 * Tudo numa transação; confere as linhas afetadas. No modo `seguro`, reserva o `evento_id` em `eventos_webhook`
 * antes de mudar o pedido: evento já reservado devolve `evento_repetido` sem nenhum efeito (idempotência).
 */
export function confirmarPagamento(eventoId: string, pedidoId: number, agora = new Date()): ResultadoConfirmacao {
  const db = obterDb();
  return emTransacao(db, (): ResultadoConfirmacao => {
    const pedido = db.prepare('SELECT status, total_centavos FROM pedidos WHERE id = ?').get(pedidoId) as
      | { status: string; total_centavos: number }
      | undefined;
    if (!pedido) return 'pedido_inexistente';
    if (pedido.status === 'cancelado') return 'pedido_cancelado';

    if (modoSeguro()) {
      const reservado = db
        .prepare('INSERT INTO eventos_webhook (id, recebido_em) VALUES (?, ?) ON CONFLICT (id) DO NOTHING')
        .run(eventoId, agora.toISOString());
      if (reservado.changes === 0) return 'evento_repetido';
      if (reservado.changes !== 1) {
        throw new Error(`Reservar o evento ${eventoId}: ${reservado.changes} linhas afetadas, esperava 0 ou 1.`);
      }
    }

    const atualizado = db.prepare(`UPDATE pedidos SET status = 'pago' WHERE id = ?`).run(pedidoId);
    if (atualizado.changes !== 1) {
      throw new Error(`Confirmar pagamento do pedido ${pedidoId}: ${atualizado.changes} linhas afetadas, esperava 1.`);
    }
    const registrado = db
      .prepare('INSERT INTO pagamentos (pedido_id, evento_id, valor_centavos, recebido_em) VALUES (?, ?, ?, ?)')
      .run(pedidoId, eventoId, pedido.total_centavos, agora.toISOString()); // FALHA PLANTADA F-04 — ver docs/falhas/F-04.md
    if (registrado.changes !== 1) {
      throw new Error(`Registrar pagamento do evento ${eventoId}: ${registrado.changes} linhas afetadas, esperava 1.`);
    }
    return 'pago';
  });
}
