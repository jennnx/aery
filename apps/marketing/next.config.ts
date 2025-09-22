import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@aery/ui'],
  output: 'export',
};

export default nextConfig;
