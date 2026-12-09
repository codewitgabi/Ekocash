import { NextResponse, type NextRequest } from "next/server"

/**
 * Local development only (404 in production): the last login code "emailed"
 * to an address, for the end-to-end tests. Without LOGIN_CODE_WEBHOOK_URL,
 * development prints codes instead of sending them.
 *
 *   GET /api/dev/login-code?email=you@example.com
 */
export function GET(request: NextRequest) {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 })
  const email = request.nextUrl.searchParams.get("email")?.trim().toLowerCase() ?? ""
  const code = (globalThis as { __ekDevCodes?: Map<string, string> }).__ekDevCodes?.get(email)
  return code ? NextResponse.json({ code }, { headers: { "cache-control": "no-store" } }) : NextResponse.json({ error: "No code sent to that email." }, { status: 404 })
}
