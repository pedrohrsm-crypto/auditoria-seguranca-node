/**
 * Placar reexecutável da auditoria (SEG-C-14 / SEG-P-02): `npm run auditoria`.
 *
 * 1. Roda as provas de `tests/seguranca/` (Vitest, relatório JSON) e descobre os testes PELO NOME, sem lista fixa:
 *    o primeiro `describe` de cada teste começa com o ID do achado — `F-0N` (plantada) ou `N-0N` (não plantada,
 *    ver docs/auditoria/RELATORIO.md) — e diz o modo (`modo vulneravel` ou
 *    `modo seguro`). Uma frente `corrige-*` que acrescente `describe('F-0N — modo seguro: …')` entra no placar
 *    sem mudar este arquivo.
 * 2. Lê o controle SEG-C de cada falha na tabela de `docs/falhas/README.md`.
 * 3. Para falha sem teste de modo (a F-07, dependência, exceção da D-01), usa `npm audit --omit=dev`.
 * 4. Imprime `ID · controle · modo vulnerável · modo seguro` com FALHA / PASS / não implementado / não medido / ERRO.
 *
 * Leitura do placar (cada célula é o estado do CONTROLE naquele modo):
 * - modo vulnerável: a prova "a falha existe" passou → FALHA (é o esperado pela D-01). Se a prova quebrou → ERRO.
 * - modo seguro: os testes "modo seguro" passaram → PASS; algum falhou → FALHA; não há teste → não implementado.
 *
 * Saída: 0 quando o placar foi medido (mesmo com FALHA, que é o retrato atual); 1 quando a medição falhou
 * (Vitest sem relatório, arquivo de teste que não carrega, prova do modo vulnerável quebrada).
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const RAIZ = process.cwd();
const PASTA_PROVAS = 'tests/seguranca';
const CATALOGO = path.join(RAIZ, 'docs', 'falhas', 'README.md');

type Situacao = 'FALHA' | 'PASS' | 'não implementado' | 'não medido' | 'ERRO';
type Modo = 'vulneravel' | 'seguro';

type Assercao = { ancestorTitles: string[]; title: string; status: string; failureMessages?: string[] };
type ArquivoVitest = { name: string; status: string; message?: string; assertionResults: Assercao[] };
type RelatorioVitest = { testResults: ArquivoVitest[] };

type Contagem = { passou: number; falhou: number; outros: number };
type Linha = { id: string; controle: string; vulneravel: Situacao; seguro: Situacao; nota: string };

/** Tabela do catálogo: `| F-0N | falha | classe | SEG-C-xx | …` (aceita também linhas `N-0N`). */
function lerCatalogo(): Map<string, string> {
  const controles = new Map<string, string>();
  for (const linha of readFileSync(CATALOGO, 'utf8').split('\n')) {
    const celulas = linha.split('|').map((c) => c.trim());
    const id = celulas[1] ?? '';
    const controle = celulas.find((c) => /^SEG-C-\d{2}$/.test(c));
    if (/^[FN]-\d{2}$/.test(id) && controle) controles.set(id, controle);
  }
  if (controles.size === 0) throw new Error(`Nenhuma falha encontrada na tabela de ${CATALOGO}.`);
  return controles;
}

