/**
 * Defesa de CSRF para POST autenticado por cookie (SEG-C-03): aceita só pedido da mesma origem.
 * Navegador moderno manda `Sec-Fetch-Site`; os mais antigos, `Origin`. Cliente fora do navegador (curl,
 * testes) não manda nenhum dos dois e não carrega cookie de outra aba, então passa.
 */
export function mesmaOrigem(req: Request): boolean {
  const site = req.headers.get('sec-fetch-site');
  if (site !== null) return site === 'same-origin' || site === 'none';
  const origem = req.headers.get('origin');
  if (origem === null) return true;
  try {
    return new URL(origem).host === new URL(req.url).host;
  } catch {
    return false;
  }
}
