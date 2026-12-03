import { cookies } from 'next/headers';
import { COOKIE_SESSAO, lerToken, type Sessao } from './sessao';

/** Sessão para Server Components (páginas e layout). As rotas de API usam `sessaoDaRequisicao`. */
export async function sessaoDaPagina(): Promise<Sessao | null> {
  const jar = await cookies();
  return lerToken(jar.get(COOKIE_SESSAO)?.value);
}
