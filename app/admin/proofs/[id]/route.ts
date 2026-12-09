import { NextResponse } from "next/server"

import { canSeeOrder } from "@/lib/admin/orders"
import { findProofImage } from "@/lib/admin/proofs"
import { getStaff } from "@/lib/admin/session"
import { findOrder } from "@/lib/orders"

/** A delivery screenshot, for staff who can see its order. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/proofs/[id]">) {
  const staff = await getStaff()
  if (!staff) return new NextResponse(null, { status: 401 })
  const image = findProofImage((await params).id)
  const order = image ? findOrder(image.orderRef) : null
  if (!image || !order || !canSeeOrder(staff, order)) return new NextResponse(null, { status: 404 })

  return new NextResponse(new Uint8Array(image.bytes), {
    headers: {
      "content-type": image.type,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'",
    },
  })
}
