// Prova da F-03 ("chave" de pagamento no bundle do navegador) — ver docs/falhas/F-03.md
//
// Onde o teste procura: no BUNDLE de `<distDir>/static`, gerado por um `next build` feito aqui mesmo. Tudo o que
// está em `static` é servido em `/_next/static/...` a qualquer visitante, sem login. O valor usado é uma
// marca aleatória `demo_falso_pk_teste_<hex>` passada só por variável de ambiente ao build: se ela aparece
// no JS público, foi o build que a copiou do ambiente para o navegador.
//
// Cada build de teste vai para a própria pasta (`.next-teste/<modo>`, via `NEXT_DIST_DIR_TESTE` no
// `next.config.ts`), para não deixar em `.next/` um build com a marca (herdado da revisão do PR #15).
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as criarPedido } from '../../app/api/pedidos/route';
import { obterDb } from '../../lib/db';
import { modoSeguro } from '../../lib/modo';
import { prepararBancoTemporario } from '../banco-temporario';
import { ANA, cookieDe, ligarModoSeguro } from './apoio';

const MARCA = `demo_falso_pk_teste_${randomBytes(8).toString('hex')}`;
const RAIZ = process.cwd();
const NEXT_BIN = path.join(RAIZ, 'node_modules', 'next', 'dist', 'bin', 'next');
const DIST_VULNERAVEL = path.join('.next-teste', 'vulneravel');
const PASTA_PUBLICA = path.join(RAIZ, DIST_VULNERAVEL, 'static');

function arquivosDe(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => {
    const caminho = path.join(pasta, entrada.name);
    return entrada.isDirectory() ? arquivosDe(caminho) : [caminho];
  });
}

/** Roda `next build` com o ambiente dado, gravando em `distDir` (relativo à raiz). */
function construir(distDir: string, extra: Record<string, string>): void {
  // O Vitest define NODE_ENV=test; o build de produção precisa de NODE_ENV=production.
  const ambiente: NodeJS.ProcessEnv = {
    ...process.env,
    NODE_ENV: 'production',
    NEXT_TELEMETRY_DISABLED: '1',
    NEXT_DIST_DIR_TESTE: distDir,
    ...extra,
  };
  execFileSync(process.execPath, [NEXT_BIN, 'build'], { cwd: RAIZ, env: ambiente, stdio: 'pipe' });
}

beforeAll(() => {
  construir(DIST_VULNERAVEL, { APP_MODO: 'vulneravel', NEXT_PUBLIC_PAGAMENTOS_CHAVE: MARCA });
}, 300_000);

describe('F-03 — modo vulneravel: a falha existe', () => {
  it('a chave de pagamentos lida de NEXT_PUBLIC_PAGAMENTOS_CHAVE aparece no JS público de .next/static', () => {
    const comMarca = arquivosDe(PASTA_PUBLICA)
      .filter((arquivo) => arquivo.endsWith('.js'))
      .filter((arquivo) => readFileSync(arquivo, 'utf8').includes(MARCA))
      .map((arquivo) => path.relative(RAIZ, arquivo));
    expect(comMarca.length).toBeGreaterThan(0);
  });
});

