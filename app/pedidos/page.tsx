import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { listarPedidosDoUsuario } from '../../lib/pedidos';
import { sessaoDaPagina } from '../../lib/sessao-pagina';
import { ResumoPedido } from '../pedido-detalhe';

export const metadata: Metadata = { title: 'Meus pedidos — Entrega Demo' };

export default async function PaginaPedidos() {
  const sessao = await sessaoDaPagina();
  if (!sessao) redirect('/login');
  const pedidos = listarPedidosDoUsuario(sessao.id);

  return (
    <>
      <h1>Meus pedidos</h1>
      {pedidos.length === 0 ? <p>Você ainda não fez pedidos.</p> : null}
      {pedidos.map((pedido) => (
        <article key={pedido.id} className="cartao" data-testid="pedido">
          <h2>Pedido nº {pedido.id}</h2>
          <ResumoPedido pedido={pedido} />
          <p>
            <Link href={`/pedidos/${pedido.id}`}>Ver detalhes do pedido nº {pedido.id}</Link>
          </p>
        </article>
      ))}
    </>
  );
}
