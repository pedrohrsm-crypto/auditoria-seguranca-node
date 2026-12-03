import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { podeVerPedido } from '../../../lib/acesso';
import { lerIdPedido, obterPedido } from '../../../lib/pedidos';
import { sessaoDaPagina } from '../../../lib/sessao-pagina';
import { ResumoPedido } from '../../pedido-detalhe';

export const metadata: Metadata = { title: 'Detalhe do pedido — Entrega Demo' };

export default async function PaginaDetalhePedido({ params }: { params: Promise<{ id: string }> }) {
  const sessao = await sessaoDaPagina();
  if (!sessao) redirect('/login');
  const id = lerIdPedido((await params).id);
  const pedido = id === null ? null : obterPedido(id);
  if (!pedido || !podeVerPedido(sessao, pedido)) notFound();

  return (
    <>
      <h1>Pedido nº {pedido.id}</h1>
      <article className="cartao" data-testid="detalhe-pedido">
        <p>
          Cliente: <strong>{pedido.cliente_nome}</strong>
        </p>
        <ResumoPedido pedido={pedido} />
        <p className="suave">
          Pagamentos recebidos: <span data-testid="pagamentos">{pedido.pagamentos}</span>
        </p>
      </article>
      <p>
        <Link href="/pedidos">Voltar para Meus pedidos</Link>
      </p>
    </>
  );
}
