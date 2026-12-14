/**
 * Confere que uma escrita afetou exatamente 1 linha (CLAUDE.md: escrita confere `info.changes`). Lança se não.
 * O `node:sqlite` tipa `changes` como `number | bigint` (é `bigint` só com `readBigInts`).
 */
export function exigirUmaLinha(changes: number | bigint, oque: string): void {
  if (Number(changes) !== 1) throw new Error(`${oque}: ${changes} linhas afetadas, esperava 1.`);
}
