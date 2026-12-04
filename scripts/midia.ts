/**
 * Mídia do README: `npm run midia` (reexecutável).
 *
 * Sobe o app duas vezes (primeiro `APP_MODO=vulneravel`, depois `seguro`), num banco próprio
 * (`dados/midia.db`, recriado a cada rodada), e com o Playwright:
 *   1. tira os prints em `docs/midia/` em 2× — celular (360 px) e desktop (1280 px);
 *   2. grava um vídeo curto da exploração da F-01 (Ana lê o pedido 3 do Bruno) em cada modo;
 *   3. converte os vídeos em `docs/midia/demo.gif` com o `ffmpeg` (paleta própria, 8 quadros/s,
 *      640 px de largura; o limite do brief é 5 MB e o script falha se passar).
 *
 * Requisitos: `npm ci`, o Chromium do Playwright e o `ffmpeg` no PATH. Só dados fictícios (`@exemplo.test`),
 * segredos `demo_falso_...`, só em 127.0.0.1.
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, type Browser, type Page } from '@playwright/test';

const RAIZ = process.cwd();
const SAIDA = path.join(RAIZ, 'docs', 'midia');
const PORTA = 3300;
const BASE = `http://127.0.0.1:${PORTA}`;
const SENHA_DEMO = 'senha-demo-123';
const LIMITE_GIF = 5 * 1024 * 1024;

const CELULAR = { width: 360, height: 740 };
const DESKTOP = { width: 1280, height: 800 };
const VIDEO = { width: 800, height: 500 };

/** Esconde o selo do `next dev` (não faz parte do app) nos prints e no vídeo. */
const ESCONDER_SELO = `nextjs-portal, [data-nextjs-dev-tools-button] { display: none !important; }`;
async function novoContexto(browser: Browser, opcoes: Parameters<Browser['newContext']>[0]) {
  const ctx = await browser.newContext(opcoes);
  await ctx.addInitScript((css: string) => {
    document.addEventListener('DOMContentLoaded', () => {
      const el = document.createElement('style');
      el.textContent = css;
      document.head.appendChild(el);
    });
  }, ESCONDER_SELO);
  return ctx;
}

const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function ambiente(modo: 'vulneravel' | 'seguro'): NodeJS.ProcessEnv {
  return {
    ...process.env,
    APP_MODO: modo,
    DB_ARQUIVO: 'dados/midia.db',
    SESSAO_SEGREDO: 'demo_falso_somente_midia',
    NEXT_PUBLIC_PAGAMENTOS_CHAVE: 'demo_falso_pk_somente_midia',
    WEBHOOK_SEGREDO: 'demo_falso_whsec_somente_midia',
  };
}

function rodar(comando: string, args: string[], env: NodeJS.ProcessEnv) {
  const r = spawnSync(comando, args, { cwd: RAIZ, env, stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`${comando} ${args.join(' ')} saiu com ${r.status}`);
}

async function subirApp(modo: 'vulneravel' | 'seguro'): Promise<ChildProcess> {
  const env = ambiente(modo);
  rodar('npm', ['run', 'db:reset'], env);
  const filho = spawn('npx', ['next', 'dev', '--hostname', '127.0.0.1', '--port', String(PORTA)], {
    cwd: RAIZ,
    env,
    stdio: 'ignore',
    detached: true,
  });
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`${BASE}/login`);
      if (r.ok) return filho;
    } catch {
      /* ainda subindo */
    }
    await espera(1000);
  }
  derrubar(filho);
  throw new Error(`o app (${modo}) não subiu em 120 s`);
}

function derrubar(filho: ChildProcess) {
  if (filho.pid) {
    try {
      process.kill(-filho.pid, 'SIGTERM');
    } catch {
      /* já saiu */
    }
  }
}

async function entrar(page: Page, email: string) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(SENHA_DEMO);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL(/\/pedidos$/);
}

async function print(page: Page, nome: string, viewport: 'celular' | 'desktop') {
  const sufixo = viewport === 'celular' ? '360' : 'desktop';
  await page.screenshot({ path: path.join(SAIDA, `${nome}-${sufixo}.png`), fullPage: true });
}

/** Roda `passos` uma vez em cada tamanho de tela (contexto novo, escala 2×). */
async function emAmbosTamanhos(
  browser: Browser,
  passos: (page: Page, tela: 'celular' | 'desktop') => Promise<void>,
) {
  for (const [tela, viewport] of [
    ['celular', CELULAR],
    ['desktop', DESKTOP],
  ] as const) {
    const ctx = await novoContexto(browser, { viewport, deviceScaleFactor: 2, locale: 'pt-BR' });
    const page = await ctx.newPage();
    await passos(page, tela);
    await ctx.close();
  }
}

