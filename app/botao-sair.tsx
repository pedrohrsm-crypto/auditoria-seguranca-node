'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function BotaoSair() {
  const router = useRouter();
  const [saindo, setSaindo] = useState(false);
  const [erro, setErro] = useState(false);

  async function sair() {
    setSaindo(true);
    setErro(false);
    try {
      const resposta = await fetch('/api/logout', { method: 'POST' });
      if (!resposta.ok) throw new Error(`logout ${resposta.status}`);
      router.push('/login');
      router.refresh();
    } catch {
      setErro(true);
      setSaindo(false);
    }
  }

  return (
    <>
      <button type="button" className="botao-link" onClick={sair} disabled={saindo}>
        Sair
      </button>
      {erro ? <span role="alert">Não foi possível sair. Tente de novo.</span> : null}
    </>
  );
}
