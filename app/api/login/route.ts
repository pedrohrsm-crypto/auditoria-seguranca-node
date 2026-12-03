import { NextResponse } from 'next/server';
import { COOKIE_SESSAO, emitirToken, opcoesCookie } from '../../../lib/sessao';
import { autenticar } from '../../../lib/usuarios';

const TAMANHO_MAXIMO = 200;

// Sem limite de tentativas, de propósito: será documentado como F-06 pela frente `falhas-plantadas`.
export async function POST(req: Request): Promise<NextResponse> {
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: 'Corpo da requisição inválido.' }, { status: 400 });
  }
  const { email, senha } = (corpo ?? {}) as { email?: unknown; senha?: unknown };
  if (
    typeof email !== 'string' ||
    typeof senha !== 'string' ||
    email.length === 0 ||
    senha.length === 0 ||
    email.length > TAMANHO_MAXIMO ||
    senha.length > TAMANHO_MAXIMO
  ) {
    return NextResponse.json({ erro: 'Informe e-mail e senha.' }, { status: 400 });
  }

  const sessao = await autenticar(email, senha);
  if (!sessao) {
    return NextResponse.json({ erro: 'E-mail ou senha inválidos.' }, { status: 401 });
  }

  const resposta = NextResponse.json({ usuario: { nome: sessao.nome, papel: sessao.papel } });
  resposta.cookies.set(COOKIE_SESSAO, emitirToken(sessao), opcoesCookie());
  return resposta;
}
