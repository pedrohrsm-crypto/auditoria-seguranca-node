// Comportamento esperado das rotas novas (fora das falhas plantadas): validação, erros e caminho feliz.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as cancelar } from '../app/api/admin/pedidos/[id]/cancelar/route';
import { GET as listarAdmin } from '../app/api/admin/pedidos/route';
import { GET as getPedido } from '../app/api/pedidos/[id]/route';
import { POST as criarPedido } from '../app/api/pedidos/route';
import { GET as getPratos } from '../app/api/pratos/route';
import { POST as webhook } from '../app/api/webhooks/pagamento/route';
import { obterDb } from '../lib/db';
import { mesmaOrigem } from '../lib/origem';
import { assinarCorpo } from '../lib/webhook';
import { prepararBancoTemporario } from './banco-temporario';
import { ADMIN, ANA, comParams, cookieDe } from './seguranca/apoio';

let limpar: () => void;

beforeAll(async () => {
  process.env.SESSAO_SEGREDO = 'demo_falso_somente_teste';
  process.env.WEBHOOK_SEGREDO = 'demo_falso_whsec_teste';
  // Modo padrão (`seguro`): a chave da cobrança vem do servidor, não do navegador (ver F-03).
  process.env.PAGAMENTOS_CHAVE = 'demo_falso_pk_teste';
  limpar = await prepararBancoTemporario();
});

afterAll(() => {
  limpar();
  delete process.env.WEBHOOK_SEGREDO;
  delete process.env.PAGAMENTOS_CHAVE;
});

function postarPedido(corpo: unknown, cabecalhos: Record<string, string> = {}): Promise<Response> {
  return criarPedido(
    new Request('http://127.0.0.1/api/pedidos', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: cookieDe(ANA),
        ...cabecalhos,
      },
      body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
    }),
  );
}

/** Evento assinado como o do provedor (o modo padrão é o `seguro`, que exige `x-assinatura`; ver F-04). */
function enviarEvento(corpo: unknown): Promise<Response> {
  const corpoBruto = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  return webhook(
    new Request('http://127.0.0.1/api/webhooks/pagamento', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-assinatura': assinarCorpo(corpoBruto, 'demo_falso_whsec_teste') },
      body: corpoBruto,
    }),
  );
}

const ENDERECO = 'Rua Exemplo, 100 — Bairro Demo';

describe('POST /api/pedidos (checkout)', () => {
  it('cria o pedido aguardando pagamento com preço do banco e abre a cobrança simulada (201)', async () => {
    const resposta = await postarPedido({
      itens: [
        { prato_id: 1, quantidade: 2 },
        { prato_id: 8, quantidade: 1 },
      ],
      endereco: `  ${ENDERECO}  `,
    });
    expect(resposta.status).toBe(201);
    const { pedido, cobranca } = (await resposta.json()) as {
      pedido: { id: number; status: string; total_centavos: number; endereco: string; itens: unknown[] };
      cobranca: { modo: string; referencia: string };
    };
    expect(pedido.status).toBe('aguardando_pagamento');
    expect(pedido.total_centavos).toBe(2 * 3290 + 1990);
    expect(pedido.endereco).toBe(ENDERECO);
    expect(pedido.itens).toHaveLength(2);
    expect(cobranca).toEqual({ modo: 'simulado', referencia: `sim_${pedido.id}`, status: 'aguardando_confirmacao' });
    const dono = obterDb().prepare('SELECT usuario_id FROM pedidos WHERE id = ?').get(pedido.id) as { usuario_id: number };
    expect(dono.usuario_id).toBe(ANA.id);
  });

  it('recusa sem sessão (401), de outra origem (403) e sem a chave de pagamentos no servidor (500)', async () => {
    const corpo = { itens: [{ prato_id: 1, quantidade: 1 }], endereco: ENDERECO };
    expect((await postarPedido(corpo, { cookie: '' })).status).toBe(401);
    expect((await postarPedido(corpo, { 'sec-fetch-site': 'cross-site' })).status).toBe(403);
    delete process.env.PAGAMENTOS_CHAVE;
    expect((await postarPedido(corpo, { 'x-pagamentos-chave': 'demo_falso_pk_teste' })).status).toBe(500);
    process.env.PAGAMENTOS_CHAVE = 'demo_falso_pk_teste';
  });

  it('valida itens e endereço (400) e não grava nada', async () => {
    const antes = (obterDb().prepare('SELECT COUNT(*) AS n FROM pedidos').get() as { n: number }).n;
    for (const corpo of [
      '{não é json',
      { itens: [], endereco: ENDERECO },
      { itens: [{ prato_id: 1, quantidade: 0 }], endereco: ENDERECO },
      { itens: [{ prato_id: 1, quantidade: 21 }], endereco: ENDERECO },
      { itens: [{ prato_id: 1, quantidade: 1.5 }], endereco: ENDERECO },
      { itens: [{ prato_id: '1', quantidade: 1 }], endereco: ENDERECO },
      { itens: [{ prato_id: 1, quantidade: 1 }, { prato_id: 1, quantidade: 1 }], endereco: ENDERECO },
      { itens: [{ prato_id: 999, quantidade: 1 }], endereco: ENDERECO },
      { itens: [{ prato_id: 1, quantidade: 1 }], endereco: 'abc' },
      { itens: [{ prato_id: 1, quantidade: 1 }] },
    ]) {
      expect((await postarPedido(corpo)).status).toBe(400);
    }
    const depois = (obterDb().prepare('SELECT COUNT(*) AS n FROM pedidos').get() as { n: number }).n;
    expect(depois).toBe(antes);
  });
});

