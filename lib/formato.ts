const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' });

export function formatarCentavos(centavos: number): string {
  return moeda.format(centavos / 100);
}

export function formatarData(iso: string): string {
  return data.format(new Date(iso));
}

export const ROTULO_STATUS = {
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  cancelado: 'Cancelado',
} as const;
