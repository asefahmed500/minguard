import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['dd-trace', 'mongoose', '@google-cloud/vertexai'],
  transpilePackages: ['face-api.js'],
};

export default nextConfig;