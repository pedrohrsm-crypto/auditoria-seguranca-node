// Prova da correção da F-07 (dependência com vulnerabilidade conhecida) — ver docs/falhas/F-07.md
//
// Exceção da D-01 (#1): a F-07 não alterna por modo. O estado vulnerável (`jsonwebtoken@8.5.1`) fica preservado na
// branch `estado/v0.1-vulneravel`; aqui o teste exige que o lockfile resolva a 9.x ou mais nova, que corrige os
// avisos GHSA-8cf7-32gw-wr33, GHSA-hjrf-2m68-5959 e GHSA-qwph-4952-7xr6.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

type Lockfile = { packages: Record<string, { version?: string }> };

const lock = JSON.parse(readFileSync(path.join(process.cwd(), 'package-lock.json'), 'utf8')) as Lockfile;

function versaoMaior(versao: string): number {
  return Number(versao.split('.')[0]);
}

describe('F-07 — correção: jsonwebtoken sem os avisos de segurança de <= 8.5.1', () => {
  it('o package-lock.json resolve node_modules/jsonwebtoken numa versão >= 9', () => {
    const versao = lock.packages['node_modules/jsonwebtoken']?.version;
    expect(versao).toMatch(/^\d+\.\d+\.\d+$/);
    expect(versaoMaior(versao ?? '0')).toBeGreaterThanOrEqual(9);
  });

  it('nenhuma outra cópia aninhada de jsonwebtoken < 9 no lockfile', () => {
    const antigas = Object.entries(lock.packages)
      .filter(([caminho]) => caminho.endsWith('node_modules/jsonwebtoken'))
      .filter(([, pacote]) => versaoMaior(pacote.version ?? '0') < 9)
      .map(([caminho, pacote]) => `${caminho}@${pacote.version}`);
    expect(antigas).toEqual([]);
  });
});
