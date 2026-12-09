import "server-only"

import { blockMatches, type BlockEntry } from "@/lib/admin/blocklist"
import { formatKobo } from "@/lib/money"
import type { OrderStatus } from "@/lib/order-status"
import { allOrders, type Order } from "@/lib/orders"

/**
 * Orders held for a check before delivery. Built from the orders stand-in;
 * the backend's review API will return the same.
 */

export type CustomerHistory = {
  placed: number
  paid: number
  delivered: number
  refunded: number
  failed: number
  disputed: number
  firstSeen: number
}

export type ReviewItem = {
  order: Order
  /** When it was held. */
  heldAt: number
  /** The reason in numbers, e.g. "₦500 short of ₦6,000". */
  detail: string
  history: CustomerHistory
  matches: BlockEntry[]
}

const UNPAID: OrderStatus[] = ["CREATED", "AWAITING_PAYMENT", "EXPIRED", "PAYMENT_FAILED"]

function heldAt(order: Order): number {
  return order.events.findLast((event) => event.status === "FLAGGED_FOR_REVIEW")?.at ?? order.createdAt
}

export function customerHistory(email: string): CustomerHistory {
  const theirs = allOrders().filter((order) => order.email === email)
  const count = (statuses: OrderStatus[]) => theirs.filter((order) => statuses.includes(order.status)).length
  return {
    placed: theirs.length,
    paid: theirs.filter((order) => !UNPAID.includes(order.status)).length,
    delivered: count(["DELIVERED"]),
    refunded: count(["REFUND_PENDING", "REFUNDED"]),
    failed: count(["DELIVERY_FAILED"]),
    disputed: count(["DISPUTED"]),
    firstSeen: Math.min(...theirs.map((order) => order.createdAt)),
  }
}

function detail(order: Order, history: CustomerHistory, matches: BlockEntry[]): string {
  const paid = order.paidKobo ?? order.payment?.amountKobo ?? order.totalKobo
  switch (order.reviewReason) {
    case "underpaid":
      return `Paid ${formatKobo(paid)}: ${formatKobo(order.totalKobo - paid)} short of the ${formatKobo(order.totalKobo)} total.`
    case "overpaid":
      return `Paid ${formatKobo(paid)}: ${formatKobo(paid - order.totalKobo)} more than the ${formatKobo(order.totalKobo)} total.`
    case "late_payment": {
      const late = Math.max(1, Math.round((heldAt(order) - order.expiresAt) / 60_000))
      return `Paid ${late} min after the order expired. The price may have changed since.`
    }
    case "first_large":
      return `First order from this customer, for ${formatKobo(order.totalKobo)}.`
    case "velocity": {
      const since = heldAt(order) - 24 * 60 * 60_000
      const recent = allOrders().filter((o) => o.email === order.email && o.createdAt >= since).length
      return `${recent} orders from this email in the last 24 hours (${history.paid} paid in total).`
    }
    case "blocklist":
      return matches.length
        ? `Matches ${matches.map((m) => `${m.field} (${m.kind === "block" ? "blocked" : "watched"})`).join(", ")}.`
        : "Matched the blocklist when it was paid."
    default:
      return "Held for a check."
  }
}

/** Held orders, longest waiting first. */
export function reviewQueue(): ReviewItem[] {
  return allOrders()
    .filter((order) => order.status === "FLAGGED_FOR_REVIEW")
    .map((order) => {
      const history = customerHistory(order.email)
      const matches = blockMatches({ email: order.email, phone: order.phone, username: order.username })
      return { order, heldAt: heldAt(order), detail: detail(order, history, matches), history, matches }
    })
    .sort((a, b) => a.heldAt - b.heldAt)
}

export function reviewCount(): number {
  return allOrders().filter((order) => order.status === "FLAGGED_FOR_REVIEW").length
}
