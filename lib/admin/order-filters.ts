import type { OrderStatus } from "@/lib/order-status"
import type { PaymentMethod } from "@/lib/order-types"

/** All-orders filters, read from and written to the URL. Shared by server and browser. */

export const ORDER_PAGE_SIZE = 25

export const STATUS_FILTERS = [
  { value: "all", label: "All statuses", statuses: null },
  { value: "unpaid", label: "Waiting for payment", statuses: ["CREATED", "AWAITING_PAYMENT"] },
  { value: "queued", label: "Starting delivery", statuses: ["PAID", "QUEUED"] },
  { value: "delivering", label: "Delivering", statuses: ["DELIVERING"] },
  { value: "unconfirmed", label: "Unconfirmed", statuses: ["DELIVERY_UNCONFIRMED"] },
  { value: "on_hold", label: "On hold", statuses: ["DELIVERY_ON_HOLD"] },
  { value: "delivered", label: "Delivered", statuses: ["DELIVERED"] },
  { value: "flagged", label: "Flagged", statuses: ["FLAGGED_FOR_REVIEW"] },
  { value: "failed", label: "Delivery failed (older orders)", statuses: ["DELIVERY_FAILED"] },
  { value: "refunds", label: "Refunds", statuses: ["REFUND_PENDING", "REFUNDED"] },
  { value: "disputed", label: "Disputed", statuses: ["DISPUTED"] },
  { value: "closed", label: "Expired or not paid", statuses: ["EXPIRED", "PAYMENT_FAILED"] },
] as const satisfies readonly { value: string; label: string; statuses: readonly OrderStatus[] | null }[]

export const METHOD_FILTERS = [
  { value: "all", label: "Any method" },
  { value: "card", label: "Card" },
  { value: "ussd", label: "USSD" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "mobile_money", label: "Mobile money" },
] as const

export const CURRENCY_FILTERS = [
  { value: "all", label: "Any currency" },
  { value: "NGN", label: "Naira" },
  { value: "GHS", label: "Cedis" },
] as const

export type StatusFilter = (typeof STATUS_FILTERS)[number]["value"]

export type OrderFilters = {
  q: string
  status: StatusFilter
  method: "all" | PaymentMethod
  currency: (typeof CURRENCY_FILTERS)[number]["value"]
  /** YYYY-MM-DD, Lagos time; "" for no limit. */
  from: string
  to: string
  page: number
}

type Params = Record<string, string | string[] | undefined>

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? ""
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))

export function parseOrderFilters(params: Params): OrderFilters {
  const status = one(params.status)
  const method = one(params.method)
  const currency = one(params.currency)
  const page = Number.parseInt(one(params.page), 10)
  return {
    q: one(params.q).trim().slice(0, 100),
    status: STATUS_FILTERS.some((f) => f.value === status) ? (status as StatusFilter) : "all",
    method: METHOD_FILTERS.some((f) => f.value === method) ? (method as OrderFilters["method"]) : "all",
    currency: CURRENCY_FILTERS.some((f) => f.value === currency) ? (currency as OrderFilters["currency"]) : "all",
    from: isDate(one(params.from)) ? one(params.from) : "",
    to: isDate(one(params.to)) ? one(params.to) : "",
    page: Number.isFinite(page) && page > 1 ? page : 1,
  }
}

/** The query string for these filters, leaving out defaults. */
export function filterQuery(filters: OrderFilters, change: Partial<OrderFilters> = {}): string {
  const next = { ...filters, ...change }
  const params = new URLSearchParams()
  if (next.q) params.set("q", next.q)
  if (next.status !== "all") params.set("status", next.status)
  if (next.method !== "all") params.set("method", next.method)
  if (next.currency !== "all") params.set("currency", next.currency)
  if (next.from) params.set("from", next.from)
  if (next.to) params.set("to", next.to)
  if (next.page > 1) params.set("page", String(next.page))
  const query = params.toString()
  return query ? `?${query}` : ""
}

export function hasFilters(filters: OrderFilters): boolean {
  return filterQuery({ ...filters, page: 1 }) !== ""
}
