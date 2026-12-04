// Prova da F-04 (webhook de pagamento sem assinatura e sem idempotência) — ver docs/falhas/F-04.md
import { createHmac } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as webhook } from '../../app/api/webhooks/pagamento/route';
import { obterDb } from '../../lib/db';
import { modoSeguro } from '../../lib/modo';
import { prepararBancoTemporario } from '../banco-temporario';
import { ligarModoSeguro, ligarModoVulneravel } from './apoio';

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

/**
 * Assinatura feita à parte, direto com `node:crypto` (não reusa o código do app): cabeçalho
 * `x-assinatura: t=<unix>,v1=<hex do HMAC-SHA256 de "t.corpo">`.
 */
function assinar(corpoBruto: string, segredo: string, t: number): string {
  const v1 = createHmac('sha256', segredo).update(`${t}.${corpoBruto}`).digest('hex');
  return `t=${t},v1=${v1}`;
}

function agoraUnix(): number {
  return Math.floor(Date.now() / 1000);
}

/** Requisição do provedor: corpo bruto com o cabeçalho de assinatura dado. */
function enviarAssinado(corpo: unknown, assinatura: (corpoBruto: string) => string): Promise<Response> {
  const corpoBruto = JSON.stringify(corpo);
  return webhook(
    new Request('http://127.0.0.1/api/webhooks/pagamento', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-assinatura': assinatura(corpoBruto) },
      body: corpoBruto,
    }),
  );
}

describe('F-04 — modo seguro: a falha é bloqueada', () => {
  const SEGREDO = 'demo_falso_whsec_teste';
  let voltarAoVulneravel: () => void;

  beforeAll(async () => {
    voltarAoVulneravel = ligarModoSeguro();
    // Banco novo: o bloco do modo vulnerável já marcou o pedido 2 como pago.
    limpar();
    limpar = await prepararBancoTemporario();
  });

  afterAll(() => {
    voltarAoVulneravel();
  });

  it('roda no modo seguro', () => {
    expect(modoSeguro()).toBe(true);
  });

  it('requisição sem assinatura devolve 401 e o pedido 2 continua aguardando pagamento', async () => {
    const resposta = await enviarEvento({ evento_id: 'evt_forjado_1', pedido_id: 2, status: 'pago' });
    expect(resposta.status).toBe(401);
    expect(statusDoPedido(2)).toBe('aguardando_pagamento');
    expect(pagamentosDoEvento('evt_forjado_1')).toBe(0);
  });

  it('assinatura com o segredo errado devolve 401 sem efeito', async () => {
    const evento = { evento_id: 'evt_segredo_errado', pedido_id: 2, status: 'pago' };
    const resposta = await enviarAssinado(evento, (c) => assinar(c, 'demo_falso_outro_segredo', agoraUnix()));
    expect(resposta.status).toBe(401);
    expect(statusDoPedido(2)).toBe('aguardando_pagamento');
  });

  it('assinatura válida de outro corpo (corpo adulterado) devolve 401', async () => {
    const original = JSON.stringify({ evento_id: 'evt_adulterado', pedido_id: 1, status: 'pago' });
    const assinaturaDoOriginal = assinar(original, SEGREDO, agoraUnix());
    const resposta = await enviarAssinado({ evento_id: 'evt_adulterado', pedido_id: 2, status: 'pago' }, () => assinaturaDoOriginal);
    expect(resposta.status).toBe(401);
    expect(statusDoPedido(2)).toBe('aguardando_pagamento');
  });

  it('cabeçalho malformado (v1 curto, sem t) devolve 401', async () => {
    const evento = { evento_id: 'evt_malformado', pedido_id: 2, status: 'pago' };
    expect((await enviarAssinado(evento, () => 'v1=abc')).status).toBe(401);
    expect((await enviarAssinado(evento, () => `t=${agoraUnix()},v1=abc`)).status).toBe(401);
    expect(statusDoPedido(2)).toBe('aguardando_pagamento');
  });

  it('t de mais de 5 minutos atrás (reenvio de evento capturado) devolve 401', async () => {
    const evento = { evento_id: 'evt_velho', pedido_id: 2, status: 'pago' };
    const resposta = await enviarAssinado(evento, (c) => assinar(c, SEGREDO, agoraUnix() - 6 * 60));
    expect(resposta.status).toBe(401);
    expect(statusDoPedido(2)).toBe('aguardando_pagamento');
  });

  it('t de mais de 5 minutos no futuro também devolve 401', async () => {
    const evento = { evento_id: 'evt_futuro', pedido_id: 2, status: 'pago' };
    const resposta = await enviarAssinado(evento, (c) => assinar(c, SEGREDO, agoraUnix() + 6 * 60));
    expect(resposta.status).toBe(401);
    expect(statusDoPedido(2)).toBe('aguardando_pagamento');
  });

  it('sem WEBHOOK_SEGREDO configurado, recusa tudo (500) sem efeito: falha fechada', async () => {
    delete process.env.WEBHOOK_SEGREDO;
    try {
      const evento = { evento_id: 'evt_sem_segredo', pedido_id: 2, status: 'pago' };
      const resposta = await enviarAssinado(evento, (c) => assinar(c, '', agoraUnix()));
      expect(resposta.status).toBe(500);
      expect(statusDoPedido(2)).toBe('aguardando_pagamento');
    } finally {
      process.env.WEBHOOK_SEGREDO = SEGREDO;
    }
  });

  it('assinatura válida devolve 200, marca o pedido 2 como pago e registra 1 pagamento', async () => {
    const evento = { evento_id: 'evt_valido_1', pedido_id: 2, status: 'pago' };
    const resposta = await enviarAssinado(evento, (c) => assinar(c, SEGREDO, agoraUnix()));
    expect(resposta.status).toBe(200);
    expect(statusDoPedido(2)).toBe('pago');
    expect(pagamentosDoEvento('evt_valido_1')).toBe(1);
  });

  it('o mesmo evento reenviado devolve 200 sem segundo efeito (1 pagamento, 1 reserva)', async () => {
    const evento = { evento_id: 'evt_valido_1', pedido_id: 2, status: 'pago' };
    const resposta = await enviarAssinado(evento, (c) => assinar(c, SEGREDO, agoraUnix()));
    expect(resposta.status).toBe(200);
    expect(pagamentosDoEvento('evt_valido_1')).toBe(1);
    const reservas = obterDb()
      .prepare('SELECT COUNT(*) AS n FROM eventos_webhook WHERE id = ?')
      .get('evt_valido_1') as { n: number };
    expect(reservas.n).toBe(1);
  });

  it('evento para pedido inexistente devolve 404 e não reserva o evento_id', async () => {
    const evento = { evento_id: 'evt_pedido_999', pedido_id: 999, status: 'pago' };
    const resposta = await enviarAssinado(evento, (c) => assinar(c, SEGREDO, agoraUnix()));
    expect(resposta.status).toBe(404);
    const reservas = obterDb()
      .prepare('SELECT COUNT(*) AS n FROM eventos_webhook WHERE id = ?')
      .get('evt_pedido_999') as { n: number };
    expect(reservas.n).toBe(0);
  });
});