describe('GET /api/pedidos/[id]', () => {
  it('o dono vê o próprio pedido; id inexistente ou inválido dá 404', async () => {
    const pedir = (id: string) =>
      getPedido(new Request(`http://127.0.0.1/api/pedidos/${id}`, { headers: { cookie: cookieDe(ANA) } }), comParams({ id }));
    const resposta = await pedir('1');
    expect(resposta.status).toBe(200);
    const { pedido } = (await resposta.json()) as { pedido: { id: number; pagamentos: number } };
    expect(pedido).toMatchObject({ id: 1, pagamentos: 1 });
    for (const id of ['9999', '0', 'abc', '1.5', '-1']) {
      expect((await pedir(id)).status).toBe(404);
    }
  });
});

describe('administração', () => {
  it('o admin lista todos os pedidos (200)', async () => {
    const resposta = listarAdmin(new Request('http://127.0.0.1/api/admin/pedidos', { headers: { cookie: cookieDe(ADMIN) } }));
    expect(resposta.status).toBe(200);
  });

  it('cancelar: 404 para inexistente, 409 se já cancelado, 403 de outra origem', async () => {
    const cancelarComo = (id: string, cabecalhos: Record<string, string> = {}) =>
      cancelar(
        new Request(`http://127.0.0.1/api/admin/pedidos/${id}/cancelar`, {
          method: 'POST',
          headers: { cookie: cookieDe(ADMIN), ...cabecalhos },
        }),
        comParams({ id }),
      );
    expect((await cancelarComo('9999')).status).toBe(404);
    expect((await cancelarComo('4')).status).toBe(409);
    expect((await cancelarComo('2', { origin: 'http://site-malicioso.test' })).status).toBe(403);
    expect((await cancelarComo('2')).status).toBe(200);
  });
});

describe('GET /api/pratos', () => {
  it('busca por texto no nome ou na descrição; vazia devolve todos', async () => {
    const buscar = async (busca: string) =>
      ((await getPratos(new Request(`http://127.0.0.1/api/pratos?busca=${encodeURIComponent(busca)}`)).json()) as {
        pratos: { id: number }[];
      }).pratos.map((p) => p.id);
    expect(await buscar('sopa')).toEqual([8]);
    expect(await buscar('molho')).toEqual([1, 2, 3]);
    expect(await buscar('nada-disso')).toEqual([]);
    expect(await buscar('')).toHaveLength(9);
    expect(getPratos(new Request(`http://127.0.0.1/api/pratos?busca=${'x'.repeat(201)}`)).status).toBe(400);
  });
});

describe('POST /api/webhooks/pagamento', () => {
  it('valida o evento (400), pedido inexistente (404) e pedido cancelado (409)', async () => {
    expect((await enviarEvento('{não é json')).status).toBe(400);
    expect((await enviarEvento({ evento_id: 'e1', pedido_id: 1, status: 'recusado' })).status).toBe(400);
    expect((await enviarEvento({ evento_id: '', pedido_id: 1, status: 'pago' })).status).toBe(400);
    expect((await enviarEvento({ evento_id: 'e1', pedido_id: '1', status: 'pago' })).status).toBe(400);
    expect((await enviarEvento({ evento_id: 'e1', pedido_id: 9999, status: 'pago' })).status).toBe(404);
    expect((await enviarEvento({ evento_id: 'e1', pedido_id: 4, status: 'pago' })).status).toBe(409);
    expect((await enviarEvento('x'.repeat(10_001))).status).toBe(413);
  });
});

describe('mesmaOrigem (SEG-C-03)', () => {
  const req = (cabecalhos: Record<string, string>) => new Request('http://127.0.0.1:3000/api/x', { method: 'POST', headers: cabecalhos });
  it('aceita mesma origem e cliente fora do navegador; recusa outra origem', () => {
    expect(mesmaOrigem(req({}))).toBe(true);
    expect(mesmaOrigem(req({ 'sec-fetch-site': 'same-origin' }))).toBe(true);
    expect(mesmaOrigem(req({ origin: 'http://127.0.0.1:3000' }))).toBe(true);
    expect(mesmaOrigem(req({ 'sec-fetch-site': 'same-site' }))).toBe(false);
    expect(mesmaOrigem(req({ 'sec-fetch-site': 'cross-site', origin: 'http://127.0.0.1:3000' }))).toBe(false);
    expect(mesmaOrigem(req({ origin: 'http://outro.test' }))).toBe(false);
    expect(mesmaOrigem(req({ origin: 'null' }))).toBe(false);
  });
});
