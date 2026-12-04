import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { podeAdministrar } from '../../lib/acesso';
import { listarTodosPedidos } from '../../lib/pedidos';
import { sessaoDaPagina } from '../../lib/sessao-pagina';
import { ResumoPedido } from '../pedido-detalhe';
import { BotaoCancelar } from './botao-cancelar';

export const metadata: Metadata = { title: 'Administração — Entrega Demo' };

export default async function PaginaAdmin() {
  const sessao = await sessaoDaPagina();
  if (!sessao) redirect('/login');
  // Cliente sem o papel admin volta para a própria lista (modo seguro, F-02); a regra é de `podeAdministrar`.
  if (!podeAdministrar(sessao)) redirect('/pedidos');
  const pedidos = listarTodosPedidos();

  return (
    <>
      <h1>Administração: todos os pedidos</h1>
      {pedidos.length === 0 ? <p>Nenhum pedido ainda.</p> : null}
      {pedidos.map((pedido) => (
        <article key={pedido.id} className="cartao" data-testid="pedido-admin">
          <h2>Pedido nº {pedido.id}</h2>
          <p className="suave">
            {pedido.cliente_nome} · {pedido.cliente_email}
          </p>
          <ResumoPedido pedido={pedido} />
          {pedido.status === 'cancelado' ? null : <BotaoCancelar pedidoId={pedido.id} />}
        </article>
      ))}
    </>
  );
}
