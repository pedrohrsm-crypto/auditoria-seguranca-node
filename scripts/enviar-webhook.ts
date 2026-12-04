// Envia ao webhook de pagamento um evento
// `{ evento_id, pedido_id, status: "pago" }` ASSINADO com o WEBHOOK_SEGREDO do .env.local (valor de demonstração),
// como faria o provedor simulado. Serve para demonstrar o modo `seguro` da F-04 (ver docs/falhas/F-04.md).
// Uso: node --env-file-if-exists=.env.local --experimental-strip-types --no-warnings \
//        scripts/enviar-webhook.ts <pedido_id> [evento_id] [url]
// (sem script no package.json de propósito: uma linha nova lá deslocaria a citação `package.json:21` da F-07).
import { assinarCorpo, CABECALHO_ASSINATURA, segredoWebhook } from '../lib/webhook.ts';

async function principal(): Promise<void> {
  const [pedidoTexto, eventoArg, urlArg] = process.argv.slice(2);
  const pedidoId = Number(pedidoTexto);
  if (!Number.isSafeInteger(pedidoId) || pedidoId <= 0) {
    throw new Error('Uso: node --env-file-if-exists=.env.local --experimental-strip-types scripts/enviar-webhook.ts <pedido_id> [evento_id] [url]');
  }
  const segredo = segredoWebhook();
  if (!segredo) throw new Error('WEBHOOK_SEGREDO não definido (copie .env.example para .env.local).');

  const eventoId = eventoArg || `evt_demo_${Date.now()}`;
  const url = urlArg || 'http://127.0.0.1:3000/api/webhooks/pagamento';
  const corpo = JSON.stringify({ evento_id: eventoId, pedido_id: pedidoId, status: 'pago' });
  const resposta = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', [CABECALHO_ASSINATURA]: assinarCorpo(corpo, segredo) },
    body: corpo,
  });
  console.log(`${resposta.status} ${await resposta.text()}`);
  if (!resposta.ok) process.exitCode = 1;
}

principal().catch((erro: unknown) => {
  console.error('Falha ao enviar o webhook:', erro instanceof Error ? erro.message : erro);
  process.exitCode = 1;
});
