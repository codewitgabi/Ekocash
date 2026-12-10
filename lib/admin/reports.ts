import "server-only"

import type { ReportRange } from "@/lib/admin/report-range"

/**
 * Daily numbers for the reports page. They come from the backend's reports
 * API (reports-audit-handoff.md), which isn't connected yet: orders, payments
 * and the float now live in the backend, so nothing here can count them.
 * The page says so instead of showing zeros.
 */

export type DayRow = {
  date: string
  paidOrders: number
  revenueKobo: number
  marginKobo: number | null
  refunded: number
  refundRate: number | null
  delivered: number
  failed: number
  failureRate: number | null
  medianDeliveryMinutes: number | null
  floatEnd: number | null
}

export type ReportTotals = Omit<DayRow, "date">

export type Report = { days: DayRow[]; totals: ReportTotals; previous: ReportTotals; previousRange: { from: string; to: string } }

/** The report for a range, or null until the reports API is connected. */
export async function buildReport(range: ReportRange): Promise<Report | null> {
  void range
  return null
}
