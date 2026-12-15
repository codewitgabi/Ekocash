import type { NextConfig } from "next"
import { withSentryConfig } from "@sentry/nextjs/config"

const nextConfig: NextConfig = {
  // The end-to-end tests run their own dev server with its own build folder, so it can run beside a regular one.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    // The backend's "delivery paused" email links here.
    return [{ source: "/admin/delivery", destination: "/admin/deliveries", permanent: false }]
  },
  async headers() {
    return [
      {
        // The staff console's service worker: always fetched fresh, so fixes reach devices at once.
        source: "/admin/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ]
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default withSentryConfig(nextConfig, {
  org: "codewitgabi",
  project: "ekocash",
  // Uploads source maps at build time so production stack traces stay
  // readable. Set SENTRY_AUTH_TOKEN where production builds run; never commit it.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  widenClientFileUpload: true,
  // Only print source map upload logs in CI.
  silent: !process.env.CI,
})
