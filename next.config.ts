import path from "node:path";
import type { NextConfig } from "next";

const sharedWorkspaceRoot = path.resolve(__dirname, "..");

const isDev = process.env.NODE_ENV !== "production";
const enableHsts = process.env.ENABLE_HSTS === "true";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(enableHsts
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
    "192.168.43.144",
    "*.*.*.*",
    "*.test",
    "*.local",
  ],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/number-verification/v2/verify",
        destination: "/api/camara/number-verification/v2/verify",
      },
      {
        source: "/sim-swap/v2/check",
        destination: "/api/camara/sim-swap/v2/check",
      },
      {
        source: "/sim-swap/v2/retrieve-date",
        destination: "/api/camara/sim-swap/v2/retrieve-date",
      },
      {
        source: "/number-recycling/v1/check",
        destination: "/api/camara/number-recycling/v1/check",
      },
      {
        source: "/kyc-tenure/v1/check",
        destination: "/api/camara/kyc-tenure/v1/check",
      },
      {
        source: "/oauth/token",
        destination: "/api/oauth/token",
      },
      {
        source: "/oauth/bc-authorize",
        destination: "/api/oauth/bc-authorize",
      },
    ];
  },
  outputFileTracingRoot: sharedWorkspaceRoot,
  turbopack: {
    root: sharedWorkspaceRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
