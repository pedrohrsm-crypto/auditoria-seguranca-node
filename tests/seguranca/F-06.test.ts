// Prova da F-06 (login sem limite de tentativas) — ver docs/falhas/F-06.md
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as login } from '../../app/api/login/route';
import { SENHA_DEMO } from '../../db/seed';
import { modoSeguro } from '../../lib/modo';
import { prepararBancoTemporario } from '../banco-temporario';
import { ligarModoVulneravel } from './apoio';

const TENTATIVAS = 30;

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

function tentar(senha: string): Promise<Response> {
  return login(
    new Request('http://127.0.0.1/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7' },
      body: JSON.stringify({ email: 'ana@exemplo.test', senha }),
    }),
  );
}

describe('F-06 — modo vulneravel: a falha existe', () => {
  it('roda no modo vulneravel', () => {
    expect(modoSeguro()).toBe(false);
  });

  it(`${TENTATIVAS} senhas erradas seguidas, do mesmo IP e na mesma conta: nenhuma bloqueada (nenhum 429)`, async () => {
    const status: number[] = [];
    for (let i = 0; i < TENTATIVAS; i += 1) {
      status.push((await tentar(`senha-errada-${i}`)).status);
    }
    expect(status).toHaveLength(TENTATIVAS);
    expect(status.filter((s) => s === 429)).toHaveLength(0);
    expect(new Set(status)).toEqual(new Set([401]));

    // E a conta não fica travada: a senha certa ainda entra logo depois.
    expect((await tentar(SENHA_DEMO)).status).toBe(200);
  }, 60_000);
});
