import * as Sentry from "@sentry/nextjs"

import { sentryOptions } from "@/lib/sentry-options"

// Edge runtime SDK.
Sentry.init(sentryOptions)
