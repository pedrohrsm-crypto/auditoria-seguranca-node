import { NextResponse } from 'next/server';
import { podeAdministrar } from '../../../../lib/acesso';
import { listarTodosPedidos } from '../../../../lib/pedidos';
import { sessaoDaRequisicao } from '../../../../lib/sessao';

/** Administração: todos os pedidos, com o e-mail do cliente. */
export function GET(req: Request): NextResponse {
  const sessao = sessaoDaRequisicao(req);
  if (!sessao) {
    return NextResponse.json({ erro: 'Faça login.' }, { status: 401 });
  }
  if (!podeAdministrar(sessao)) {
    return NextResponse.json({ erro: 'Acesso restrito à administração.' }, { status: 403 });
  }
  return NextResponse.json({ pedidos: listarTodosPedidos() });
}
