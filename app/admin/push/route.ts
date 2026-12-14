import type { NextRequest } from "next/server"

import { pushPublicKey, readSubscription, removePushSubscription, savePushSubscription } from "@/lib/admin/push"

/**
 * This device's push subscription (STAFF_ALERTS_API_HANDOFF.md). A route, not a
 * server action, because the service worker calls it too when the browser
 * renews a subscription. Same-origin requests only.
 */

const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  })

/** Browsers mark cross-site requests; refuse anything that isn't from this site (pages or the service worker). */
const fromThisSite = (request: NextRequest) => request.headers.get("sec-fetch-site") === "same-origin"

async function body(request: NextRequest): Promise<unknown> {
  return request.json().catch(() => null)
}

/** The key to subscribe with. 503 while push isn't available. */
export async function GET() {
  const { status, key } = await pushPublicKey()
  if (key) return json(200, { vapidPublicKey: key })
  return json(status === 401 || status === 403 ? status : 503)
}

/** Saves this device. Answers with the current key, so the page can tell a stale subscription. */
export async function PUT(request: NextRequest) {
  if (!fromThisSite(request)) return json(403)
  const sub = readSubscription(await body(request))
  if (!sub) return json(422)
  const res = await savePushSubscription(sub)
  if (res.ok) return json(200, { vapidPublicKey: res.data.vapidPublicKey })
  return json([401, 403, 422].includes(res.status) ? res.status : 503)
}

export async function DELETE(request: NextRequest) {
  if (!fromThisSite(request)) return json(403)
  const value = (await body(request)) as { endpoint?: unknown } | null
  const endpoint = typeof value?.endpoint === "string" ? value.endpoint.slice(0, 1024) : ""
  if (!endpoint.startsWith("https://")) return json(422)
  const res = await removePushSubscription(endpoint)
  return json(res.ok ? 204 : res.status === 401 ? 401 : 503)
}
