import { NextResponse } from "next/server"

import { refPath } from "@/lib/admin/api"
import { privateImage } from "@/lib/admin/private-image"

/** What the game showed when one send of an order failed. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/screenshots/attempts/[ref]/[n]">) {
  const { ref, n } = await params
  if (!/^\d{1,6}$/.test(n)) return new NextResponse(null, { status: 404 })
  return privateImage(`/admin/deliveries/${refPath(ref)}/attempts/${n}/screenshot`)
}
