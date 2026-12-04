import { NextResponse } from 'next/server';
import { buscarPratos } from '../../../lib/cardapio';

const TAMANHO_MAXIMO = 200;

/** Busca pública do cardápio: `GET /api/pratos?busca=texto`. Sem `busca`, devolve todos os pratos. */
export function GET(req: Request): NextResponse {
  const busca = new URL(req.url).searchParams.get('busca') ?? '';
  if (busca.length > TAMANHO_MAXIMO) {
    return NextResponse.json({ erro: `A busca aceita até ${TAMANHO_MAXIMO} caracteres.` }, { status: 400 });
  }
  return NextResponse.json({ pratos: buscarPratos(busca) });
}