/** Grava o vídeo da exploração da F-01 e devolve o caminho do .webm. */
async function gravarF01(browser: Browser, pasta: string): Promise<string> {
  const ctx = await novoContexto(browser, {
    viewport: VIDEO,
    recordVideo: { dir: pasta, size: VIDEO },
    locale: 'pt-BR',
  });
  const page = await ctx.newPage();
  await entrar(page, 'ana@exemplo.test'); // Ana: dona dos pedidos 1 e 2
  await espera(1800);
  await page.goto(`${BASE}/pedidos/3`); // pedido do Bruno
  await espera(3500);
  const video = page.video();
  await ctx.close();
  if (!video) throw new Error('sem vídeo gravado');
  return await video.path();
}

async function main() {
  mkdirSync(SAIDA, { recursive: true });
  for (const f of readdirSync(SAIDA)) if (/\.(png|gif)$/.test(f)) rmSync(path.join(SAIDA, f));
  const temp = mkdtempSync(path.join(tmpdir(), 'midia-'));
  const browser = await chromium.launch();
  const videos: Record<'vulneravel' | 'seguro', string> = { vulneravel: '', seguro: '' };

  try {
    // ---- Modo vulnerável: F-01 explorada ----
    let app = await subirApp('vulneravel');
    try {
      await emAmbosTamanhos(browser, async (page, tela) => {
        await entrar(page, 'ana@exemplo.test');
        await page.goto(`${BASE}/pedidos/3`);
        await page.getByRole('heading', { level: 1 }).waitFor();
        await print(page, '04-f01-vulneravel', tela);
      });
      videos.vulneravel = await gravarF01(browser, path.join(temp, 'vulneravel'));
    } finally {
      derrubar(app);
      await espera(1500);
    }

    // ---- Modo seguro: o resto das telas e o bloqueio da F-01 ----
    app = await subirApp('seguro');
    try {
      await emAmbosTamanhos(browser, async (page, tela) => {
        await page.goto(`${BASE}/login`);
        await page.getByLabel('E-mail').fill('ana@exemplo.test');
        await print(page, '01-login', tela);

        await page.goto(`${BASE}/cardapio?busca=massa`);
        await page.getByTestId('resultado-busca').waitFor();
        await print(page, '02-cardapio-busca', tela);

        await entrar(page, 'ana@exemplo.test');
        await print(page, '03-meus-pedidos', tela);

        await page.goto(`${BASE}/pedidos/3`);
        await page.getByRole('heading', { name: 'Pedido não encontrado' }).waitFor();
        await print(page, '05-f01-seguro', tela);
      });
      await emAmbosTamanhos(browser, async (page, tela) => {
        await entrar(page, 'admin@exemplo.test');
        await page.goto(`${BASE}/admin`);
        await page.getByRole('heading', { level: 1 }).waitFor();
        await print(page, '06-admin', tela);
      });
      videos.seguro = await gravarF01(browser, path.join(temp, 'seguro'));
    } finally {
      derrubar(app);
    }
  } finally {
    await browser.close();
  }

  gerarGif(videos.vulneravel, videos.seguro, temp);
  rmSync(temp, { recursive: true, force: true });
  console.log('Mídia gerada em docs/midia/.');
}

/** Junta os dois vídeos (vulnerável, depois seguro) num GIF com paleta própria. */
function gerarGif(vulneravel: string, seguro: string, temp: string) {
  const paleta = path.join(temp, 'paleta.png');
  const destino = path.join(SAIDA, 'demo.gif');
  const filtro =
    '[0:v][1:v]concat=n=2:v=1:a=0,fps=8,scale=640:-1:flags=lanczos';
  const base = ['-y', '-loglevel', 'error', '-i', vulneravel, '-i', seguro];
  let r = spawnSync('ffmpeg', [...base, '-filter_complex', `${filtro},palettegen=max_colors=96`, paleta], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg falhou ao gerar a paleta (ffmpeg instalado?)');
  r = spawnSync(
    'ffmpeg',
    [...base, '-i', paleta, '-filter_complex', `${filtro}[x];[x][2:v]paletteuse=dither=bayer:bayer_scale=4`, '-loop', '0', destino],
    { stdio: 'inherit' },
  );
  if (r.status !== 0) throw new Error('ffmpeg falhou ao gerar o GIF');
  const bytes = statSync(destino).size;
  console.log(`demo.gif: ${bytes} bytes`);
  if (bytes > LIMITE_GIF) throw new Error(`demo.gif passou de 5 MB (${bytes} bytes)`);
}

main().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
});
