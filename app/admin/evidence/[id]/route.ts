import { NextResponse } from "next/server"

import { findEvidence } from "@/lib/admin/evidence"
import { getStaff } from "@/lib/admin/session"
import { findOrder } from "@/lib/orders"

/** A dispute evidence file, for admins. Shown in the browser (images and PDFs). */
export async function GET(_request: Request, { params }: RouteContext<"/admin/evidence/[id]">) {
  const staff = await getStaff()
  if (!staff) return new NextResponse(null, { status: 401 })
  if (staff.role !== "admin") return new NextResponse(null, { status: 404 })

  const file = findEvidence((await params).id)
  const order = file ? findOrder(file.orderRef) : null
  const ref = order?.evidence.find((e) => e.id === file?.id)
  if (!file || !ref) return new NextResponse(null, { status: 404 })

  const ascii = ref.name.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'")
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "content-type": file.type,
      "content-disposition": `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(ref.name)}`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      // Images can't run anything; a strict policy would also block the browser's own PDF viewer.
      ...(file.type.startsWith("image/") ? { "content-security-policy": "default-src 'none'" } : {}),
    },
  })
}
