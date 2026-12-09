import * as Sentry from "@sentry/nextjs"

import { sentryOptions } from "@/lib/sentry-options"

// Node.js server SDK: server components, route handlers and server actions.
Sentry.init(sentryOptions)
