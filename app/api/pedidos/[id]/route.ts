import { NextResponse } from 'next/server';
import { podeVerPedido } from '../../../../lib/acesso';
import { lerIdPedido, obterPedido } from '../../../../lib/pedidos';
import { sessaoDaRequisicao } from '../../../../lib/sessao';

/** Detalhe de um pedido. A decisão de quem pode ver é de `podeVerPedido` (`lib/acesso.ts`). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const sessao = sessaoDaRequisicao(req);
  if (!sessao) {
    return NextResponse.json({ erro: 'Faça login para ver o pedido.' }, { status: 401 });
  }
  const id = lerIdPedido((await params).id);
  const pedido = id === null ? null : obterPedido(id);
  if (!pedido) {
    return NextResponse.json({ erro: 'Pedido não encontrado.' }, { status: 404 });
  }
  if (!podeVerPedido(sessao, pedido)) {
    return NextResponse.json({ erro: 'Pedido não encontrado.' }, { status: 404 });
  }
  return NextResponse.json({ pedido });
}
