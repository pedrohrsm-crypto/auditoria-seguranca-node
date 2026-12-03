import type { Metadata } from 'next';
import { listarCardapio } from '../../lib/cardapio';
import { formatarCentavos } from '../../lib/formato';

export const metadata: Metadata = { title: 'Cardápio — Entrega Demo' };
// Lê o banco a cada requisição: o build não depende do arquivo SQLite.
export const dynamic = 'force-dynamic';

export default function PaginaCardapio() {
  const restaurantes = listarCardapio();
  return (
    <>
      <h1>Cardápio</h1>
      {restaurantes.map((r) => (
        <section key={r.id} className="cartao" aria-labelledby={`restaurante-${r.id}`}>
          <h2 id={`restaurante-${r.id}`}>{r.nome}</h2>
          <p className="suave">{r.descricao}</p>
          <ul className="lista">
            {r.pratos.map((p) => (
              <li key={p.id}>
                <div>
                  <div>{p.nome}</div>
                  <p className="suave">{p.descricao}</p>
                </div>
                <span className="preco">{formatarCentavos(p.preco_centavos)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
