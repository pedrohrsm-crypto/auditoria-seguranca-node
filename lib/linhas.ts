/** Confere que uma escrita afetou exatamente 1 linha (CLAUDE.md: escrita confere `info.changes`). Lança se não. */
export function exigirUmaLinha(changes: number, oque: string): void {
  if (changes !== 1) throw new Error(`${oque}: ${changes} linhas afetadas, esperava 1.`);
}
