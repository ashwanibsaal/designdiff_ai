import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable standalone output for Docker
  output: 'standalone',
  
  // Configure environment variables validation
  experimental: {
    // Add any experimental features here
  },
};

export default nextConfig;
