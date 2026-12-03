// Prova da F-01 (IDOR no detalhe do pedido) — ver docs/falhas/F-01.md
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as getPedido } from '../../app/api/pedidos/[id]/route';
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

function pedirPedido(id: string, cookie?: string): Promise<Response> {
  return getPedido(
    new Request(`http://127.0.0.1/api/pedidos/${id}`, { headers: cookie ? { cookie } : {} }),
    comParams({ id }),
  );
}

describe('F-01 — modo vulneravel: a falha existe', () => {
  it('roda no modo vulneravel', () => {
    expect(modoSeguro()).toBe(false);
  });

  it('logada como Ana, GET /api/pedidos/3 (pedido do Bruno) devolve 200 com os dados do Bruno', async () => {
    const resposta = await pedirPedido('3', cookieDe(ANA));
    expect(resposta.status).toBe(200);
    const { pedido } = (await resposta.json()) as {
      pedido: { id: number; usuario_id: number; cliente_nome: string; endereco: string };
    };
    expect(pedido.id).toBe(3);
    expect(pedido.usuario_id).toBe(2);
    expect(pedido.cliente_nome).toBe('Bruno Exemplo');
    expect(pedido.endereco).toBe('Avenida Fictícia, 42 — Centro Demo');
  });

  it('a falha é de autorização, não de autenticação: sem sessão continua 401', async () => {
    expect((await pedirPedido('3')).status).toBe(401);
  });
});