describe('F-03 — modo seguro: a falha é bloqueada', () => {
  // Duas marcas: a da variável pública (alguém a definiu mesmo assim) e a da chave de servidor `PAGAMENTOS_CHAVE`.
  const MARCA_PUBLICA = `demo_falso_pk_teste_pub_${randomBytes(8).toString('hex')}`;
  const MARCA_SERVIDOR = `demo_falso_pk_teste_srv_${randomBytes(8).toString('hex')}`;
  const DIST_SEGURO = path.join('.next-teste', 'seguro');
  const SEGREDO_SESSAO = 'demo_falso_somente_teste';

  let voltarAoVulneravel: () => void;
  let limparBanco: () => void;
  let servidor: ChildProcess | undefined;
  let base = '';

  function portaLivre(): Promise<number> {
    return new Promise((resolver, rejeitar) => {
      const sonda = createServer();
      sonda.once('error', rejeitar);
      sonda.listen(0, '127.0.0.1', () => {
        const endereco = sonda.address();
        const porta = typeof endereco === 'object' && endereco ? endereco.port : 0;
        sonda.close(() => resolver(porta));
      });
    });
  }

  async function esperarServidor(url: string, prazoMs: number): Promise<void> {
    const limite = Date.now() + prazoMs;
    let ultimoErro: unknown;
    while (Date.now() < limite) {
      try {
        const resposta = await fetch(url);
        if (resposta.ok) return;
        ultimoErro = new Error(`status ${resposta.status}`);
      } catch (erro) {
        ultimoErro = erro;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error(`O servidor de teste não respondeu em ${prazoMs} ms: ${String(ultimoErro)}`);
  }

  function contemMarca(texto: string): boolean {
    return texto.includes(MARCA_PUBLICA) || texto.includes(MARCA_SERVIDOR);
  }

  beforeAll(async () => {
    voltarAoVulneravel = ligarModoSeguro();
    construir(DIST_SEGURO, {
      APP_MODO: 'seguro',
      NEXT_PUBLIC_PAGAMENTOS_CHAVE: MARCA_PUBLICA,
      PAGAMENTOS_CHAVE: MARCA_SERVIDOR,
    });
    limparBanco = await prepararBancoTemporario();
    const porta = await portaLivre();
    base = `http://127.0.0.1:${porta}`;
    servidor = spawn(process.execPath, [NEXT_BIN, 'start', '--hostname', '127.0.0.1', '--port', String(porta)], {
      cwd: RAIZ,
      env: {
        ...process.env,
        NODE_ENV: 'production',
        NEXT_TELEMETRY_DISABLED: '1',
        NEXT_DIST_DIR_TESTE: DIST_SEGURO,
        APP_MODO: 'seguro',
        DB_ARQUIVO: process.env.DB_ARQUIVO,
        SESSAO_SEGREDO: SEGREDO_SESSAO,
        NEXT_PUBLIC_PAGAMENTOS_CHAVE: MARCA_PUBLICA,
        PAGAMENTOS_CHAVE: MARCA_SERVIDOR,
      },
      stdio: 'ignore',
    });
    await esperarServidor(`${base}/login`, 60_000);
  }, 300_000);

  afterAll(async () => {
    // Espera o `next start` sair antes de apagar o banco: no Windows o arquivo aberto pelo filho fica travado (EBUSY).
    if (servidor && servidor.exitCode === null && servidor.signalCode === null) {
      const saiu = new Promise<void>((resolver) => servidor?.once('exit', () => resolver()));
      servidor.kill();
      await saiu;
    }
    limparBanco();
    voltarAoVulneravel();
  });

  it('roda no modo seguro', () => {
    expect(modoSeguro()).toBe(true);
  });

  it('nenhum arquivo público do build (`static`) contém a chave, nem a pública nem a de servidor', () => {
    const arquivos = arquivosDe(path.join(RAIZ, DIST_SEGURO, 'static'));
    expect(arquivos.filter((a) => a.endsWith('.js')).length).toBeGreaterThan(0);
    const comMarca = arquivos
      .filter((arquivo) => contemMarca(readFileSync(arquivo, 'utf8')))
      .map((arquivo) => path.relative(RAIZ, arquivo));
    expect(comMarca).toEqual([]);
  });

  it('o HTML entregue em /checkout e cada JS que ele carrega não contêm a chave', async () => {
    const resposta = await fetch(`${base}/checkout`, { headers: { cookie: cookieDe(ANA) } });
    expect(resposta.status).toBe(200);
    const html = await resposta.text();
    expect(html).toContain('Finalizar pedido');
    expect(contemMarca(html)).toBe(false);

    const scripts = [...new Set(html.match(/\/_next\/static\/[^"'\s]+\.js/g) ?? [])];
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      const js = await fetch(`${base}${script}`);
      expect(js.status).toBe(200);
      expect(contemMarca(await js.text())).toBe(false);
    }
  });

  it('o checkout funciona sem o navegador mandar chave: o servidor "assina" com PAGAMENTOS_CHAVE (201)', async () => {
    const resposta = await fetch(`${base}/api/pedidos`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: cookieDe(ANA) },
      body: JSON.stringify({ itens: [{ prato_id: 1, quantidade: 1 }], endereco: 'Rua Exemplo, 300 — Bairro Demo' }),
    });
    expect(resposta.status).toBe(201);
    const corpo = (await resposta.json()) as { pedido: { id: number }; cobranca: { referencia: string } };
    expect(corpo.cobranca.referencia).toBe(`sim_${corpo.pedido.id}`);
    expect(contemMarca(JSON.stringify(corpo))).toBe(false);
  });

  it('sem PAGAMENTOS_CHAVE no servidor, recusa (500) sem gravar pedido, mesmo com a chave vinda do navegador', async () => {
    // Handler chamado neste processo, que nunca recebeu PAGAMENTOS_CHAVE (a marca só foi ao `next start` filho).
    expect(process.env.PAGAMENTOS_CHAVE).toBeUndefined();
    const contar = () => (obterDb().prepare('SELECT COUNT(*) AS n FROM pedidos').get() as { n: number }).n;
    const antes = contar();
    const resposta = await criarPedido(
      new Request('http://127.0.0.1/api/pedidos', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: cookieDe(ANA), 'x-pagamentos-chave': MARCA_PUBLICA },
        body: JSON.stringify({ itens: [{ prato_id: 1, quantidade: 1 }], endereco: 'Rua Exemplo, 300 — Bairro Demo' }),
      }),
    );
    expect(resposta.status).toBe(500);
    expect(contar()).toBe(antes);
  });
});
