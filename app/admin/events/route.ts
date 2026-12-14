import type { NextRequest } from "next/server"

import { staffToken } from "@/lib/admin/session"
import { backendStream } from "@/lib/backend"

/**
 * Live staff alerts (STAFF_ALERTS_API_HANDOFF.md, "Live stream"): the
 * backend's server-sent events, passed through so the staff token stays on
 * the server. The backend ends each stream after about 290 seconds, inside
 * maxDuration, and the console reconnects with Last-Event-ID.
 */

export const maxDuration = 300

const plain = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } })

export async function GET(request: NextRequest) {
  const token = await staffToken()
  if (!token) return plain(401)

  const lastEventId = request.headers.get("last-event-id")?.slice(0, 128)
  const upstream = await backendStream("/admin/events", {
    token,
    signal: request.signal,
    headers: lastEventId ? { "last-event-id": lastEventId } : undefined,
  })
  if (!upstream) return plain(503)
  // 401 session over, 403 a role without alerts, 404 an older backend: the console stops on these.
  if (!upstream.ok || !upstream.body) return plain([401, 403, 404].includes(upstream.status) ? upstream.status : 503)

  return new Response(upstream.body, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  })
}
