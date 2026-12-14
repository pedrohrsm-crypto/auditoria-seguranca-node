import { emTransacao, type Banco } from '../lib/db.ts';
import { exigirUmaLinha } from '../lib/linhas.ts';
import { gerarHashSenha } from '../lib/senha.ts';

/** Senha única de demonstração, documentada no README. Não é segredo: é dado fictício de estudo. */
export const SENHA_DEMO = 'senha-demo-123';

type Papel = 'cliente' | 'admin';

const USUARIOS: { id: number; nome: string; email: string; papel: Papel }[] = [
  { id: 1, nome: 'Ana Exemplo', email: 'ana@exemplo.test', papel: 'cliente' },
  { id: 2, nome: 'Bruno Exemplo', email: 'bruno@exemplo.test', papel: 'cliente' },
  { id: 3, nome: 'Admin Exemplo', email: 'admin@exemplo.test', papel: 'admin' },
];

const RESTAURANTES = [
  { id: 1, nome: 'Cantina Fictícia', descricao: 'Massas caseiras inventadas para a demonstração.' },
  { id: 2, nome: 'Grelhados da Rua Exemplo', descricao: 'Grelhados e acompanhamentos.' },
  { id: 3, nome: 'Horta Demo', descricao: 'Saladas, sopas e opções sem carne.' },
];

const PRATOS = [
  { id: 1, restaurante_id: 1, nome: 'Talharim ao sugo', descricao: 'Molho de tomate e manjericão.', preco_centavos: 3290 },
  { id: 2, restaurante_id: 1, nome: 'Nhoque de batata', descricao: 'Ao molho branco.', preco_centavos: 3590 },
  { id: 3, restaurante_id: 1, nome: 'Lasanha da casa', descricao: 'Camadas de massa, queijo e molho.', preco_centavos: 3990 },
  { id: 4, restaurante_id: 2, nome: 'Frango grelhado', descricao: 'Com arroz e salada.', preco_centavos: 2890 },
  { id: 5, restaurante_id: 2, nome: 'Espetinho misto', descricao: 'Dois espetos e farofa.', preco_centavos: 2490 },
  { id: 6, restaurante_id: 2, nome: 'Batata rústica', descricao: 'Porção para dois.', preco_centavos: 1890 },
  { id: 7, restaurante_id: 3, nome: 'Salada verde', descricao: 'Folhas, tomate e grão-de-bico.', preco_centavos: 2190 },
  { id: 8, restaurante_id: 3, nome: 'Sopa de legumes', descricao: 'Tigela de 400 ml.', preco_centavos: 1990 },
  { id: 9, restaurante_id: 3, nome: 'Wrap de vegetais', descricao: 'Pão folha com legumes assados.', preco_centavos: 2390 },
];

type Item = { prato_id: number; quantidade: number };

const PEDIDOS: {
  id: number;
  usuario_id: number;
  status: 'aguardando_pagamento' | 'pago' | 'cancelado';
  endereco: string;
  criado_em: string;
  itens: Item[];
}[] = [
  { id: 1, usuario_id: 1, status: 'pago', endereco: 'Rua Exemplo, 100 — Bairro Demo', criado_em: '2026-11-20T19:30:00Z', itens: [{ prato_id: 1, quantidade: 1 }, { prato_id: 6, quantidade: 1 }] },
  { id: 2, usuario_id: 1, status: 'aguardando_pagamento', endereco: 'Rua Exemplo, 100 — Bairro Demo', criado_em: '2026-12-01T12:10:00Z', itens: [{ prato_id: 7, quantidade: 2 }] },
  { id: 3, usuario_id: 2, status: 'pago', endereco: 'Avenida Fictícia, 42 — Centro Demo', criado_em: '2026-11-25T20:05:00Z', itens: [{ prato_id: 4, quantidade: 1 }, { prato_id: 5, quantidade: 2 }] },
  { id: 4, usuario_id: 2, status: 'cancelado', endereco: 'Avenida Fictícia, 42 — Centro Demo', criado_em: '2026-12-02T13:45:00Z', itens: [{ prato_id: 3, quantidade: 1 }] },
];

/** Povoa um banco recém-criado pelo schema. Só dados fictícios (`@exemplo.test`). */
export async function semear(db: Banco): Promise<void> {
  // O hash é assíncrono; calcula antes da transação (que é síncrona).
  const hashes = await Promise.all(USUARIOS.map(() => gerarHashSenha(SENHA_DEMO)));
  const precoPorPrato = new Map(PRATOS.map((p) => [p.id, p.preco_centavos]));

  const inserirUsuario = db.prepare(
    'INSERT INTO usuarios (id, nome, email, senha_hash, papel) VALUES (@id, @nome, @email, @senha_hash, @papel)',
  );
  const inserirRestaurante = db.prepare(
    'INSERT INTO restaurantes (id, nome, descricao) VALUES (@id, @nome, @descricao)',
  );
  const inserirPrato = db.prepare(
    'INSERT INTO pratos (id, restaurante_id, nome, descricao, preco_centavos) VALUES (@id, @restaurante_id, @nome, @descricao, @preco_centavos)',
  );
  const inserirPedido = db.prepare(
    'INSERT INTO pedidos (id, usuario_id, status, total_centavos, endereco, criado_em) VALUES (@id, @usuario_id, @status, @total_centavos, @endereco, @criado_em)',
  );
  const inserirItem = db.prepare(
    'INSERT INTO itens_pedido (pedido_id, prato_id, quantidade, preco_unitario_centavos) VALUES (?, ?, ?, ?)',
  );
  const inserirPagamento = db.prepare(
    'INSERT INTO pagamentos (pedido_id, evento_id, valor_centavos, recebido_em) VALUES (?, ?, ?, ?)',
  );

  emTransacao(db, () => {
    USUARIOS.forEach((u, i) => {
      const senha_hash = hashes[i];
      if (!senha_hash) throw new Error('Seed: hash de senha ausente.');
      exigirUmaLinha(inserirUsuario.run({ ...u, senha_hash }).changes, `usuarios(${u.email})`);
    });
    for (const r of RESTAURANTES) exigirUmaLinha(inserirRestaurante.run(r).changes, `restaurantes(${r.id})`);
    for (const p of PRATOS) exigirUmaLinha(inserirPrato.run(p).changes, `pratos(${p.id})`);
    for (const { itens, ...pedido } of PEDIDOS) {
      const precos = itens.map((it) => {
        const preco = precoPorPrato.get(it.prato_id);
        if (preco === undefined) throw new Error(`Seed: prato ${it.prato_id} inexistente.`);
        return preco;
      });
      const total_centavos = itens.reduce((soma, it, i) => soma + it.quantidade * (precos[i] ?? 0), 0);
      exigirUmaLinha(inserirPedido.run({ ...pedido, total_centavos }).changes, `pedidos(${pedido.id})`);
      itens.forEach((it, i) => {
        const preco = precos[i];
        if (preco === undefined) throw new Error(`Seed: preço do prato ${it.prato_id} ausente.`);
        exigirUmaLinha(
          inserirItem.run(pedido.id, it.prato_id, it.quantidade, preco).changes,
          `itens_pedido(${pedido.id})`,
        );
      });
      // Pedido pago chega pago pelo webhook: um pagamento registrado, com evento fictício.
      if (pedido.status === 'pago') {
        exigirUmaLinha(
          inserirPagamento.run(pedido.id, `evt_seed_${pedido.id}`, total_centavos, pedido.criado_em).changes,
          `pagamentos(${pedido.id})`,
        );
      }
    }
  });
}
