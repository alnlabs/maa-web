import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@society/contract"],
  async redirects() {
    return [
      { source: "/manage", destination: "/admin", permanent: true },
      { source: "/manage/:path*", destination: "/admin/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
