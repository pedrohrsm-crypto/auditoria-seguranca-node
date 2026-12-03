import type { Sessao } from './sessao';

/**
 * Autorização: ponto único do app (CLAUDE.md; SEG-C-01 e SEG-C-02). Rotas e telas perguntam aqui antes de
 * entregar ou mudar um recurso; a correção das falhas (frentes `corrige-*`, decisão D-01) mexe só neste arquivo.
 */

/** O mínimo de um pedido para decidir quem pode vê-lo: o dono. */
export type DonoDoPedido = { usuario_id: number };

/** Quem pode ver o detalhe de um pedido. Deveria ser só o dono. */
export function podeVerPedido(sessao: Sessao | null, pedido: DonoDoPedido): boolean {
  return sessao !== null && pedido.usuario_id > 0; // FALHA PLANTADA F-01 — ver docs/falhas/F-01.md
}

/** Quem pode usar a área de administração (todos os pedidos, cancelar). Deveria ser só o papel `admin`. */
export function podeAdministrar(sessao: Sessao | null): boolean {
  return sessao !== null; // FALHA PLANTADA F-02 — ver docs/falhas/F-02.md
}
