import { afterEach, describe, expect, it } from 'vitest';
import { modoApp, modoSeguro } from '../lib/modo';

const original = process.env.APP_MODO;

afterEach(() => {
  if (original === undefined) delete process.env.APP_MODO;
  else process.env.APP_MODO = original;
});

describe('modo do app (D-01)', () => {
  it('é seguro por padrão', () => {
    delete process.env.APP_MODO;
    expect(modoApp()).toBe('seguro');
    expect(modoSeguro()).toBe(true);
  });

  it('só entra em vulneravel com o valor exato', () => {
    process.env.APP_MODO = 'vulneravel';
    expect(modoApp()).toBe('vulneravel');
    expect(modoSeguro()).toBe(false);
    process.env.APP_MODO = 'VULNERAVEL';
    expect(modoApp()).toBe('seguro');
  });
});
