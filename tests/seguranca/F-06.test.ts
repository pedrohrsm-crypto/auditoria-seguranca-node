// Prova da F-06 (login sem limite de tentativas) — ver docs/falhas/F-06.md
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as login } from '../../app/api/login/route';
import { SENHA_DEMO } from '../../db/seed';
import { modoSeguro } from '../../lib/modo';
import { prepararBancoTemporario } from '../banco-temporario';
import { ligarModoSeguro, ligarModoVulneravel } from './apoio';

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

describe('F-06 — modo seguro: a falha é bloqueada', () => {
  let voltarAoVulneravel: () => void;

  beforeAll(() => {
    voltarAoVulneravel = ligarModoSeguro();
  });

  afterAll(() => voltarAoVulneravel());

  function tentarDe(ip: string, email: string, senha: string): Promise<Response> {
    return login(
      new Request('http://127.0.0.1/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
        body: JSON.stringify({ email, senha }),
      }),
    );
  }

  it('roda no modo seguro', () => {
    expect(modoSeguro()).toBe(true);
  });

  it('5 senhas erradas do mesmo IP na mesma conta dão 401; da 6ª em diante, 429 com Retry-After', async () => {
    const status: number[] = [];
    for (let i = 0; i < 8; i += 1) {
      status.push((await tentarDe('198.51.100.10', 'bruno@exemplo.test', `senha-errada-${i}`)).status);
    }
    expect(status).toEqual([401, 401, 401, 401, 401, 429, 429, 429]);

    const bloqueada = await tentarDe('198.51.100.10', 'bruno@exemplo.test', 'outra-errada');
    expect(bloqueada.status).toBe(429);
    const espera = Number(bloqueada.headers.get('retry-after'));
    expect(Number.isInteger(espera)).toBe(true);
    expect(espera).toBeGreaterThan(0);
    expect(espera).toBeLessThanOrEqual(15 * 60);
    expect(await bloqueada.json()).toEqual({ erro: 'Muitas tentativas de login. Tente de novo mais tarde.' });
  });

  it('bloqueada, a conta não entra nem com a senha certa (o limite vem antes de conferir a senha)', async () => {
    expect((await tentarDe('198.51.100.10', 'bruno@exemplo.test', SENHA_DEMO)).status).toBe(429);
  });

  it('limite por conta: trocar de IP não libera a conta atacada', async () => {
    expect((await tentarDe('198.51.100.99', 'bruno@exemplo.test', 'senha-errada-x')).status).toBe(429);
  });

  it('limite por IP: o mesmo IP testando uma senha em várias contas (password spraying) é barrado na 6ª', async () => {
    const status: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      status.push((await tentarDe('198.51.100.20', `conta-${i}@exemplo.test`, 'senha-comum-123')).status);
    }
    expect(status).toEqual([401, 401, 401, 401, 401, 429, 429]);
  });

  it('mensagem igual para e-mail inexistente e senha errada (não revela quem existe)', async () => {
    const inexistente = await tentarDe('198.51.100.30', 'ninguem@exemplo.test', SENHA_DEMO);
    const senhaErrada = await tentarDe('198.51.100.31', 'admin@exemplo.test', 'senha-errada');
    expect(inexistente.status).toBe(401);
    expect(senhaErrada.status).toBe(401);
    expect(await inexistente.json()).toEqual(await senhaErrada.json());
  });

  it('20 senhas erradas SIMULTÂNEAS (mesmo IP e conta): exatamente 5 avaliadas (401), as outras 15 barradas (429)', async () => {
    // Sem reserva atômica antes do `await autenticar()`, todas leem "abaixo do limite" ao mesmo tempo (corrida).
    const respostas = await Promise.all(
      Array.from({ length: 20 }, (_, i) => tentarDe('198.51.100.60', 'corrida@exemplo.test', `senha-errada-${i}`)),
    );
    const status = respostas.map((r) => r.status);
    expect(status.filter((s) => s === 401)).toHaveLength(5);
    expect(status.filter((s) => s === 429)).toHaveLength(15);
  });

  it('login certo não conta como falha: 8 logins certos seguidos do mesmo IP entram todos (200)', async () => {
    const status: number[] = [];
    for (let i = 0; i < 8; i += 1) {
      status.push((await tentarDe('198.51.100.70', 'admin@exemplo.test', SENHA_DEMO)).status);
    }
    expect(status).toEqual(Array(8).fill(200));
  });

  it('login certo não apaga as falhas anteriores do IP: com uma conta válida no meio, o spraying é barrado na 6ª falha', async () => {
    const status: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      status.push((await tentarDe('198.51.100.80', `alvo-${i}@exemplo.test`, 'senha-comum-123')).status);
    }
    status.push((await tentarDe('198.51.100.80', 'ana@exemplo.test', SENHA_DEMO)).status);
    for (let i = 4; i < 7; i += 1) {
      status.push((await tentarDe('198.51.100.80', `alvo-${i}@exemplo.test`, 'senha-comum-123')).status);
    }
    expect(status).toEqual([401, 401, 401, 401, 200, 401, 429, 429]);
  });

  it('outro IP e outra conta seguem entrando normalmente (o bloqueio não é global)', async () => {
    expect((await tentarDe('198.51.100.40', 'ana@exemplo.test', SENHA_DEMO)).status).toBe(200);
  });
});
