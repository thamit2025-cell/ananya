import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Standalone output only for Docker builds; Vercel uses its default output.
  ...(process.env.DOCKER_BUILD === "1" ? { output: "standalone" as const } : {}),
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;