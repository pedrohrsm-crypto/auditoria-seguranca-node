// Limitador de tentativas (correção da F-06): janela deslizante com relógio injetado.
import { describe, expect, it } from 'vitest';
import { chavesDoLogin, criarLimitador } from '../lib/limite';

const MINUTO = 60_000;

function comRelogio(maximo = 5, janelaMs = 15 * MINUTO, maxChaves?: number) {
  let agora = 1_000_000;
  const limitador = criarLimitador({ maximo, janelaMs, maxChaves, agora: () => agora });
  return { limitador, avancar: (ms: number) => (agora += ms) };
}

describe('criarLimitador', () => {
  it('bloqueia na 5ª falha dentro da janela e informa os segundos restantes', () => {
    const { limitador, avancar } = comRelogio();
    for (let i = 0; i < 4; i += 1) {
      limitador.registrarFalha('k');
      avancar(MINUTO);
    }
    expect(limitador.consultar('k')).toEqual({ bloqueado: false });
    limitador.registrarFalha('k');
    // A 1ª falha foi há 4 min: faltam 11 min (660 s) para ela sair da janela de 15 min.
    expect(limitador.consultar('k')).toEqual({ bloqueado: true, retryAfterSegundos: 660 });
  });

  it('a janela desliza: quando a falha mais antiga sai, libera uma tentativa', () => {
    const { limitador, avancar } = comRelogio();
    for (let i = 0; i < 5; i += 1) {
      limitador.registrarFalha('k');
      avancar(MINUTO);
    }
    expect(limitador.consultar('k').bloqueado).toBe(true);
    avancar(10 * MINUTO); // agora a 1ª falha tem exatamente 15 min: fora da janela
    expect(limitador.consultar('k')).toEqual({ bloqueado: false });
    limitador.registrarFalha('k');
    expect(limitador.consultar('k').bloqueado).toBe(true);
  });

  it('chaves são independentes', () => {
    const { limitador } = comRelogio(2);
    limitador.registrarFalha('a');
    limitador.registrarFalha('a');
    limitador.registrarFalha('b');
    expect(limitador.consultar('a').bloqueado).toBe(true);
    expect(limitador.consultar('b').bloqueado).toBe(false);
  });

  it('tentar reserva em todas as chaves de uma vez; se uma está bloqueada, recusa sem reservar nas outras', () => {
    const { limitador } = comRelogio(2);
    expect(limitador.tentar(['ip', 'email']).bloqueado).toBe(false);
    expect(limitador.tentar(['ip', 'email']).bloqueado).toBe(false);
    expect(limitador.tentar(['ip', 'email']).bloqueado).toBe(true);
    // 'ip' bloqueado: a tentativa com outro e-mail é recusada e não gasta a cota de 'outro-email'.
    expect(limitador.tentar(['ip', 'outro-email']).bloqueado).toBe(true);
    expect(limitador.tentar(['outro-ip', 'outro-email']).bloqueado).toBe(false);
    expect(limitador.tentar(['outro-ip', 'outro-email']).bloqueado).toBe(false);
  });

  it('desfazer retira só a reserva indicada, só naquela chave', () => {
    const { limitador, avancar } = comRelogio(2);
    limitador.tentar(['ip', 'email']);
    avancar(1000);
    const segunda = limitador.tentar(['ip', 'email']);
    expect(segunda.bloqueado).toBe(false);
    if (!segunda.bloqueado) limitador.desfazer('email', segunda.instante);
    expect(limitador.consultar('email').bloqueado).toBe(false);
    expect(limitador.consultar('ip').bloqueado).toBe(true);
  });

  it('Retry-After nunca é zero (arredonda para cima, mínimo 1 s)', () => {
    const { limitador, avancar } = comRelogio(1, 1000);
    limitador.registrarFalha('k');
    avancar(999);
    expect(limitador.consultar('k')).toEqual({ bloqueado: true, retryAfterSegundos: 1 });
  });

  it('cheio (maxChaves), uma inundação de chaves novas nunca apaga uma chave bloqueada', () => {
    const { limitador } = comRelogio(2, 15 * MINUTO, 3);
    limitador.registrarFalha('alvo');
    limitador.registrarFalha('alvo');
    expect(limitador.consultar('alvo').bloqueado).toBe(true);
    for (let i = 0; i < 50; i += 1) limitador.registrarFalha(`inundacao-${i}`);
    expect(limitador.consultar('alvo').bloqueado).toBe(true);
  });

  it('cheio, primeiro descarta as chaves fora da janela', () => {
    const { limitador, avancar } = comRelogio(1, 15 * MINUTO, 2);
    limitador.registrarFalha('velha');
    avancar(16 * MINUTO); // 'velha' saiu da janela
    limitador.registrarFalha('alvo');
    limitador.registrarFalha('nova');
    expect(limitador.consultar('alvo').bloqueado).toBe(true);
    expect(limitador.consultar('nova').bloqueado).toBe(true);
  });
});

describe('chavesDoLogin', () => {
  it('usa o 1º IP de x-forwarded-for e o e-mail normalizado', () => {
    const req = new Request('http://127.0.0.1/api/login', { headers: { 'x-forwarded-for': ' 203.0.113.5 , 10.0.0.1' } });
    expect(chavesDoLogin(req, '  Ana@Exemplo.TEST ')).toEqual({ ip: 'ip:203.0.113.5', email: 'email:ana@exemplo.test' });
  });

  it('sem x-forwarded-for, agrupa em "desconhecido" (o limite por e-mail continua valendo)', () => {
    const req = new Request('http://127.0.0.1/api/login');
    expect(chavesDoLogin(req, 'ana@exemplo.test').ip).toBe('ip:desconhecido');
  });
});
