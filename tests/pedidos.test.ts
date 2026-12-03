import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as getPedidos } from '../app/api/pedidos/route';
import { listarPedidosDoUsuario } from '../lib/pedidos';
import { emitirToken } from '../lib/sessao';
import { prepararBancoTemporario } from './banco-temporario';

let limpar: () => void;

beforeAll(async () => {
  process.env.SESSAO_SEGREDO = 'demo_falso_somente_teste';
  limpar = await prepararBancoTemporario();
});

afterAll(() => limpar());

const ANA = { id: 1, nome: 'Ana Exemplo', papel: 'cliente' } as const;

function pedir(cookie?: string): Response {
  return getPedidos(
    new Request('http://127.0.0.1/api/pedidos', { headers: cookie ? { cookie } : {} }),
  );
}

describe('listarPedidosDoUsuario', () => {
  it('devolve só os 2 pedidos da Ana, com itens e total', () => {
    const pedidos = listarPedidosDoUsuario(1);
    expect(pedidos.map((p) => p.id)).toEqual([2, 1]);
    const pago = pedidos.find((p) => p.id === 1);
    expect(pago?.status).toBe('pago');
    expect(pago?.total_centavos).toBe(3290 + 1890);
    expect(pago?.itens).toEqual([
      { prato: 'Talharim ao sugo', quantidade: 1, preco_unitario_centavos: 3290 },
      { prato: 'Batata rústica', quantidade: 1, preco_unitario_centavos: 1890 },
    ]);
  });

  it('devolve só os pedidos do Bruno para o Bruno', () => {
    expect(listarPedidosDoUsuario(2).map((p) => p.id)).toEqual([4, 3]);
  });

  it('devolve lista vazia para quem não tem pedidos', () => {
    expect(listarPedidosDoUsuario(3)).toEqual([]);
  });
});

describe('GET /api/pedidos', () => {
  it('sem sessão devolve 401', async () => {
    const resposta = pedir();
    expect(resposta.status).toBe(401);
  });

  it('com a sessão da Ana devolve só os pedidos dela', async () => {
    const resposta = pedir(`outro=1; sessao=${emitirToken(ANA)}`);
    expect(resposta.status).toBe(200);
    const { pedidos } = (await resposta.json()) as { pedidos: { id: number }[] };
    expect(pedidos.map((p) => p.id)).toEqual([2, 1]);
  });

  it('recusa token assinado com outro segredo (401)', async () => {
    const forjado = jwt.sign({ nome: 'Ana Exemplo', papel: 'cliente' }, 'demo_falso_outro_segredo', {
      algorithm: 'HS256',
      subject: '1',
    });
    expect(pedir(`sessao=${forjado}`).status).toBe(401);
  });

  it('recusa token sem assinatura (alg none) (401)', async () => {
    const semAssinatura = jwt.sign({ nome: 'Ana Exemplo', papel: 'cliente', sub: '1' }, '', { algorithm: 'none' });
    expect(pedir(`sessao=${semAssinatura}`).status).toBe(401);
  });
});
