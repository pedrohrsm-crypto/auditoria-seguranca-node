import type { NextConfig } from 'next';
import { modoSeguro } from './lib/modo';

// F-03 (modo `seguro`): o Next copia para o JS do navegador, NO BUILD, toda `NEXT_PUBLIC_*` citada no código do
// cliente. O checkout do modo `vulneravel` cita `NEXT_PUBLIC_PAGAMENTOS_CHAVE` (linha marcada `FALHA PLANTADA F-03`);
// num build do modo `seguro`, a variável é retirada do ambiente antes da compilação e o bundle sai sem ela, mesmo
// que alguém a tenha definido. No modo `seguro` a chave vive só no servidor (`PAGAMENTOS_CHAVE`,
// `lib/pagamentos-chave.ts`). Consequência: a F-03 é decidida pelo `APP_MODO` do BUILD (ver docs/falhas/F-03.md).
if (modoSeguro()) {
  delete process.env.NEXT_PUBLIC_PAGAMENTOS_CHAVE;
}

// Cabeçalhos de segurança (SEG-C-10), nos dois modos: não fazem parte de nenhuma falha plantada.
const CABECALHOS_SEGURANCA = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  // O build do teste da F-03 vai para uma pasta própria (`.next-teste/<modo>`), para não deixar em `.next/` um
  // build com a marca de teste (herdado da revisão do PR #15). Fora dos testes, fica o padrão `.next`.
  distDir: process.env.NEXT_DIST_DIR_TESTE || '.next',
  // Módulos de servidor ficam fora do bundle (o `node:sqlite` é do próprio Node e já fica de fora).
  serverExternalPackages: ['jsonwebtoken'],
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: CABECALHOS_SEGURANCA }];
  },
};

export default nextConfig;
