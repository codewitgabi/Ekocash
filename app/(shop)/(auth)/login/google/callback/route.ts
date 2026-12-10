import { NextResponse, type NextRequest } from "next/server"

import { safeNextPath } from "@/lib/auth/next-path"
import { startSession } from "@/lib/auth/session"
import { backend } from "@/lib/backend"

type Exchanged = { token: string; expiresAt: string; profileComplete: boolean }

/**
 * Where the backend sends people back after Google (see auth.md, "Google
 * sign-in"). Swaps the one-time ticket for a session, then carries on as
 * after a verified email code.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const ticket = params.get("ticket")
  const next = safeNextPath(params.get("next"))
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url))

  if (!ticket) return to("/login?error=google_failed")
  const res = await backend<Exchanged>("/auth/customer/google/exchange", { method: "POST", body: { ticket } })
  if (!res.ok) return to("/login?error=google_failed")

  await startSession(res.data.token, res.data.expiresAt)
  const nextQuery = next ? `?next=${encodeURIComponent(next)}` : ""
  return to(res.data.profileComplete ? (next ?? "/packages") : `/welcome${nextQuery}`)
}
