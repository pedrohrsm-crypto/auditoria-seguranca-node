// Prova da F-04 (webhook de pagamento sem assinatura e sem idempotência) — ver docs/falhas/F-04.md
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as webhook } from '../../app/api/webhooks/pagamento/route';
import { obterDb } from '../../lib/db';
import { modoSeguro } from '../../lib/modo';
import { prepararBancoTemporario } from '../banco-temporario';
import { ligarModoVulneravel } from './apoio';

let limpar: () => void;
let restaurarModo: () => void;

beforeAll(async () => {
  restaurarModo = ligarModoVulneravel();
  process.env.WEBHOOK_SEGREDO = 'demo_falso_whsec_teste';
  limpar = await prepararBancoTemporario();
});

afterAll(() => {
  limpar();
  restaurarModo();
  delete process.env.WEBHOOK_SEGREDO;
});

/** Requisição como a de um atacante: JSON puro, sem nenhum cabeçalho de assinatura. */
function enviarEvento(corpo: unknown): Promise<Response> {
  return webhook(
    new Request('http://127.0.0.1/api/webhooks/pagamento', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
    }),
  );
}

function statusDoPedido(id: number): string | undefined {
  const linha = obterDb().prepare('SELECT status FROM pedidos WHERE id = ?').get(id) as
    | { status: string }
    | undefined;
  return linha?.status;
}

function pagamentosDoEvento(eventoId: string): number {
  const linha = obterDb()
    .prepare('SELECT COUNT(*) AS n FROM pagamentos WHERE evento_id = ?')
    .get(eventoId) as { n: number };
  return linha.n;
}

describe('F-04 — modo vulneravel: a falha existe', () => {
  it('roda no modo vulneravel', () => {
    expect(modoSeguro()).toBe(false);
  });

  it('requisição sem assinatura marca o pedido 2 como pago', async () => {
    expect(statusDoPedido(2)).toBe('aguardando_pagamento');
    const resposta = await enviarEvento({ evento_id: 'evt_forjado_1', pedido_id: 2, status: 'pago' });
    expect(resposta.status).toBe(200);
    expect(statusDoPedido(2)).toBe('pago');
  });

  it('o mesmo evento enviado duas vezes é processado duas vezes (dois pagamentos registrados)', async () => {
    const evento = { evento_id: 'evt_repetido_1', pedido_id: 1, status: 'pago' };
    expect((await enviarEvento(evento)).status).toBe(200);
    expect((await enviarEvento(evento)).status).toBe(200);
    expect(pagamentosDoEvento('evt_repetido_1')).toBe(2);
  });
});
