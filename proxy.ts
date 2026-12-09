import { NextResponse, type NextRequest } from "next/server"

/**
 * Maintenance switch. With MAINTENANCE_MODE=on every page shows
 * /maintenance (the URL stays the same); turned off, /maintenance itself
 * goes home. API routes, static files and images pass straight through.
 */
export function proxy(request: NextRequest) {
  const on = process.env.MAINTENANCE_MODE === "on"
  const atMaintenance = request.nextUrl.pathname === "/maintenance"

  if (on && !atMaintenance) return NextResponse.rewrite(new URL("/maintenance", request.url))
  if (!on && atMaintenance) return NextResponse.redirect(new URL("/", request.url))
  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
}
