import "server-only"

import { io } from "next/cache"

import { startOfLagosDay } from "@/lib/admin/overview"
import { formatKobo } from "@/lib/money"
import { ordersFor } from "@/lib/orders"
import type { OrderLimits } from "@/lib/settings"

export type LimitCheck =
  | { status: "ok" }
  | { status: "near"; message: string }
  | { status: "over"; message: string }

const NEAR = 0.8

/** Checks a new order against the first-order, per-order and daily caps. */
export async function checkOrderLimits(email: string, priceKobo: number, limits: OrderLimits): Promise<LimitCheck> {
  await io() // "today" is per request, never prerendered
  const orders = ordersFor(email)
  const startOfDay = startOfLagosDay(Date.now())
  const spentToday = orders.filter((o) => o.createdAt >= startOfDay).reduce((sum, o) => sum + o.priceKobo, 0)

  const caps = [
    { max: orders.length === 0 ? limits.firstOrderMaxKobo : null, label: "First orders are capped at" },
    { max: limits.perOrderMaxKobo, label: "Each order is capped at" },
  ]
  for (const { max, label } of caps) {
    if (max !== null && priceKobo > max) {
      return { status: "over", message: `${label} ${formatKobo(max)}. Pick a smaller package.` }
    }
  }

  const daily = limits.dailyMaxKobo
  if (daily !== null) {
    const after = spentToday + priceKobo
    if (after > daily) {
      return {
        status: "over",
        message: `This would take you past today's limit of ${formatKobo(daily)}. You can order again tomorrow, or pick a smaller package.`,
      }
    }
    if (after >= daily * NEAR) {
      return { status: "near", message: `After this order you'll have ${formatKobo(daily - after)} left of today's ${formatKobo(daily)} limit.` }
    }
  }
  return { status: "ok" }
}
