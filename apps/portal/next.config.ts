import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@compazplay/registry", "@compazplay/sso"],
};

export default nextConfig;
