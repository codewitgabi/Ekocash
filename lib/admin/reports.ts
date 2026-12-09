import "server-only"

import { floatAccounts, ledgerEntries } from "@/lib/admin/float"
import { addDays, dayStart, type ReportRange } from "@/lib/admin/report-range"
import type { OrderStatus } from "@/lib/order-status"
import { allOrders, type Order } from "@/lib/orders"

/**
 * Daily numbers for the reports page, from the orders and float stand-ins.
 * The backend's reports API will return the same rows.
 *
 * - Revenue: what customers paid, on the Lagos day they paid.
 * - Margin: revenue minus what the order's Game Naira cost (average cost of
 *   top-ups recorded with a cost up to then); refunded orders left out.
 * - Refund rate: of orders paid that day, the share refunded since.
 * - Failure rate: of deliveries finished that day, the share that failed.
 * - Median delivery: paid to delivered, for orders delivered that day.
 * - Float: Game Naira across all accounts at the end of the day.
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

const UNPAID: OrderStatus[] = ["CREATED", "AWAITING_PAYMENT", "EXPIRED", "PAYMENT_FAILED"]
const REFUNDED: OrderStatus[] = ["REFUND_PENDING", "REFUNDED"]
const DAY_MS = 24 * 60 * 60_000

const firstAt = (order: Order, statuses: OrderStatus[]) => order.events.find((e) => statuses.includes(e.status))?.at ?? null
const paidAt = (order: Order) => firstAt(order, ["PAID", "QUEUED", "FLAGGED_FOR_REVIEW"])

function median(values: number[]): number | null {
  if (!values.length) return null
  const s = [...values].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2)
}

/** Weighted average cost per Game Naira unit, in kobo, of top-ups with a cost recorded by `at`. */
function unitCostAt(at: number): number | null {
  let units = 0
  let cost = 0
  for (const e of ledgerEntries()) {
    if (e.at > at) break
    if (e.type === "topup" && typeof e.costKobo === "number") {
      units += e.units
      cost += e.costKobo
    }
  }
  return units ? cost / units : null
}

/** Total balance across accounts just before `at`. */
function floatBalanceAt(at: number): number {
  let balance = 0
  for (const e of ledgerEntries()) {
    if (e.at >= at) break
    if (e.type === "topup" || e.type === "adjustment") balance += e.units
    if (e.type === "delivery") balance -= e.units
  }
  return balance
}

function summarise(orders: Order[], from: number, to: number, withFloat: boolean): ReportTotals {
  const paid = orders.filter((o) => {
    const at = paidAt(o)
    return at !== null && at >= from && at < to && !UNPAID.includes(o.status)
  })
  const finished = orders.filter((o) => {
    const at = o.delivery?.at ?? o.failure?.at ?? null
    return at !== null && at >= from && at < to
  })
  const delivered = finished.filter((o) => o.delivery && o.delivery.at >= from && o.delivery.at < to)
  const failed = finished.length - delivered.length
  const refunded = paid.filter((o) => REFUNDED.includes(o.status)).length

  let marginKobo: number | null = 0
  for (const o of paid) {
    if (REFUNDED.includes(o.status)) continue
    const cost = unitCostAt(paidAt(o)!)
    if (cost === null) {
      marginKobo = null
      break
    }
    marginKobo += (o.paidKobo ?? o.totalKobo) - o.units * cost
  }

  return {
    paidOrders: paid.length,
    revenueKobo: paid.reduce((sum, o) => sum + (o.paidKobo ?? o.totalKobo), 0),
    marginKobo: paid.length === 0 ? 0 : marginKobo === null ? null : Math.round(marginKobo),
    refunded,
    refundRate: paid.length ? refunded / paid.length : null,
    delivered: delivered.length,
    failed,
    failureRate: finished.length ? failed / finished.length : null,
    medianDeliveryMinutes: median(delivered.map((o) => (o.delivery!.at - (paidAt(o) ?? o.delivery!.at)) / 60_000)),
    floatEnd: withFloat ? floatBalanceAt(to) : null,
  }
}

export type Report = { days: DayRow[]; totals: ReportTotals; previous: ReportTotals; previousRange: { from: string; to: string } }

export function buildReport(range: ReportRange, now: number): Report {
  const orders = allOrders()
  const withFloat = floatAccounts().length > 0
  const days: DayRow[] = []
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    const start = dayStart(day)
    days.push({ date: day, ...summarise(orders, start, Math.min(start + DAY_MS, now), withFloat) })
  }
  const from = dayStart(range.from)
  const to = Math.min(dayStart(range.to) + DAY_MS, now)
  const previousRange = { from: addDays(range.from, -range.days), to: addDays(range.from, -1) }
  return {
    days,
    totals: summarise(orders, from, to, withFloat),
    previous: summarise(orders, dayStart(previousRange.from), from, withFloat),
    previousRange,
  }
}

