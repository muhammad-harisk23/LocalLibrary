import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: false,
  },

  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // In development, React dev runtime and Turbopack HMR client
              // use eval()/new Function() for hot module replacement and
              // component stack generation. CSP without 'unsafe-eval' blocks
              // these, causing ChunkLoadError. In production the optimized
              // bundles don't use eval(), so we keep the strict policy.
              isDev
                ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.vercel-insights.com"
                : "script-src 'self' 'unsafe-inline' https://cdn.vercel-insights.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' blob: data:",
              "font-src 'self'",
              isDev
                ? "connect-src 'self' ws: wss: https://cdn.vercel-insights.com https://*.vercel-insights.com"
                : "connect-src 'self' https://cdn.vercel-insights.com https://*.vercel-insights.com",
              "worker-src 'self' blob:",
              "frame-ancestors 'none'",
              "form-action 'self'",
              "object-src 'none'",
              "base-uri 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
