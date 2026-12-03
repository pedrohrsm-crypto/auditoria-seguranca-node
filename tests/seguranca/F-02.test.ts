// Prova da F-02 (rota de admin sem conferir o papel) — ver docs/falhas/F-02.md
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as cancelar } from '../../app/api/admin/pedidos/[id]/cancelar/route';
import { GET as listarAdmin } from '../../app/api/admin/pedidos/route';
import { obterDb } from '../../lib/db';
import { modoSeguro } from '../../lib/modo';
import { prepararBancoTemporario } from '../banco-temporario';
import { ANA, comParams, cookieDe, ligarModoVulneravel } from './apoio';

let limpar: () => void;
let restaurarModo: () => void;

beforeAll(async () => {
  restaurarModo = ligarModoVulneravel();
  limpar = await prepararBancoTemporario();
});

afterAll(() => {
  limpar();
  restaurarModo();
});

function statusDoPedido(id: number): string | undefined {
  const linha = obterDb().prepare('SELECT status FROM pedidos WHERE id = ?').get(id) as
    | { status: string }
    | undefined;
  return linha?.status;
}

describe('F-02 — modo vulneravel: a falha existe', () => {
  it('roda no modo vulneravel', () => {
    expect(modoSeguro()).toBe(false);
  });

  it('logada como Ana (cliente), GET /api/admin/pedidos devolve 200 com os pedidos e e-mails de todos', async () => {
    const resposta = listarAdmin(new Request('http://127.0.0.1/api/admin/pedidos', { headers: { cookie: cookieDe(ANA) } }));
    expect(resposta.status).toBe(200);
    const { pedidos } = (await resposta.json()) as { pedidos: { id: number; cliente_email: string }[] };
    expect(pedidos.map((p) => p.id).sort()).toEqual([1, 2, 3, 4]);
    expect(pedidos.map((p) => p.cliente_email)).toContain('bruno@exemplo.test');
  });

  it('logada como Ana (cliente), cancela o pedido 3 do Bruno: 200 e o pedido fica cancelado', async () => {
    expect(statusDoPedido(3)).toBe('pago');
    const resposta = await cancelar(
      new Request('http://127.0.0.1/api/admin/pedidos/3/cancelar', {
        method: 'POST',
        headers: { cookie: cookieDe(ANA) },
      }),
      comParams({ id: '3' }),
    );
    expect(resposta.status).toBe(200);
    expect(statusDoPedido(3)).toBe('cancelado');
  });

  it('a falha é de papel, não de autenticação: sem sessão continua 401', async () => {
    expect(listarAdmin(new Request('http://127.0.0.1/api/admin/pedidos')).status).toBe(401);
  });
});
