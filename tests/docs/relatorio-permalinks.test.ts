import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Guarda do relatório de auditoria: todo permalink `blob/<sha>/` de `docs/auditoria/RELATORIO.md` tem de estar
 * declarado, com a contagem exata, na linha legível por máquina do cabeçalho, no formato
 * `Permalinks: 129fb88=34 · 1d59747=3 (motivo) · 0ca4693=1 (motivo)`.
 * Nasceu do mesmo erro em duas entregas seguidas (PRs #18 e #21): o texto dizia "só o SHA auditado, exceto 3" e o
 * arquivo trazia outros SHAs sem declaração.
 */
const RELATORIO = path.resolve('docs/auditoria/RELATORIO.md');
const SHA_AUDITADO = '129fb88';

function lerDeclarado(texto: string): Map<string, number> {
  const linha = texto.split('\n').find((l) => /^Permalinks:/.test(l));
  if (!linha) throw new Error('RELATORIO.md não tem a linha "Permalinks: <sha>=<n> · …" no cabeçalho');
  const declarado = new Map<string, number>();
  for (const m of linha.matchAll(/\b([0-9a-f]{7,40})=(\d+)\b/g)) {
    if (declarado.has(m[1]!)) throw new Error(`SHA ${m[1]} declarado duas vezes`);
    declarado.set(m[1]!, Number(m[2]));
  }
  return declarado;
}

function contarReais(texto: string): Map<string, number> {
  const reais = new Map<string, number>();
  for (const m of texto.matchAll(/blob\/([0-9a-f]{7,40})\//g)) {
    reais.set(m[1]!, (reais.get(m[1]!) ?? 0) + 1);
  }
  return reais;
}

describe('guarda: permalinks do relatório de auditoria', () => {
  const texto = readFileSync(RELATORIO, 'utf8');

  it('a linha "Permalinks:" existe e declara o SHA auditado', () => {
    expect(lerDeclarado(texto).has(SHA_AUDITADO)).toBe(true);
  });

  it('o conjunto de SHAs e a contagem de cada um batem com a linha declarada', () => {
    const declarado = Object.fromEntries([...lerDeclarado(texto)].sort());
    const reais = Object.fromEntries([...contarReais(texto)].sort());
    expect(reais).toEqual(declarado);
  });
});
