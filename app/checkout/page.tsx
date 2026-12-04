import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { listarCardapio } from '../../lib/cardapio';
import { sessaoDaPagina } from '../../lib/sessao-pagina';
import { FormCheckout, type PratoCheckout } from './form-checkout';

export const metadata: Metadata = { title: 'Fazer pedido — Entrega Demo' };

export default async function PaginaCheckout() {
  const sessao = await sessaoDaPagina();
  if (!sessao) redirect('/login');
  const pratos: PratoCheckout[] = listarCardapio().flatMap((r) =>
    r.pratos.map((p) => ({ id: p.id, nome: p.nome, restaurante: r.nome, preco_centavos: p.preco_centavos })),
  );

  return (
    <>
      <h1>Fazer pedido</h1>
      <div className="cartao">
        <FormCheckout pratos={pratos} />
      </div>
    </>
  );
}
