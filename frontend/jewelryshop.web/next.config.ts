import type { NextConfig } from "next";

const apiOrigin =
  process.env.BACKEND_API_URL?.trim().replace(/\/$/, "") ??
  process.env.API_ORIGIN?.trim().replace(/\/$/, "") ??
  "http://localhost:5059";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;