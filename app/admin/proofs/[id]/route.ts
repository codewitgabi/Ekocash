import { NextResponse } from "next/server"

import { staffRaw } from "@/lib/admin/api"

/**
 * A delivery screenshot. An <img> can't send the staff token, so this route
 * fetches it from the backend (which checks who may see it) and passes it on.
 */
export async function GET(_request: Request, { params }: RouteContext<"/admin/proofs/[id]">) {
  const res = await staffRaw(`/admin/proofs/${encodeURIComponent((await params).id)}`)
  if (!res) return new NextResponse(null, { status: 401 })
  if (!res.ok) return new NextResponse(null, { status: res.status === 503 ? 503 : res.status === 401 ? 401 : 404 })
  return new NextResponse(res.body, {
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/octet-stream",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'",
      "content-disposition": "inline",
    },
  })
}
