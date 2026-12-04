import { modoSeguro } from './modo';
import type { Sessao } from './sessao';

/**
 * Autorização: ponto único do app (CLAUDE.md; SEG-C-01 e SEG-C-02). Rotas e telas perguntam aqui antes de
 * entregar ou mudar um recurso. Pela decisão D-01, cada regra tem o caminho do modo `seguro` (a correção) e
 * mantém o caminho do modo `vulneravel` (a falha plantada, para a demonstração).
 */

/** O mínimo de um pedido para decidir quem pode vê-lo: o dono. */
export type DonoDoPedido = { usuario_id: number };

/** Quem pode ver o detalhe de um pedido: o dono ou o admin (modo seguro). */
export function podeVerPedido(sessao: Sessao | null, pedido: DonoDoPedido): boolean {
  if (sessao === null) return false;
  if (modoSeguro()) {
    return pedido.usuario_id === sessao.id || ehAdmin(sessao);
  }
  return pedido.usuario_id > 0; // FALHA PLANTADA F-01 — ver docs/falhas/F-01.md
}

/** Quem usa a área de administração (todos os pedidos, cancelar): só o papel admin (modo seguro). */
export function podeAdministrar(sessao: Sessao | null): boolean {
  if (modoSeguro()) {
    return ehAdmin(sessao);
  }
  return sessao !== null; // FALHA PLANTADA F-02 — ver docs/falhas/F-02.md
}

/**
 * A regra do papel administrador, num lugar só: decide o link "Administração" do menu e, no modo seguro, o
 * acesso à área de administração (`podeAdministrar`) e a pedidos de qualquer cliente (`podeVerPedido`).
 */
export function ehAdmin(sessao: Sessao | null): boolean {
  return sessao?.papel === 'admin';
}
