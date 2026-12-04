import Link from 'next/link';

/**
 * Pedido inexistente ou de outro cliente (modo seguro, F-01): a mesma tela nos dois casos, para não revelar
 * que o pedido existe.
 */
export default function PedidoNaoEncontrado() {
  return (
    <>
      <h1>Pedido não encontrado</h1>
      <p>Confira o número do pedido ou volte para a sua lista.</p>
      <p>
        <Link href="/pedidos">Voltar para Meus pedidos</Link>
      </p>
    </>
  );
}
