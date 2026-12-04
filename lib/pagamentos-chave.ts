import 'server-only';
import { modoSeguro } from './modo';

/**
 * De onde vem a chave do provedor de pagamentos (simulado) que "assina" a abertura da cobrança (F-03).
 *
 * - Modo `seguro`: só do servidor, em `PAGAMENTOS_CHAVE` (sem `NEXT_PUBLIC_`, então o build nunca a copia para o
 *   navegador). O cabeçalho mandado pelo navegador é ignorado. Sem a variável, devolve `null` (falha fechada).
 * - Modo `vulneravel`: do cabeçalho `x-pagamentos-chave`, que o navegador manda com a chave lida de
 *   `NEXT_PUBLIC_PAGAMENTOS_CHAVE` (`app/checkout/form-checkout.tsx:9`, a linha marcada da F-03).
 *
 * `server-only`: importar este módulo de um componente cliente quebra o build.
 */
export function chaveDaCobranca(req: Request): string | null {
  if (modoSeguro()) return process.env.PAGAMENTOS_CHAVE || null;
  return req.headers.get('x-pagamentos-chave') || null;
}
