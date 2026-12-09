import { NextResponse } from "next/server"

import { queueSnapshot } from "@/lib/admin/queue"
import { getStaff } from "@/lib/admin/session"

/** The queue screen polls this every few seconds. */
export async function GET() {
  const staff = await getStaff()
  if (!staff) return NextResponse.json({ error: "signed_out" }, { status: 401, headers: { "cache-control": "no-store" } })
  if (staff.role !== "admin" && staff.role !== "operator") {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: { "cache-control": "no-store" } })
  }
  return NextResponse.json(queueSnapshot(staff, Date.now()), { headers: { "cache-control": "no-store" } })
}
