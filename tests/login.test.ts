import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as login } from '../app/api/login/route';
import { POST as logout } from '../app/api/logout/route';
import { SENHA_DEMO } from '../db/seed';
import { lerCookie, lerToken } from '../lib/sessao';
import { prepararBancoTemporario } from './banco-temporario';

let limpar: () => void;

beforeAll(async () => {
  process.env.SESSAO_SEGREDO = 'demo_falso_somente_teste';
  limpar = await prepararBancoTemporario();
});

afterAll(() => limpar());

function pedirLogin(corpo: unknown): Promise<Response> {
  return login(
    new Request('http://127.0.0.1/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
    }),
  );
}

describe('POST /api/login', () => {
  it('com credenciais certas devolve 200 e o cookie de sessão httpOnly e SameSite=Lax', async () => {
    const resposta = await pedirLogin({ email: 'ana@exemplo.test', senha: SENHA_DEMO });
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ usuario: { nome: 'Ana Exemplo', papel: 'cliente' } });

    const cookie = resposta.headers.get('set-cookie') ?? '';
    expect(cookie).toMatch(/^sessao=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toMatch(/Path=\//);

    const sessao = lerToken(lerCookie(cookie.split(';')[0] ?? '', 'sessao'));
    expect(sessao).toEqual({ id: 1, nome: 'Ana Exemplo', papel: 'cliente' });
  });

  it('com senha errada devolve 401 e nenhum cookie', async () => {
    const resposta = await pedirLogin({ email: 'ana@exemplo.test', senha: 'senha-errada-999' });
    expect(resposta.status).toBe(401);
    expect(resposta.headers.get('set-cookie')).toBeNull();
    expect(await resposta.json()).toEqual({ erro: 'E-mail ou senha inválidos.' });
  });

  it('com e-mail inexistente devolve o mesmo 401 (não revela quem existe)', async () => {
    const resposta = await pedirLogin({ email: 'ninguem@exemplo.test', senha: SENHA_DEMO });
    expect(resposta.status).toBe(401);
    expect(await resposta.json()).toEqual({ erro: 'E-mail ou senha inválidos.' });
  });

  it('com corpo inválido devolve 400', async () => {
    expect((await pedirLogin('{não é json')).status).toBe(400);
    expect((await pedirLogin({ email: 'ana@exemplo.test' })).status).toBe(400);
    expect((await pedirLogin({ email: 1, senha: 2 })).status).toBe(400);
    expect((await pedirLogin({ email: '', senha: '' })).status).toBe(400);
    expect((await pedirLogin({ email: 'ana@exemplo.test', senha: 'x'.repeat(201) })).status).toBe(400);
  });
});

describe('POST /api/logout', () => {
  it('apaga o cookie de sessão', async () => {
    const resposta = logout();
    expect(resposta.status).toBe(200);
    const cookie = resposta.headers.get('set-cookie') ?? '';
    expect(cookie).toMatch(/^sessao=;/);
    expect(cookie).toMatch(/Max-Age=0/i);
  });
});
