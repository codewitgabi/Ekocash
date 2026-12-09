import type { BrowserOptions } from "@sentry/nextjs"

/**
 * Options shared by the browser, server and edge Sentry SDKs.
 *
 * Privacy (NDPA): no automatic user info, no cookies (the session cookie is a
 * sign-in token), no request or response bodies (forms hold emails, phone
 * numbers and usernames) and no Cookie header.
 */
export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // Vercel sets NEXT_PUBLIC_VERCEL_ENV ("production" or "preview") for Next.js
  // builds, so preview deploys are kept apart from production in Sentry.
  // The release is set at build time from the Git commit.
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
  // Every trace locally so you can see one when testing; 10% in production.
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpBodies: [],
    httpHeaders: { request: { deny: ["cookie"] } },
  },
} satisfies BrowserOptions
