import { NextResponse, type NextRequest } from "next/server"

import { safeNextPath } from "@/lib/auth/next-path"

/** Hands off to the backend's Google sign-in (GOOGLE_AUTH_URL). */
export function GET(request: NextRequest) {
  const next = safeNextPath(request.nextUrl.searchParams.get("next"))
  const start = process.env.GOOGLE_AUTH_URL
  if (!start) return NextResponse.redirect(new URL("/login", request.url))

  const url = new URL(start)
  if (next) url.searchParams.set("next", next)
  return NextResponse.redirect(url)
}
