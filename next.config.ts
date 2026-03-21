import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'bytescale.app-source.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.upcdn.io',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
