import { NextResponse, type NextRequest } from "next/server"

import { parseOrderFilters } from "@/lib/admin/order-filters"
import { exportOrders } from "@/lib/admin/orders"

/** The filtered orders as CSV, streamed from the backend (admins; it writes the audit entry). */
export async function GET(request: NextRequest) {
  const res = await exportOrders(parseOrderFilters(Object.fromEntries(request.nextUrl.searchParams)))
  if (!res) return new NextResponse(null, { status: 401 })
  if (!res.ok) return new NextResponse(null, { status: res.status === 401 || res.status === 403 ? res.status : 503 })
  return new NextResponse(res.body, {
    headers: {
      "content-type": res.headers.get("content-type") ?? "text/csv; charset=utf-8",
      "content-disposition": res.headers.get("content-disposition") ?? 'attachment; filename="ekocash-orders.csv"',
      "cache-control": "no-store",
    },
  })
}
