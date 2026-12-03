import { formatarCentavos, formatarData, ROTULO_STATUS } from '../lib/formato';
import type { Pedido } from '../lib/pedidos';

/** Itens, total, status e endereço de um pedido. Usado em Meus pedidos, no detalhe e na administração. */
export function ResumoPedido({ pedido }: { pedido: Pedido }) {
  return (
    <>
      <p className={`status status-${pedido.status}`}>{ROTULO_STATUS[pedido.status]}</p>
      <p className="suave">
        {formatarData(pedido.criado_em)} · {pedido.endereco}
      </p>
      <ul className="lista">
        {pedido.itens.map((item, i) => (
          <li key={i}>
            <span>
              {item.quantidade}× {item.prato}
            </span>
            <span className="preco">{formatarCentavos(item.quantidade * item.preco_unitario_centavos)}</span>
          </li>
        ))}
        <li>
          <strong>Total</strong>
          <span className="preco">{formatarCentavos(pedido.total_centavos)}</span>
        </li>
      </ul>
    </>
  );
}
