import { obterDb } from './db';
import { verificarSenha } from './senha';
import type { Sessao } from './sessao';

type LinhaUsuario = { id: number; nome: string; senha_hash: string; papel: 'cliente' | 'admin' };

// Hash válido de uma senha que ninguém usa: quando o e-mail não existe, a verificação roda mesmo
// assim, para o tempo de resposta não revelar quais e-mails estão cadastrados.
const HASH_FANTASMA =
  'scrypt$00000000000000000000000000000000$' + '0'.repeat(128);

/** Confere e-mail e senha. Devolve a sessão do usuário ou `null`, sem dizer qual dos dois errou. */
export async function autenticar(email: string, senha: string): Promise<Sessao | null> {
  const usuario = obterDb()
    .prepare('SELECT id, nome, senha_hash, papel FROM usuarios WHERE email = ?')
    .get(email.trim().toLowerCase()) as LinhaUsuario | undefined;
  const confere = await verificarSenha(senha, usuario?.senha_hash ?? HASH_FANTASMA);
  if (!usuario || !confere) return null;
  return { id: usuario.id, nome: usuario.nome, papel: usuario.papel };
}
