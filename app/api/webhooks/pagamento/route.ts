import { NextResponse } from 'next/server';
import { modoSeguro } from '../../../../lib/modo';
import { confirmarPagamento } from '../../../../lib/pagamentos';
import { CABECALHO_ASSINATURA, conferirAssinatura, segredoWebhook } from '../../../../lib/webhook';

const TAMANHO_MAXIMO = 10_000;

type Evento = { evento_id: string; pedido_id: number; status: 'pago' };

function lerEvento(corpo: unknown): Evento | null {
  const { evento_id, pedido_id, status } = (corpo ?? {}) as Record<string, unknown>;
  if (typeof evento_id !== 'string' || evento_id.length === 0 || evento_id.length > 100) return null;
  if (typeof pedido_id !== 'number' || !Number.isSafeInteger(pedido_id) || pedido_id <= 0) return null;
  if (status !== 'pago') return null;
  return { evento_id, pedido_id, status };
}

/**
 * Webhook do provedor de pagamento (simulado): `{ evento_id, pedido_id, status: "pago" }` marca o pedido
 * como pago e registra o pagamento. No modo `seguro`, só aceita corpo com `x-assinatura` válida (`lib/webhook.ts`),
 * conferida antes do `JSON.parse`; o mesmo `evento_id` só tem efeito uma vez (`lib/pagamentos.ts`).
 */
export async function POST(req: Request): Promise<NextResponse> {
  const corpoBruto = await req.text();
  if (corpoBruto.length > TAMANHO_MAXIMO) {
    return NextResponse.json({ erro: 'Corpo grande demais.' }, { status: 413 });
  }
  if (modoSeguro()) {
    const segredo = segredoWebhook();
    if (!segredo) {
      return NextResponse.json({ erro: 'Webhook sem WEBHOOK_SEGREDO configurado.' }, { status: 500 });
    }
    const assinatura = conferirAssinatura(corpoBruto, req.headers.get(CABECALHO_ASSINATURA), segredo);
    if (!assinatura.ok) {
      return NextResponse.json({ erro: 'Assinatura do webhook ausente ou inválida.' }, { status: 401 });
    }
  } // FALHA PLANTADA F-04 — ver docs/falhas/F-04.md (modo vulneravel: segue sem conferir assinatura)
  let corpo: unknown;
  try {
    corpo = JSON.parse(corpoBruto);
  } catch {
    return NextResponse.json({ erro: 'Corpo da requisição inválido.' }, { status: 400 });
  }
  const evento = lerEvento(corpo);
  if (!evento) {
    return NextResponse.json(
      { erro: 'Evento inválido: esperado { evento_id, pedido_id, status: "pago" }.' },
      { status: 400 },
    );
  }

  const resultado = confirmarPagamento(evento.evento_id, evento.pedido_id);
  if (resultado === 'pedido_inexistente') {
    return NextResponse.json({ erro: 'Pedido não encontrado.' }, { status: 404 });
  }
  if (resultado === 'pedido_cancelado') {
    return NextResponse.json({ erro: 'Pedido cancelado não recebe pagamento.' }, { status: 409 });
  }
  if (resultado === 'evento_repetido') {
    return NextResponse.json({ recebido: true, repetido: true });
  }
  return NextResponse.json({ recebido: true, pedido: { id: evento.pedido_id, status: 'pago' } });
}
