import { NextResponse } from "next/server"

import { getStaff } from "@/lib/admin/session"

/**
 * The daily summary as CSV. Comes from the backend's reports API
 * (GET /admin/reports/export), which isn't connected yet.
 */
export async function GET() {
  const staff = await getStaff().catch(() => null)
  if (!staff || !["admin", "reporting"].includes(staff.role)) return new NextResponse(null, { status: staff ? 403 : 401 })
  return NextResponse.json({ error: "Reports aren't available yet." }, { status: 503 })
}
