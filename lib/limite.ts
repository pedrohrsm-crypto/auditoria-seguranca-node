/**
 * Limite de tentativas de login (correção da F-06, modo `seguro`): janela deslizante em memória.
 * Cada chave (IP ou e-mail) guarda os instantes das tentativas recentes; com `maximo` dentro de `janelaMs`,
 * a chave fica bloqueada até a mais antiga sair da janela. O relógio é injetável para teste.
 *
 * Contra corrida: `tentar()` consulta E reserva todas as chaves numa única chamada síncrona, antes de qualquer
 * `await` (o Node não intercala código síncrono). Quem chama desfaz a reserva que não deve contar (login certo).
 *
 * Teto de memória (`maxChaves`): cheio, poda primeiro as chaves sem tentativa na janela e depois as menos
 * recentes que NÃO estão bloqueadas; chave bloqueada nunca é descartada. Se só restarem chaves bloqueadas, a
 * tentativa com chave nova é recusada (falha fechada).
 *
 * Em memória e por processo: serve ao app local de estudo (um processo só). Com várias instâncias, o contador
 * teria de morar num armazenamento compartilhado (ex.: Redis).
 */
export type OpcoesLimitador = {
  maximo: number;
  janelaMs: number;
  /** Teto de chaves guardadas (evita crescer sem limite). */
  maxChaves?: number;
  agora?: () => number;
};

export type Consulta = { bloqueado: false } | { bloqueado: true; retryAfterSegundos: number };
export type Tentativa = { bloqueado: false; instante: number } | { bloqueado: true; retryAfterSegundos: number };

export type Limitador = {
  /** Diz se a chave está bloqueada agora e, se estiver, quantos segundos faltam. Não muda nada. */
  consultar(chave: string): Consulta;
  /**
   * Atômico: se alguma das chaves está bloqueada (ou não cabe), recusa sem reservar nada; senão reserva uma
   * tentativa em todas, com o mesmo instante, e o devolve (para `desfazer`).
   */
  tentar(chaves: string[]): Tentativa;
  /** Retira uma reserva feita por `tentar` (ex.: a do e-mail, depois de um login certo). */
  desfazer(chave: string, instante: number): void;
  /** Registra uma tentativa avulsa da chave (testes e usos sem corrida). */
  registrarFalha(chave: string): void;
  /** Esquece tudo (testes). */
  zerar(): void;
};

export function criarLimitador({ maximo, janelaMs, maxChaves = 10_000, agora = Date.now }: OpcoesLimitador): Limitador {
  const tentativas = new Map<string, number[]>();

  function recentes(chave: string, instante: number): number[] {
    const lista = (tentativas.get(chave) ?? []).filter((t) => instante - t < janelaMs);
    if (lista.length === 0) tentativas.delete(chave);
    else tentativas.set(chave, lista);
    return lista;
  }

  function situacao(chave: string, instante: number): Consulta {
    const lista = recentes(chave, instante);
    if (lista.length < maximo) return { bloqueado: false };
    const maisAntiga = lista[lista.length - maximo] ?? instante;
    const restanteMs = maisAntiga + janelaMs - instante;
    return { bloqueado: true, retryAfterSegundos: Math.max(1, Math.ceil(restanteMs / 1000)) };
  }

  /** Abre espaço para `novas` chaves. Devolve `false` se só restarem chaves bloqueadas (falha fechada). */
  function abrirEspaco(novas: number, instante: number, protegidas: string[]): boolean {
    if (tentativas.size + novas <= maxChaves) return true;
    for (const chave of [...tentativas.keys()]) recentes(chave, instante); // 1º: poda o que saiu da janela
    for (const chave of [...tentativas.keys()]) {
      if (tentativas.size + novas <= maxChaves) break;
      if (protegidas.includes(chave)) continue;
      if (!situacao(chave, instante).bloqueado) tentativas.delete(chave); // 2º: menos recentes não bloqueadas
    }
    return tentativas.size + novas <= maxChaves;
  }

  function reservar(chave: string, instante: number): void {
    const lista = recentes(chave, instante);
    tentativas.delete(chave); // reinsere no fim: a ordem do Map vira "menos recente primeiro"
    tentativas.set(chave, [...lista, instante]);
  }

  return {
    consultar(chave) {
      return situacao(chave, agora());
    },
    tentar(chaves) {
      const instante = agora();
      for (const chave of chaves) {
        const consulta = situacao(chave, instante);
        if (consulta.bloqueado) return consulta;
      }
      const novas = chaves.filter((chave) => !tentativas.has(chave)).length;
      if (!abrirEspaco(novas, instante, chaves)) {
        return { bloqueado: true, retryAfterSegundos: Math.ceil(janelaMs / 1000) };
      }
      for (const chave of chaves) reservar(chave, instante);
      return { bloqueado: false, instante };
    },
    desfazer(chave, instante) {
      const lista = tentativas.get(chave);
      if (!lista) return;
      const i = lista.lastIndexOf(instante);
      if (i === -1) return;
      const restante = [...lista.slice(0, i), ...lista.slice(i + 1)];
      if (restante.length === 0) tentativas.delete(chave);
      else tentativas.set(chave, restante);
    },
    registrarFalha(chave) {
      const instante = agora();
      if (!tentativas.has(chave) && !abrirEspaco(1, instante, [chave])) return; // cheio de bloqueadas: não cabe
      reservar(chave, instante);
    },
    zerar() {
      tentativas.clear();
    },
  };
}

/** Regra do login no modo `seguro`: 5 tentativas em 15 minutos, contadas por IP e por e-mail, separadamente. */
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
