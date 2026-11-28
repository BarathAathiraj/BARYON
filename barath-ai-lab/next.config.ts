import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Hide the floating Next.js badge that appears in `npm run dev`.
  devIndicators: false,
  transpilePackages: ["three"],
};

export default nextConfig;
