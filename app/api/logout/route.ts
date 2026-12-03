import { NextResponse } from 'next/server';
import { COOKIE_SESSAO, opcoesCookie } from '../../../lib/sessao';

export function POST(): NextResponse {
  const resposta = NextResponse.json({ ok: true });
  resposta.cookies.set(COOKIE_SESSAO, '', opcoesCookie(0));
  return resposta;
}
