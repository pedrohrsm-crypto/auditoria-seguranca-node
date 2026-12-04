import { NextResponse } from 'next/server';
import { mesmaOrigem } from '../../../lib/origem';
import { abrirCobrancaSimulada } from '../../../lib/pagamentos';
import { chaveDaCobranca } from '../../../lib/pagamentos-chave';
import { modoSeguro } from '../../../lib/modo';
import { criarPedido, ErroPedido, listarPedidosDoUsuario, type ItemNovo } from '../../../lib/pedidos';
import { sessaoDaRequisicao } from '../../../lib/sessao';

const MAX_ITENS = 20;
const MAX_QUANTIDADE = 20;
const ENDERECO_MIN = 5;
const ENDERECO_MAX = 200;

/** Pedidos do usuário logado (só os dele). */
export function GET(req: Request): NextResponse {
  const sessao = sessaoDaRequisicao(req);
  if (!sessao) {
    return NextResponse.json({ erro: 'Faça login para ver seus pedidos.' }, { status: 401 });
  }
  return NextResponse.json({ pedidos: listarPedidosDoUsuario(sessao.id) });
}

function lerItens(valor: unknown): ItemNovo[] | null {
  if (!Array.isArray(valor) || valor.length === 0 || valor.length > MAX_ITENS) return null;
  const itens: ItemNovo[] = [];
  for (const bruto of valor) {
    const { prato_id, quantidade } = (bruto ?? {}) as Record<string, unknown>;
    if (typeof prato_id !== 'number' || !Number.isSafeInteger(prato_id) || prato_id <= 0) return null;
    if (typeof quantidade !== 'number' || !Number.isInteger(quantidade)) return null;
    if (quantidade < 1 || quantidade > MAX_QUANTIDADE) return null;
    if (itens.some((it) => it.prato_id === prato_id)) return null;
    itens.push({ prato_id, quantidade });
  }
  return itens;
}

/**
 * Finaliza um pedido (checkout): cria o pedido `aguardando_pagamento` e abre a cobrança simulada.
 * Corpo: `{ itens: [{ prato_id, quantidade }], endereco }`. A chave da cobrança vem do servidor no modo `seguro`
 * (`PAGAMENTOS_CHAVE`) e do cabeçalho `x-pagamentos-chave` no modo `vulneravel` (ver F-03 e `lib/pagamentos-chave.ts`).
 */
export async function POST(req: Request): Promise<NextResponse> {
  if (!mesmaOrigem(req)) {
    return NextResponse.json({ erro: 'Origem não permitida.' }, { status: 403 });
  }
  const sessao = sessaoDaRequisicao(req);
  if (!sessao) {
    return NextResponse.json({ erro: 'Faça login para finalizar o pedido.' }, { status: 401 });
  }
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: 'Corpo da requisição inválido.' }, { status: 400 });
  }
  const { itens: itensBrutos, endereco: enderecoBruto } = (corpo ?? {}) as Record<string, unknown>;
  const itens = lerItens(itensBrutos);
  if (!itens) {
    return NextResponse.json(
      { erro: `Escolha de 1 a ${MAX_ITENS} pratos, cada um com quantidade de 1 a ${MAX_QUANTIDADE}.` },
      { status: 400 },
    );
  }
  const endereco = typeof enderecoBruto === 'string' ? enderecoBruto.trim() : '';
  if (endereco.length < ENDERECO_MIN || endereco.length > ENDERECO_MAX) {
    return NextResponse.json(
      { erro: `Informe o endereço de entrega (${ENDERECO_MIN} a ${ENDERECO_MAX} caracteres).` },
      { status: 400 },
    );
  }
  const chave = chaveDaCobranca(req);
  if (!chave) {
    // Seguro: falta configurar `PAGAMENTOS_CHAVE` no servidor (500, falha fechada). Vulnerável: o navegador não a mandou.
    return NextResponse.json(
      { erro: 'Pagamento simulado indisponível: chave de pagamentos ausente.' },
      { status: modoSeguro() ? 500 : 400 },
    );
  }

  let pedido;
  try {
    pedido = criarPedido(sessao.id, itens, endereco);
  } catch (erro) {
    if (erro instanceof ErroPedido) {
      return NextResponse.json({ erro: erro.message }, { status: 400 });
    }
    throw erro;
  }
  const cobranca = abrirCobrancaSimulada(pedido.id, chave);
  return NextResponse.json({ pedido, cobranca }, { status: 201 });
}
