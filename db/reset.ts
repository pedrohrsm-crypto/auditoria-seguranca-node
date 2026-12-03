// `npm run db:reset`: recria o banco local (schema + seed). Pode rodar quantas vezes quiser.
import { caminhoBanco } from '../lib/db.ts';
import { recriarBanco } from './recriar.ts';

const arquivo = caminhoBanco();

recriarBanco(arquivo).then(
  () => {
    console.log(`Banco recriado em ${arquivo} (schema + seed de demonstração).`);
  },
  (erro: unknown) => {
    console.error('Falha ao recriar o banco:', erro instanceof Error ? erro.message : erro);
    process.exitCode = 1;
  },
);
