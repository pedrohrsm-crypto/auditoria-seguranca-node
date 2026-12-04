import type { Metadata } from 'next';
import { buscarPratos, listarCardapio } from '../../lib/cardapio';
import { formatarCentavos } from '../../lib/formato';

export const metadata: Metadata = { title: 'Cardápio — Entrega Demo' };
// Lê o banco a cada requisição: o build não depende do arquivo SQLite.
export const dynamic = 'force-dynamic';

const TAMANHO_MAXIMO = 200;

function FormBusca({ busca }: { busca: string }) {
  return (
    <form className="busca" action="/cardapio" method="get" role="search">
      <label htmlFor="busca">Buscar prato</label>
      <div className="busca-linha">
        <input id="busca" name="busca" type="search" defaultValue={busca} maxLength={TAMANHO_MAXIMO} />
        <button type="submit" className="botao">
          Buscar
        </button>
      </div>
    </form>
  );
}

function ResultadoBusca({ busca }: { busca: string }) {
  const pratos = buscarPratos(busca);
  return (
    <section className="cartao" aria-labelledby="titulo-resultado">
      <h2 id="titulo-resultado">Resultado da busca</h2>
      {pratos.length === 0 ? <p>Nenhum prato encontrado.</p> : null}
      <ul className="lista" data-testid="resultado-busca">
        {pratos.map((p) => (
          <li key={`${p.restaurante_id}-${p.id}`}>
            <div>
              <div>{p.nome}</div>
              <p className="suave">{p.descricao}</p>
            </div>
            <span className="preco">{formatarCentavos(p.preco_centavos)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function PaginaCardapio({ searchParams }: { searchParams: Promise<{ busca?: string | string[] }> }) {
  const valor = (await searchParams).busca;
  const busca = (typeof valor === 'string' ? valor : '').slice(0, TAMANHO_MAXIMO).trim();

  if (busca) {
    return (
      <>
        <h1>Cardápio</h1>
        <FormBusca busca={busca} />
        <ResultadoBusca busca={busca} />
      </>
    );
  }

  const restaurantes = listarCardapio();
  return (
    <>
      <h1>Cardápio</h1>
      <FormBusca busca="" />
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
