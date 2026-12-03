import { NextResponse } from 'next/server';
import { listarPedidosDoUsuario } from '../../../lib/pedidos';
import { sessaoDaRequisicao } from '../../../lib/sessao';

/** Pedidos do usuário logado (só os dele). */
export function GET(req: Request): NextResponse {
  const sessao = sessaoDaRequisicao(req);
  if (!sessao) {
    return NextResponse.json({ erro: 'Faça login para ver seus pedidos.' }, { status: 401 });
  }
  return NextResponse.json({ pedidos: listarPedidosDoUsuario(sessao.id) });
}
