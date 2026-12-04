import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ehAdmin } from '../lib/acesso';
import { modoApp } from '../lib/modo';
import { sessaoDaPagina } from '../lib/sessao-pagina';
import { BotaoSair } from './botao-sair';
import './globals.css';

export const metadata: Metadata = {
  title: 'Entrega Demo — app de estudo',
  description: 'App de delivery fictício com falhas de segurança intencionais, só para estudo local.',
  robots: { index: false, follow: false },
};

export default async function LayoutRaiz({ children }: { children: ReactNode }) {
  const sessao = await sessaoDaPagina();
  return (
    <html lang="pt-BR">
      <body>
        <p className="faixa-estudo" role="note" data-testid="faixa-estudo">
          App de estudo — falhas intencionais · modo: {modoApp()}
        </p>
        <header className="topo">
          <div className="topo-interno">
            <Link href="/cardapio" className="marca">
              Entrega Demo
            </Link>
            <nav className="menu" aria-label="Principal">
              <Link href="/cardapio">Cardápio</Link>
              <Link href="/checkout">Fazer pedido</Link>
              <Link href="/pedidos">Meus pedidos</Link>
              {ehAdmin(sessao) ? <Link href="/admin">Administração</Link> : null}
              {sessao ? (
                <>
                  <span className="usuario">{sessao.nome}</span>
                  <BotaoSair />
                </>
              ) : (
                <Link href="/login">Entrar</Link>
              )}
            </nav>
          </div>
        </header>
        <main className="conteudo">{children}</main>
      </body>
    </html>
  );
}
