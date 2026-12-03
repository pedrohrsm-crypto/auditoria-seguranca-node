import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { formatarCentavos, formatarData, ROTULO_STATUS } from '../../lib/formato';
import { listarPedidosDoUsuario } from '../../lib/pedidos';
import { sessaoDaPagina } from '../../lib/sessao-pagina';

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
          <p className={`status status-${pedido.status}`}>{ROTULO_STATUS[pedido.status]}</p>
          <p className="suave">
            {formatarData(pedido.criado_em)} · {pedido.endereco}
          </p>
          <ul className="lista">
            {pedido.itens.map((item, i) => (
              <li key={i}>
                <span>
                  {item.quantidade}× {item.prato}
                </span>
                <span className="preco">{formatarCentavos(item.quantidade * item.preco_unitario_centavos)}</span>
              </li>
            ))}
            <li>
              <strong>Total</strong>
              <span className="preco">{formatarCentavos(pedido.total_centavos)}</span>
            </li>
          </ul>
        </article>
      ))}
    </>
  );
}
