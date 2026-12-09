import * as Sentry from "@sentry/nextjs"

import { sentryOptions } from "@/lib/sentry-options"

// Browser SDK: errors, tracing, and Session Replay (text and inputs are masked by default).
Sentry.init({
  ...sentryOptions,
  integrations: [Sentry.replayIntegration()],
  // 10% of sessions, plus every session that hits an error.
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
})

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
