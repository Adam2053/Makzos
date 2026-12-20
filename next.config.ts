import type { NextConfig } from "next";

const launchHost = { type: "host", value: "launch\\.makzos\\.com" } as const;

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/",
          missing: [launchHost],
          destination: "/plain-makhana.html",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    const storefrontHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];

    return [
      { source: "/", missing: [launchHost], headers: storefrontHeaders },
      { source: "/plain-makhana.html", headers: storefrontHeaders },
    ];
  },
};

export default nextConfig;
