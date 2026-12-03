/**
 * Ponto único de decisão do modo do app (decisão D-01, issue #1).
 * Nenhuma rota lê `process.env.APP_MODO` direto: todas passam por aqui.
 */
export type ModoApp = 'vulneravel' | 'seguro';

export function modoApp(): ModoApp {
  return process.env.APP_MODO === 'vulneravel' ? 'vulneravel' : 'seguro';
}

export function modoSeguro(): boolean {
  return modoApp() === 'seguro';
}
