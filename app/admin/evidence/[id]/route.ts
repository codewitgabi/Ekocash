import { NextResponse } from "next/server"

import { staffRaw } from "@/lib/admin/api"

/** A dispute evidence file, for admins: fetched from the backend with the staff token and passed on. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/evidence/[id]">) {
  const res = await staffRaw(`/admin/evidence/${encodeURIComponent((await params).id)}`)
  if (!res) return new NextResponse(null, { status: 401 })
  if (!res.ok) return new NextResponse(null, { status: res.status === 503 ? 503 : res.status === 401 ? 401 : 404 })

  const type = res.headers.get("content-type") ?? "application/octet-stream"
  return new NextResponse(res.body, {
    headers: {
      "content-type": type,
      "content-disposition": res.headers.get("content-disposition") ?? "inline",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      // Images can't run anything; a strict policy would also block the browser's own PDF viewer.
      ...(type.startsWith("image/") ? { "content-security-policy": "default-src 'none'" } : {}),
    },
  })
}
