import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ehAdmin, podeAdministrar, podeVerPedido } from '../lib/acesso';
import type { Sessao } from '../lib/sessao';
import { ADMIN, ANA, BRUNO, ligarModoSeguro, ligarModoVulneravel } from './seguranca/apoio';

describe('ehAdmin (regra do papel, em lib/acesso.ts)', () => {
  it('só o papel admin é administrador; sem sessão também não', () => {
    expect(ehAdmin(ADMIN)).toBe(true);
    expect(ehAdmin(ANA)).toBe(false);
    expect(ehAdmin(null)).toBe(false);
  });
});

/** Pedido 1 do seed: da Ana. */
const PEDIDO_DA_ANA = { usuario_id: ANA.id };

type Linha = { quem: string; sessao: Sessao | null; ver: boolean; cancelar: boolean; listarAdmin: boolean };

/**
 * Matriz (quem) × (ver o pedido da Ana, cancelar pela administração, listar a administração).
 * "Cancelar" e "listar" são da área de administração: os dois perguntam a `podeAdministrar`.
 */
const MATRIZ_SEGURO: Linha[] = [
  { quem: 'cliente dono (Ana)', sessao: ANA, ver: true, cancelar: false, listarAdmin: false },
  { quem: 'cliente alheio (Bruno)', sessao: BRUNO, ver: false, cancelar: false, listarAdmin: false },
  { quem: 'admin', sessao: ADMIN, ver: true, cancelar: true, listarAdmin: true },
  { quem: 'anônimo', sessao: null, ver: false, cancelar: false, listarAdmin: false },
];

/** No modo vulnerável, qualquer sessão passa (F-01 e F-02); só o anônimo é barrado. */
const MATRIZ_VULNERAVEL: Linha[] = [
  { quem: 'cliente dono (Ana)', sessao: ANA, ver: true, cancelar: true, listarAdmin: true },
  { quem: 'cliente alheio (Bruno)', sessao: BRUNO, ver: true, cancelar: true, listarAdmin: true },
  { quem: 'admin', sessao: ADMIN, ver: true, cancelar: true, listarAdmin: true },
  { quem: 'anônimo', sessao: null, ver: false, cancelar: false, listarAdmin: false },
];

describe.each([
  { modo: 'seguro', ligar: ligarModoSeguro, matriz: MATRIZ_SEGURO },
  { modo: 'vulneravel', ligar: ligarModoVulneravel, matriz: MATRIZ_VULNERAVEL },
])('matriz de acesso — modo $modo', ({ ligar, matriz }) => {
  let restaurar: () => void;
  beforeEach(() => {
    restaurar = ligar();
  });
  afterEach(() => {
    restaurar();
  });

  it.each(matriz)('$quem: ver=$ver, cancelar=$cancelar, listar admin=$listarAdmin', (linha) => {
    expect(podeVerPedido(linha.sessao, PEDIDO_DA_ANA)).toBe(linha.ver);
    expect(podeAdministrar(linha.sessao)).toBe(linha.cancelar);
    expect(podeAdministrar(linha.sessao)).toBe(linha.listarAdmin);
  });
});
