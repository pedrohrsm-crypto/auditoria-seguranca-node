import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Módulos nativos ou de servidor ficam fora do bundle.
  serverExternalPackages: ['better-sqlite3', 'jsonwebtoken'],
  poweredByHeader: false,
};

export default nextConfig;
