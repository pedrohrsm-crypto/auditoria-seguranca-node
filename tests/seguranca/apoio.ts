import { emitirToken, type Sessao } from '../../lib/sessao';

/** Contas do seed (dados fictícios, `db/seed.ts`). */
export const ANA: Sessao = { id: 1, nome: 'Ana Exemplo', papel: 'cliente' };
export const BRUNO: Sessao = { id: 2, nome: 'Bruno Exemplo', papel: 'cliente' };
export const ADMIN: Sessao = { id: 3, nome: 'Admin Exemplo', papel: 'admin' };

/** Cabeçalho `cookie` com a sessão válida do usuário dado. */
export function cookieDe(sessao: Sessao): string {
  return `sessao=${emitirToken(sessao)}`;
}

/** Segundo argumento dos handlers de rota dinâmica (`params` é uma Promise no Next 16). */
export function comParams<T extends Record<string, string>>(params: T): { params: Promise<T> } {
  return { params: Promise.resolve(params) };
}

/** Liga o modo `vulneravel` (D-01) e o segredo de sessão de teste; devolve a função que restaura. */
export function ligarModoVulneravel(): () => void {
  const anterior = { modo: process.env.APP_MODO, segredo: process.env.SESSAO_SEGREDO };
  process.env.APP_MODO = 'vulneravel';
  process.env.SESSAO_SEGREDO = 'demo_falso_somente_teste';
  return () => {
    if (anterior.modo === undefined) delete process.env.APP_MODO;
    else process.env.APP_MODO = anterior.modo;
    if (anterior.segredo === undefined) delete process.env.SESSAO_SEGREDO;
    else process.env.SESSAO_SEGREDO = anterior.segredo;
  };
}

/** Liga o modo `seguro` (D-01) e o segredo de sessão de teste; devolve a função que restaura. */
export function ligarModoSeguro(): () => void {
  const anterior = { modo: process.env.APP_MODO, segredo: process.env.SESSAO_SEGREDO };
  process.env.APP_MODO = 'seguro';
  process.env.SESSAO_SEGREDO = 'demo_falso_somente_teste';
  return () => {
    if (anterior.modo === undefined) delete process.env.APP_MODO;
    else process.env.APP_MODO = anterior.modo;
    if (anterior.segredo === undefined) delete process.env.SESSAO_SEGREDO;
    else process.env.SESSAO_SEGREDO = anterior.segredo;
  };
}
