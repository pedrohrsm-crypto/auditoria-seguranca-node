import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Assinatura do webhook de pagamento (correção da F-04 no modo `seguro`; SEG-C-06). Ponto único da regra:
 * a rota `POST /api/webhooks/pagamento` e o script `scripts/enviar-webhook.ts` usam este módulo.
 *
 * Cabeçalho `x-assinatura: t=<unix>,v1=<hex>`, em que `v1` é o HMAC-SHA256 de `"<t>.<corpo bruto>"` com
 * `WEBHOOK_SEGREDO`. O `t` entra no HMAC para que um evento capturado não possa ser reenviado depois da janela.
 */

export const CABECALHO_ASSINATURA = 'x-assinatura';

/** Janela de tolerância do `t`, para os dois lados (relógio adiantado ou atrasado): 5 minutos. */
export const TOLERANCIA_SEGUNDOS = 5 * 60;

export type ResultadoAssinatura =
  | { ok: true }
  | { ok: false; motivo: 'sem_segredo' | 'sem_assinatura' | 'malformada' | 'fora_da_janela' | 'nao_confere' };

/** Segredo do webhook (`WEBHOOK_SEGREDO`). Vazio conta como ausente. */
export function segredoWebhook(): string | null {
  const segredo = process.env.WEBHOOK_SEGREDO;
  return segredo ? segredo : null;
}

function hmacHex(corpoBruto: string, segredo: string, t: number): string {
  return createHmac('sha256', segredo).update(`${t}.${corpoBruto}`).digest('hex');
}

/** Monta o valor do cabeçalho `x-assinatura` para o corpo dado (usado pelo script de demonstração). */
export function assinarCorpo(corpoBruto: string, segredo: string, t = Math.floor(Date.now() / 1000)): string {
  return `t=${t},v1=${hmacHex(corpoBruto, segredo, t)}`;
}

function lerCabecalho(cabecalho: string): { t: number; v1: string } | null {
  let t: number | null = null;
  let v1: string | null = null;
  for (const parte of cabecalho.split(',')) {
    const [chave, valor] = parte.trim().split('=', 2);
    if (chave === 't' && valor !== undefined && /^\d{1,12}$/.test(valor)) t = Number(valor);
    else if (chave === 'v1' && valor !== undefined && /^[0-9a-f]{64}$/.test(valor)) v1 = valor;
  }
  return t === null || v1 === null ? null : { t, v1 };
}

/**
 * Confere a assinatura do corpo bruto **antes** de qualquer `JSON.parse`. Compara com `timingSafeEqual`
 * (tempo constante) e recusa `t` fora da janela de {@link TOLERANCIA_SEGUNDOS}.
 */
export function conferirAssinatura(
  corpoBruto: string,
  cabecalho: string | null,
  segredo: string | null,
  agoraSegundos = Math.floor(Date.now() / 1000),
): ResultadoAssinatura {
  if (!segredo) return { ok: false, motivo: 'sem_segredo' };
  if (!cabecalho) return { ok: false, motivo: 'sem_assinatura' };
  const lido = lerCabecalho(cabecalho);
  if (!lido) return { ok: false, motivo: 'malformada' };
  if (Math.abs(agoraSegundos - lido.t) > TOLERANCIA_SEGUNDOS) return { ok: false, motivo: 'fora_da_janela' };
  const esperado = Buffer.from(hmacHex(corpoBruto, segredo, lido.t), 'hex');
  const recebido = Buffer.from(lido.v1, 'hex');
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) {
    return { ok: false, motivo: 'nao_confere' };
  }
  return { ok: true };
}
