import "server-only"

import { io } from "next/cache"

/**
 * The current server time for this request, for countdowns. Awaits io()
 * first so the value is never baked into a prerendered page.
 */
export async function requestTime(): Promise<number> {
  await io()
  return Date.now()
}
