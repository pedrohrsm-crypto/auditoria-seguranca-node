import { describe, expect, it } from 'vitest';
import { ehAdmin } from '../lib/acesso';
import { ADMIN, ANA } from './seguranca/apoio';

describe('ehAdmin (regra do papel, em lib/acesso.ts)', () => {
  it('só o papel admin é administrador; sem sessão também não', () => {
    expect(ehAdmin(ADMIN)).toBe(true);
    expect(ehAdmin(ANA)).toBe(false);
    expect(ehAdmin(null)).toBe(false);
  });
});
