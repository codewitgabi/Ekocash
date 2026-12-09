import { NextResponse, type NextRequest } from "next/server"

import { recordAudit } from "@/lib/admin/audit"
import { parseOrderFilters } from "@/lib/admin/order-filters"
import { findOrders, operatorOf } from "@/lib/admin/orders"
import { getStaff } from "@/lib/admin/session"
import { toCsv } from "@/lib/csv"

const lagosStamp = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Africa/Lagos",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
})

/** Admins only: every order matching the current filters, as CSV. */
export async function GET(request: NextRequest) {
  const staff = await getStaff()
  if (!staff || staff.role !== "admin") return new NextResponse(null, { status: staff ? 403 : 401 })

  const filters = parseOrderFilters(Object.fromEntries(request.nextUrl.searchParams))
  const orders = findOrders(staff, filters)
  const time = (ms: number | null | undefined) => (ms ? lagosStamp.format(ms) : null)

  const csv = toCsv(
    ["ref", "created_lagos", "email", "phone", "username", "package", "units", "amount_naira", "status", "payment_method", "flutterwave_id", "operator", "delivered_lagos"],
    orders.map((o) => [
      o.ref,
      time(o.createdAt),
      o.email,
      o.phone,
      o.username,
      o.packageName,
      o.units,
      (o.totalKobo / 100).toFixed(2),
      o.status,
      o.paymentMethod,
      o.payment?.gatewayRef,
      operatorOf(o),
      time(o.delivery?.at),
    ])
  )

  recordAudit({ actor: { id: staff.id, name: staff.name }, action: "orders.exported", summary: `Exported ${orders.length} orders to CSV` })
  const day = lagosStamp.format(Date.now()).slice(0, 10)
  // The byte-order mark makes Excel read the file as UTF-8.
  return new NextResponse(`﻿${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="orders-${day}.csv"`,
      "cache-control": "no-store",
    },
  })
}
