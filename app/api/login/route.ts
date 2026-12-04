import { NextResponse } from 'next/server';
import { chavesDoLogin, limiteLogin } from '../../../lib/limite';
import { modoSeguro } from '../../../lib/modo';
import { COOKIE_SESSAO, emitirToken, opcoesCookie, type Sessao } from '../../../lib/sessao';
import { autenticar } from '../../../lib/usuarios';

const TAMANHO_MAXIMO = 200;

/** Login por e-mail e senha. Emite o cookie de sessão. No modo `seguro`, limita as tentativas (F-06). */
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

  if (!modoSeguro()) {
    const sessao = await autenticar(email, senha); // FALHA PLANTADA F-06 — ver docs/falhas/F-06.md
    return sessao ? entrar(sessao) : credenciaisInvalidas();
  }

  // Modo seguro: o limite vem ANTES de conferir a senha, por IP e por e-mail (5 tentativas em 15 min → 429).
  // `tentar` consulta e reserva as duas chaves de uma vez, ANTES do `await`: requisições simultâneas não passam
  // todas pela consulta antes de alguma registrar (corrida).
  const chaves = chavesDoLogin(req, email);
  const tentativa = limiteLogin.tentar([chaves.ip, chaves.email]);
  if (tentativa.bloqueado) {
    return NextResponse.json(
      { erro: 'Muitas tentativas de login. Tente de novo mais tarde.' },
      { status: 429, headers: { 'retry-after': String(tentativa.retryAfterSegundos) } },
    );
  }
  const sessao = await autenticar(email, senha);
  if (!sessao) return credenciaisInvalidas(); // a reserva fica: conta como falha nas duas chaves
  // Login certo não é falha: desfaz só a reserva DESTA tentativa, nas duas chaves. As falhas anteriores do IP e do
  // e-mail continuam na janela (uma conta válida no meio não "limpa" um password spraying).
  limiteLogin.desfazer(chaves.ip, tentativa.instante);
  limiteLogin.desfazer(chaves.email, tentativa.instante);
  return entrar(sessao);
}

/** Mesma resposta para e-mail inexistente e senha errada: não revela quais contas existem. */
function credenciaisInvalidas(): NextResponse {
  return NextResponse.json({ erro: 'E-mail ou senha inválidos.' }, { status: 401 });
}

function entrar(sessao: Sessao): NextResponse {
  const resposta = NextResponse.json({ usuario: { nome: sessao.nome, papel: sessao.papel } });
  resposta.cookies.set(COOKIE_SESSAO, emitirToken(sessao), opcoesCookie());
  return resposta;
}
