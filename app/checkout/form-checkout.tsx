'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { formatarCentavos } from '../../lib/formato';

// Chave do provedor de pagamentos (simulado) usada para "assinar" a chamada de checkout. Valor de demonstração
// (`demo_falso_pk_...`), nunca real. Por ser `NEXT_PUBLIC_`, o build copia o valor para o JS do navegador.
const CHAVE_PAGAMENTOS = process.env.NEXT_PUBLIC_PAGAMENTOS_CHAVE ?? ''; // FALHA PLANTADA F-03 — ver docs/falhas/F-03.md

export type PratoCheckout = { id: number; nome: string; restaurante: string; preco_centavos: number };

const MAX_QUANTIDADE = 20;

export function FormCheckout({ pratos }: { pratos: PratoCheckout[] }) {
  const router = useRouter();
  const [quantidades, setQuantidades] = useState<Record<number, number>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const total = pratos.reduce((soma, p) => soma + (quantidades[p.id] ?? 0) * p.preco_centavos, 0);

  function mudarQuantidade(pratoId: number, texto: string) {
    const valor = Number(texto);
    const quantidade = Number.isInteger(valor) ? Math.min(Math.max(valor, 0), MAX_QUANTIDADE) : 0;
    setQuantidades((atuais) => ({ ...atuais, [pratoId]: quantidade }));
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const itens = Object.entries(quantidades)
      .filter(([, quantidade]) => quantidade > 0)
      .map(([pratoId, quantidade]) => ({ prato_id: Number(pratoId), quantidade }));
    if (itens.length === 0) {
      setErro('Escolha ao menos um prato.');
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      const resposta = await fetch('/api/pedidos', {
        method: 'POST',
        // No build do modo `seguro` a chave não existe aqui (`next.config.ts`): o servidor assina com a dele.
        headers: { 'content-type': 'application/json', ...(CHAVE_PAGAMENTOS ? { 'x-pagamentos-chave': CHAVE_PAGAMENTOS } : {}) },
        body: JSON.stringify({ itens, endereco: dados.get('endereco') }),
      });
      const corpo = (await resposta.json().catch(() => null)) as { erro?: string; pedido?: { id: number } } | null;
      if (!resposta.ok || !corpo?.pedido) {
        setErro(corpo?.erro ?? 'Não foi possível finalizar o pedido.');
        setEnviando(false);
        return;
      }
      router.push(`/pedidos/${corpo.pedido.id}`);
      router.refresh();
    } catch {
      setErro('Falha de conexão. Tente de novo.');
      setEnviando(false);
    }
  }

  return (
    <form className="formulario formulario-largo" onSubmit={enviar}>
      <ul className="lista">
        {pratos.map((p) => (
          <li key={p.id}>
            <label className="campo-quantidade">
              <span>
                {p.nome} <span className="suave">· {p.restaurante}</span>
              </span>
              <span className="linha-quantidade">
                <span className="preco">{formatarCentavos(p.preco_centavos)}</span>
                <input
                  type="number"
                  name={`quantidade-${p.id}`}
                  aria-label={`Quantidade de ${p.nome}`}
                  min={0}
                  max={MAX_QUANTIDADE}
                  step={1}
                  inputMode="numeric"
                  value={quantidades[p.id] ?? 0}
                  onChange={(e) => mudarQuantidade(p.id, e.target.value)}
                />
              </span>
            </label>
          </li>
        ))}
      </ul>
      <label>
        Endereço de entrega
        <input name="endereco" type="text" autoComplete="street-address" minLength={5} maxLength={200} required />
      </label>
      <p>
        Total: <strong data-testid="total-checkout">{formatarCentavos(total)}</strong>
      </p>
      <p className="suave">Pagamento simulado: nenhum valor é cobrado de verdade.</p>
      {erro ? (
        <p className="alerta-erro" role="alert">
          {erro}
        </p>
      ) : null}
      <button type="submit" className="botao" disabled={enviando}>
        {enviando ? 'Finalizando…' : 'Finalizar pedido'}
      </button>
    </form>
  );
}
