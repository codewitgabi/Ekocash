import { isFinal } from "@/lib/order-types"
import type { OrderStatus } from "@/lib/order-status"

export const ORDER_FILTERS = [
  { id: "all", label: "All", empty: "No orders yet" },
  { id: "active", label: "Active", empty: "Nothing in progress" },
  { id: "delivered", label: "Delivered", empty: "No delivered orders yet" },
  { id: "refunded", label: "Refunded", empty: "No refunds" },
] as const

export type OrderFilter = (typeof ORDER_FILTERS)[number]["id"]

export const PAGE_SIZE = 20

export function parseFilter(value: unknown): OrderFilter {
  return ORDER_FILTERS.some((f) => f.id === value) ? (value as OrderFilter) : "all"
}

export function matchesFilter(status: OrderStatus, filter: OrderFilter): boolean {
  switch (filter) {
    case "active":
      return !isFinal(status)
    case "delivered":
      return status === "DELIVERED"
    case "refunded":
      return status === "REFUND_PENDING" || status === "REFUNDED"
    default:
      return true
  }
}

/** "/account/orders?filter=active&page=2", leaving out the defaults. */
export function ordersHref(filter: OrderFilter, page = 1): string {
  const params = new URLSearchParams()
  if (filter !== "all") params.set("filter", filter)
  if (page > 1) params.set("page", String(page))
  const query = params.toString()
  return query ? `/account/orders?${query}` : "/account/orders"
}
