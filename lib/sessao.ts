import jwt from 'jsonwebtoken'; // 9.x desde a correção da F-07 (docs/falhas/F-07.md); a 8.5.1 vive em estado/v0.1-vulneravel

export const COOKIE_SESSAO = 'sessao';
const DURACAO_SEGUNDOS = 8 * 60 * 60;
/** Só para dev e teste locais, quando `SESSAO_SEGREDO` não foi definido. Em produção é obrigatório. */
const SEGREDO_DEV = 'demo_falso_somente_dev_local';

export type Sessao = { id: number; nome: string; papel: 'cliente' | 'admin' };

function segredo(): string {
  const valor = process.env.SESSAO_SEGREDO;
  if (valor) return valor;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSAO_SEGREDO não definido. Veja o .env.example.');
  }
  return SEGREDO_DEV;
}

/** Emite o JWT HS256 da sessão. */
export function emitirToken(sessao: Sessao): string {
  return jwt.sign({ nome: sessao.nome, papel: sessao.papel }, segredo(), {
    algorithm: 'HS256',
    subject: String(sessao.id),
    expiresIn: DURACAO_SEGUNDOS,
  });
}

/** Valida o token (assinatura HS256 e validade) e devolve a sessão, ou `null` se inválido. */
export function lerToken(token: string | undefined): Sessao | null {
  if (!token) return null;
  let carga: string | jwt.JwtPayload;
  try {
    carga = jwt.verify(token, segredo(), { algorithms: ['HS256'] });
  } catch {
    // Token ausente, adulterado ou expirado: tratado como "sem sessão".
    return null;
  }
  if (typeof carga === 'string') return null;
  const id = Number(carga.sub);
  const { nome, papel } = carga as { nome?: unknown; papel?: unknown };
  if (!Number.isInteger(id) || id <= 0 || typeof nome !== 'string') return null;
  if (papel !== 'cliente' && papel !== 'admin') return null;
  return { id, nome, papel };
}

/** Lê o valor de um cookie do cabeçalho `cookie`. */
export function lerCookie(cabecalho: string | null, nome: string): string | undefined {
  if (!cabecalho) return undefined;
  for (const parte of cabecalho.split(';')) {
    const i = parte.indexOf('=');
    if (i === -1) continue;
    if (parte.slice(0, i).trim() === nome) {
      const valor = parte.slice(i + 1).trim();
      try {
        return decodeURIComponent(valor);
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

/** Sessão da requisição, lida do cabeçalho `cookie` (testável chamando o handler direto). */
export function sessaoDaRequisicao(req: Request): Sessao | null {
  return lerToken(lerCookie(req.headers.get('cookie'), COOKIE_SESSAO));
}

/** Atributos do cookie de sessão: `httpOnly`, `sameSite=lax`, `secure` em produção. */
export function opcoesCookie(maxAge: number = DURACAO_SEGUNDOS) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}
