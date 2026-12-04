'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function BotaoCancelar({ pedidoId }: { pedidoId: number }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function cancelar() {
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch(`/api/admin/pedidos/${pedidoId}/cancelar`, { method: 'POST' });
      if (!resposta.ok) {
        const corpo = (await resposta.json().catch(() => null)) as { erro?: string } | null;
        setErro(corpo?.erro ?? 'Não foi possível cancelar.');
        setEnviando(false);
        return;
      }
      router.refresh();
    } catch {
      setErro('Falha de conexão. Tente de novo.');
      setEnviando(false);
    }
  }

  return (
    <>
      <button type="button" className="botao" onClick={cancelar} disabled={enviando}>
        {enviando ? 'Cancelando…' : `Cancelar pedido nº ${pedidoId}`}
      </button>
      {erro ? (
        <p className="alerta-erro" role="alert">
          {erro}
        </p>
      ) : null}
    </>
  );
}
