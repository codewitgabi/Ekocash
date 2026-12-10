export const ORDER_FILTERS = [
  { id: "all", label: "All", empty: "No orders yet" },
  { id: "active", label: "Active", empty: "Nothing in progress" },
  { id: "delivered", label: "Delivered", empty: "No delivered orders yet" },
  { id: "refunded", label: "Refunded", empty: "No refunds" },
] as const

export type OrderFilter = (typeof ORDER_FILTERS)[number]["id"]

export function parseFilter(value: unknown): OrderFilter {
  return ORDER_FILTERS.some((f) => f.id === value) ? (value as OrderFilter) : "all"
}

/** The backend's name for each filter (GET /me/orders?filter=). */
export const BACKEND_FILTER = { all: "all", active: "active", delivered: "delivered", refunded: "refunds" } as const satisfies Record<
  OrderFilter,
  string
>

/** "/account/orders?filter=active&page=2", leaving out the defaults. */
export function ordersHref(filter: OrderFilter, page = 1): string {
  const params = new URLSearchParams()
  if (filter !== "all") params.set("filter", filter)
  if (page > 1) params.set("page", String(page))
  const query = params.toString()
  return query ? `/account/orders?${query}` : "/account/orders"
}
