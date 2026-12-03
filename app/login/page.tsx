import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { sessaoDaPagina } from '../../lib/sessao-pagina';
import { FormLogin } from './form-login';

export const metadata: Metadata = { title: 'Entrar — Entrega Demo' };

export default async function PaginaLogin() {
  if (await sessaoDaPagina()) redirect('/pedidos');
  return (
    <>
      <h1>Entrar</h1>
      <div className="cartao">
        <FormLogin />
      </div>
      <p className="suave">
        Contas de demonstração (dados fictícios): <code>ana@exemplo.test</code>, <code>bruno@exemplo.test</code>{' '}
        e <code>admin@exemplo.test</code>, todas com a senha <code>senha-demo-123</code>.
      </p>
    </>
  );
}
