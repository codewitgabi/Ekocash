import { NextResponse, type NextRequest } from "next/server"

import { recordAudit } from "@/lib/admin/audit"
import { parseReportRange } from "@/lib/admin/report-range"
import { buildReport } from "@/lib/admin/reports"
import { getStaff } from "@/lib/admin/session"
import { toCsv } from "@/lib/csv"

/** The daily summary for a range, as CSV. Admins and the reporting role. */
export async function GET(request: NextRequest) {
  const staff = await getStaff()
  if (!staff || !["admin", "reporting"].includes(staff.role)) return new NextResponse(null, { status: staff ? 403 : 401 })

  const now = Date.now()
  const range = parseReportRange(Object.fromEntries(request.nextUrl.searchParams), now)
  const { days } = buildReport(range, now)
  const naira = (kobo: number | null) => (kobo === null ? null : (kobo / 100).toFixed(2))
  const rate = (r: number | null) => (r === null ? null : r.toFixed(4))

  const csv = toCsv(
    ["date_lagos", "paid_orders", "revenue_naira", "margin_naira", "refunded_orders", "refund_rate", "delivered", "failed", "failure_rate", "median_delivery_minutes", "float_end_units"],
    days.map((d) => [d.date, d.paidOrders, naira(d.revenueKobo), naira(d.marginKobo), d.refunded, rate(d.refundRate), d.delivered, d.failed, rate(d.failureRate), d.medianDeliveryMinutes, d.floatEnd])
  )
  recordAudit({ actor: { id: staff.id, name: staff.name }, action: "reports.exported", summary: `Exported the daily summary ${range.from} to ${range.to}` })
  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="daily-summary-${range.from}-to-${range.to}.csv"`,
      "cache-control": "no-store",
    },
  })
}
