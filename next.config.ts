import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['dd-trace', 'mongoose', '@google-cloud/vertexai'],
};

export default nextConfig;