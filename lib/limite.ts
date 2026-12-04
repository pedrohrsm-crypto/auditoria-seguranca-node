/**
 * Limite de tentativas de login (correção da F-06, modo `seguro`): janela deslizante em memória.
 * Cada chave (IP ou e-mail) guarda os instantes das falhas recentes; com `maximo` falhas dentro de `janelaMs`,
 * a chave fica bloqueada até a falha mais antiga sair da janela. O relógio é injetável para teste.
 *
 * Em memória e por processo: serve ao app local de estudo (um processo só). Com várias instâncias, o contador
 * teria de morar num armazenamento compartilhado (ex.: Redis).
 */
export type OpcoesLimitador = {
  maximo: number;
  janelaMs: number;
  /** Teto de chaves guardadas; ao passar, descarta as mais antigas (evita crescer sem limite). */
  maxChaves?: number;
  agora?: () => number;
};

export type Consulta = { bloqueado: false } | { bloqueado: true; retryAfterSegundos: number };

export type Limitador = {
  /** Diz se a chave está bloqueada agora e, se estiver, quantos segundos faltam. */
  consultar(chave: string): Consulta;
  /** Registra uma falha da chave. */
  registrarFalha(chave: string): void;
  /** Esquece as falhas da chave (ex.: depois de um login certo). */
  limpar(chave: string): void;
  /** Esquece tudo (testes). */
  zerar(): void;
};

export function criarLimitador({ maximo, janelaMs, maxChaves = 10_000, agora = Date.now }: OpcoesLimitador): Limitador {
  const falhas = new Map<string, number[]>();

  function recentes(chave: string, instante: number): number[] {
    const lista = (falhas.get(chave) ?? []).filter((t) => instante - t < janelaMs);
    if (lista.length === 0) falhas.delete(chave);
    else falhas.set(chave, lista);
    return lista;
  }

  return {
    consultar(chave) {
      const instante = agora();
      const lista = recentes(chave, instante);
      if (lista.length < maximo) return { bloqueado: false };
      const maisAntiga = lista[lista.length - maximo] ?? instante;
      const restanteMs = maisAntiga + janelaMs - instante;
      return { bloqueado: true, retryAfterSegundos: Math.max(1, Math.ceil(restanteMs / 1000)) };
    },
    registrarFalha(chave) {
      const instante = agora();
      const lista = recentes(chave, instante);
      falhas.delete(chave); // reinsere no fim: a ordem do Map vira "menos recente primeiro"
      falhas.set(chave, [...lista, instante]);
      while (falhas.size > maxChaves) {
        const maisVelha = falhas.keys().next().value;
        if (maisVelha === undefined) break;
        falhas.delete(maisVelha);
      }
    },
    limpar(chave) {
      falhas.delete(chave);
    },
    zerar() {
      falhas.clear();
    },
  };
}

/** Regra do login no modo `seguro`: 5 falhas em 15 minutos, contadas por IP e por e-mail, separadamente. */
export const LOGIN_MAXIMO_FALHAS = 5;
export const LOGIN_JANELA_MS = 15 * 60 * 1000;

export const limiteLogin: Limitador = criarLimitador({ maximo: LOGIN_MAXIMO_FALHAS, janelaMs: LOGIN_JANELA_MS });

/** Chaves do login: uma pelo IP do cliente, outra pelo e-mail normalizado. */
export function chavesDoLogin(req: Request, email: string): { ip: string; email: string } {
  // Atrás de um proxy confiável, o primeiro item de `x-forwarded-for` é o cliente. O cabeçalho pode ser forjado por
  // quem fala direto com o app; por isso o limite por e-mail existe em paralelo e não depende dele.
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'desconhecido';
  return { ip: `ip:${ip}`, email: `email:${email.trim().toLowerCase()}` };
}
