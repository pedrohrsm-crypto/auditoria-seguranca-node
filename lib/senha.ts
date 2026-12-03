import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

/** Tamanho mínimo de senha (SEG-C-12). */
export const SENHA_MINIMO = 8;

const TAMANHO_SAL = 16;
const TAMANHO_HASH = 64;

function derivar(senha: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(senha, sal, TAMANHO_HASH, (erro, chave) => {
      if (erro) reject(erro);
      else resolve(chave);
    });
  });
}

/** Gera o hash no formato `scrypt$<sal hex>$<hash hex>`, com sal aleatório por senha. */
export async function gerarHashSenha(senha: string): Promise<string> {
  if (senha.length < SENHA_MINIMO) {
    throw new Error(`A senha precisa ter ao menos ${SENHA_MINIMO} caracteres.`);
  }
  const sal = randomBytes(TAMANHO_SAL);
  const hash = await derivar(senha, sal);
  return `scrypt$${sal.toString('hex')}$${hash.toString('hex')}`;
}

/** Confere a senha contra o hash guardado, em tempo constante. Hash malformado devolve `false`. */
export async function verificarSenha(senha: string, guardado: string): Promise<boolean> {
  const partes = guardado.split('$');
  if (partes.length !== 3 || partes[0] !== 'scrypt') return false;
  const sal = Buffer.from(partes[1] ?? '', 'hex');
  const esperado = Buffer.from(partes[2] ?? '', 'hex');
  if (sal.length !== TAMANHO_SAL || esperado.length !== TAMANHO_HASH) return false;
  const calculado = await derivar(senha, sal);
  return timingSafeEqual(calculado, esperado);
}