/** Roda o Vitest só nas provas de segurança e devolve o relatório JSON. */
function rodarProvas(): RelatorioVitest {
  const pasta = mkdtempSync(path.join(tmpdir(), 'auditoria-'));
  const saida = path.join(pasta, 'vitest.json');
  try {
    const vitest = path.join(RAIZ, 'node_modules', 'vitest', 'vitest.mjs');
    const execucao = spawnSync(
      process.execPath,
      [vitest, 'run', PASTA_PROVAS, '--reporter=json', `--outputFile=${saida}`],
      { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    if (execucao.error) throw execucao.error;
    let bruto: string;
    try {
      bruto = readFileSync(saida, 'utf8');
    } catch (erro) {
      throw new Error(
        `O Vitest não gerou o relatório (saída ${String(execucao.status)}).\n${execucao.stderr}`,
        { cause: erro },
      );
    }
    return JSON.parse(bruto) as RelatorioVitest;
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

/** Agrupa os testes por falha e modo, pelo nome do primeiro `describe`. */
function agrupar(relatorio: RelatorioVitest): {
  grupos: Map<string, Map<Modo, Contagem>>;
  arquivosComErro: string[];
} {
  const grupos = new Map<string, Map<Modo, Contagem>>();
  const arquivosComErro: string[] = [];
  for (const arquivo of relatorio.testResults) {
    if (arquivo.status === 'failed' && arquivo.assertionResults.length === 0) {
      arquivosComErro.push(`${path.relative(RAIZ, arquivo.name)}: ${(arquivo.message ?? '').split('\n')[0]}`);
    }
    for (const teste of arquivo.assertionResults) {
      const titulo = teste.ancestorTitles[0] ?? '';
      const id = /^([FN]-\d{2})\b/.exec(titulo)?.[1];
      const modo = /modo (vulneravel|seguro)\b/.exec(titulo)?.[1] as Modo | undefined;
      if (!id || !modo) continue;
      const porModo = grupos.get(id) ?? new Map<Modo, Contagem>();
      const contagem = porModo.get(modo) ?? { passou: 0, falhou: 0, outros: 0 };
      if (teste.status === 'passed') contagem.passou += 1;
      else if (teste.status === 'failed') contagem.falhou += 1;
      else contagem.outros += 1;
      porModo.set(modo, contagem);
      grupos.set(id, porModo);
    }
  }
  return { grupos, arquivosComErro };
}

function situacaoVulneravel(c: Contagem | undefined): Situacao {
  if (!c || c.passou + c.falhou === 0) return 'não implementado';
  return c.falhou === 0 ? 'FALHA' : 'ERRO';
}

function situacaoSeguro(c: Contagem | undefined): Situacao {
  if (!c || c.passou + c.falhou === 0) return 'não implementado';
  return c.falhou === 0 ? 'PASS' : 'FALHA';
}

function resumo(c: Contagem | undefined): string {
  if (!c) return '0';
  return `${c.passou}/${c.passou + c.falhou}${c.outros ? ` (+${c.outros} pulados)` : ''}`;
}

/** SEG-C-09 por `npm audit --omit=dev`: alta ou crítica de produção → FALHA. Sem rede → não medido. */
function auditarDependencias(): { situacao: Situacao; nota: string } {
  const execucao = spawnSync('npm', ['audit', '--omit=dev', '--json'], {
    cwd: RAIZ,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  });
  if (execucao.error) return { situacao: 'não medido', nota: `npm audit não rodou: ${execucao.error.message}` };
  try {
    const dados = JSON.parse(execucao.stdout) as {
      error?: { summary?: string };
      vulnerabilities?: Record<string, { severity: string }>;
      metadata?: { vulnerabilities?: Record<string, number> };
    };
    if (dados.error || !dados.metadata?.vulnerabilities) {
      return { situacao: 'não medido', nota: `npm audit sem resultado: ${dados.error?.summary ?? 'resposta vazia'}` };
    }
    const n = dados.metadata.vulnerabilities;
    const graves = (n.high ?? 0) + (n.critical ?? 0);
    const pacotes = Object.entries(dados.vulnerabilities ?? {})
      .filter(([, v]) => v.severity === 'high' || v.severity === 'critical')
      .map(([nome]) => nome);
    return {
      situacao: graves > 0 ? 'FALHA' : 'PASS',
      nota: `npm audit --omit=dev: ${n.critical ?? 0} crítica(s), ${n.high ?? 0} alta(s)${pacotes.length ? ` (${pacotes.join(', ')})` : ''}`,
    };
  } catch {
    return { situacao: 'não medido', nota: 'npm audit devolveu saída que não é JSON' };
  }
}

function imprimir(linhas: Linha[]): void {
  const cabecalho = ['ID', 'controle', 'modo vulnerável', 'modo seguro', 'nota'];
  const tabela = [cabecalho, ...linhas.map((l) => [l.id, l.controle, l.vulneravel, l.seguro, l.nota])];
  const larguras = cabecalho.map((_, i) => Math.max(...tabela.map((linha) => (linha[i] ?? '').length)));
  const formatar = (linha: string[]) =>
    linha.map((celula, i) => (i === linha.length - 1 ? celula : celula.padEnd(larguras[i] ?? 0))).join(' · ');
  console.log(formatar(cabecalho));
  console.log(larguras.map((l) => '-'.repeat(l)).join('-·-'));
  for (const linha of tabela.slice(1)) console.log(formatar(linha));
}

function principal(): number {
  const inicio = new Date();
  const controles = lerCatalogo();
  const { grupos, arquivosComErro } = agrupar(rodarProvas());
  const ids = [...new Set([...controles.keys(), ...grupos.keys()])].sort();
  let dependencias: { situacao: Situacao; nota: string } | null = null;

  const linhas: Linha[] = ids.map((id) => {
    const controle = controles.get(id) ?? '(fora do catálogo)';
    const porModo = grupos.get(id);
    if (!porModo) {
      // Falha sem prova por modo. A única prevista é a de dependência (SEG-C-09), medida pelo npm audit.
      if (controle === 'SEG-C-09') {
        dependencias ??= auditarDependencias();
        const { situacao, nota } = dependencias;
        return { id, controle, vulneravel: situacao, seguro: situacao, nota: `${nota}; não alterna por modo (D-01)` };
      }
      return { id, controle, vulneravel: 'não medido', seguro: 'não medido', nota: 'sem teste em tests/seguranca' };
    }
    const v = porModo.get('vulneravel');
    const s = porModo.get('seguro');
    return {
      id,
      controle,
      vulneravel: situacaoVulneravel(v),
      seguro: situacaoSeguro(s),
      nota: `testes vulnerável ${resumo(v)} · seguro ${resumo(s)}`,
    };
  });

  console.log(`Placar da auditoria (SEG-C-14) — ${inicio.toISOString()} · Node ${process.version}`);
  console.log(`Provas: ${PASTA_PROVAS} (descobertas pelo nome do describe) · catálogo: docs/falhas/README.md\n`);
  imprimir(linhas);

  const conta = (modo: 'vulneravel' | 'seguro', s: Situacao) => linhas.filter((l) => l[modo] === s).length;
  console.log(
    `\nModo vulnerável: ${conta('vulneravel', 'FALHA')} FALHA · ${conta('vulneravel', 'PASS')} PASS` +
      ` | Modo seguro: ${conta('seguro', 'PASS')} PASS · ${conta('seguro', 'FALHA')} FALHA · ` +
      `${conta('seguro', 'não implementado')} não implementado`,
  );

  const erros = [
    ...arquivosComErro.map((e) => `arquivo de prova não carregou: ${e}`),
    ...linhas.filter((l) => l.vulneravel === 'ERRO').map((l) => `${l.id}: a prova do modo vulnerável quebrou (D-01)`),
  ];
  if (erros.length > 0) {
    console.error(`\nERRO na medição:\n- ${erros.join('\n- ')}`);
    return 1;
  }
  return 0;
}

try {
  process.exitCode = principal();
} catch (erro) {
  console.error('Falha ao montar o placar:', erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
}
