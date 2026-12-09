import "server-only"

import type { OrderStatus } from "@/lib/order-status"
import { allOrders, type Order } from "@/lib/orders"

/**
 * Today's numbers for the overview. Computed from the orders stand-in; the
 * backend's reports API will return these directly.
 */

const LAGOS_OFFSET_MS = 60 * 60_000 // UTC+1, no daylight saving

/** Midnight today in Lagos, as a timestamp. */
export function startOfLagosDay(now: number): number {
  const day = 24 * 60 * 60_000
  return Math.floor((now + LAGOS_OFFSET_MS) / day) * day - LAGOS_OFFSET_MS
}

function firstAt(order: Order, statuses: OrderStatus[]): number | null {
  return order.events.find((event) => statuses.includes(event.status))?.at ?? null
}

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export type TodayStats = {
  paidOrders: number
  revenueKobo: number
  inQueue: number
  delivering: number
  medianDeliveryMinutes: number | null
  needsAttention: number
}

export function todayStats(now: number): TodayStats {
  const since = startOfLagosDay(now)
  const orders = allOrders()

  const paidToday = orders.filter((order) => (firstAt(order, ["PAID", "QUEUED", "FLAGGED_FOR_REVIEW"]) ?? 0) >= since)
  const deliveryMinutes = orders.flatMap((order) => {
    const deliveredAt = firstAt(order, ["DELIVERED"])
    const paidAt = firstAt(order, ["PAID", "QUEUED"])
    return deliveredAt && paidAt && deliveredAt >= since ? [(deliveredAt - paidAt) / 60_000] : []
  })
  const count = (statuses: OrderStatus[]) => orders.filter((order) => statuses.includes(order.status)).length
  const medianMinutes = median(deliveryMinutes)

  return {
    paidOrders: paidToday.length,
    revenueKobo: paidToday.reduce((sum, order) => sum + (order.paidKobo ?? order.totalKobo), 0),
    inQueue: count(["PAID", "QUEUED"]),
    delivering: count(["DELIVERING"]),
    medianDeliveryMinutes: medianMinutes === null ? null : Math.round(medianMinutes),
    needsAttention: count(["FLAGGED_FOR_REVIEW", "DELIVERY_FAILED", "DISPUTED"]),
  }
}
