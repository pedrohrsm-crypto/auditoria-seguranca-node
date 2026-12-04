import { NextResponse } from 'next/server';
import { podeAdministrar } from '../../../../../../lib/acesso';
import { mesmaOrigem } from '../../../../../../lib/origem';
import { cancelarPedido, lerIdPedido } from '../../../../../../lib/pedidos';
import { sessaoDaRequisicao } from '../../../../../../lib/sessao';

/** Administração: cancela um pedido de qualquer cliente. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  if (!mesmaOrigem(req)) {
    return NextResponse.json({ erro: 'Origem não permitida.' }, { status: 403 });
  }
  const sessao = sessaoDaRequisicao(req);
  if (!sessao) {
    return NextResponse.json({ erro: 'Faça login.' }, { status: 401 });
  }
  if (!podeAdministrar(sessao)) {
    return NextResponse.json({ erro: 'Acesso restrito à administração.' }, { status: 403 });
  }
  const id = lerIdPedido((await params).id);
  const resultado = id === null ? 'inexistente' : cancelarPedido(id);
  if (resultado === 'inexistente') {
    return NextResponse.json({ erro: 'Pedido não encontrado.' }, { status: 404 });
  }
  if (resultado === 'ja_cancelado') {
    return NextResponse.json({ erro: 'O pedido já estava cancelado.' }, { status: 409 });
  }
  return NextResponse.json({ pedido: { id, status: 'cancelado' } });
}
