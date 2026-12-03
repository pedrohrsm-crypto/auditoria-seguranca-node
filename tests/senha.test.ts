import { describe, expect, it } from 'vitest';
import { gerarHashSenha, verificarSenha } from '../lib/senha';

describe('senha (scrypt + sal)', () => {
  it('gera hash no formato scrypt$sal$hash e nunca guarda a senha em claro', async () => {
    const hash = await gerarHashSenha('senha-demo-123');
    expect(hash).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(hash).not.toContain('senha-demo-123');
  });

  it('usa sal aleatório: a mesma senha gera hashes diferentes', async () => {
    const [a, b] = await Promise.all([gerarHashSenha('senha-demo-123'), gerarHashSenha('senha-demo-123')]);
    expect(a).not.toBe(b);
  });

  it('aceita a senha certa e recusa a errada', async () => {
    const hash = await gerarHashSenha('senha-demo-123');
    expect(await verificarSenha('senha-demo-123', hash)).toBe(true);
    expect(await verificarSenha('senha-demo-124', hash)).toBe(false);
    expect(await verificarSenha('', hash)).toBe(false);
  });

  it('recusa hash malformado sem lançar erro', async () => {
    expect(await verificarSenha('qualquer', 'texto-qualquer')).toBe(false);
    expect(await verificarSenha('qualquer', 'scrypt$zz$zz')).toBe(false);
  });

  it('exige tamanho mínimo de senha', async () => {
    await expect(gerarHashSenha('curta')).rejects.toThrow(/ao menos 8/);
  });
});
