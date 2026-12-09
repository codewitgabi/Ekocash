import "server-only"

import { ORDER_PAGE_SIZE, STATUS_FILTERS, type OrderFilters } from "@/lib/admin/order-filters"
import type { Staff } from "@/lib/admin/staff"
import type { OrderStatus } from "@/lib/order-status"
import { allOrders, type Order } from "@/lib/orders"

/**
 * Staff order search over the orders stand-in. The backend's orders API
 * will search, filter and page on its side.
 */

const LAGOS_OFFSET_MS = 60 * 60_000
const DAY_MS = 24 * 60 * 60_000

/** "2026-12-09" → midnight that day in Lagos. */
function lagosMidnight(date: string): number {
  const [y, m, d] = date.split("-").map(Number)
  return Date.UTC(y, m - 1, d) - LAGOS_OFFSET_MS
}

/** Admins see every order; operators only those they claimed, delivered or failed. */
export function canSeeOrder(staff: Staff, order: Order): boolean {
  if (staff.role === "admin") return true
  if (staff.role !== "operator") return false
  return [order.claim?.staffId, order.delivery?.staffId, order.failure?.staffId, order.lapsedClaimStaffId].includes(staff.id)
}

export function operatorOf(order: Order): string | null {
  return order.delivery?.staffName ?? order.failure?.staffName ?? order.claim?.staffName ?? null
}

function operatorIdOf(order: Order): string | null {
  return order.delivery?.staffId ?? order.failure?.staffId ?? order.claim?.staffId ?? null
}

/** "adaeze@gmail.com" → "ad•••@gmail.com", for operators. */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@")
  return `${name.slice(0, 2)}•••@${domain ?? ""}`
}

function matches(order: Order, filters: OrderFilters): boolean {
  const statuses: readonly OrderStatus[] | null = STATUS_FILTERS.find((f) => f.value === filters.status)?.statuses ?? null
  if (statuses && !statuses.includes(order.status)) return false
  if (filters.method !== "all" && order.paymentMethod !== filters.method) return false
  if (filters.from && order.createdAt < lagosMidnight(filters.from)) return false
  if (filters.to && order.createdAt >= lagosMidnight(filters.to) + DAY_MS) return false
  if (filters.operator && operatorIdOf(order) !== filters.operator) return false
  if (filters.q) {
    const q = filters.q.toLowerCase()
    const fields = [order.ref, order.email, order.username, order.payment?.gatewayRef ?? ""]
    if (!fields.some((field) => field.toLowerCase().includes(q))) return false
  }
  return true
}

/** Every matching order this staff member may see, newest first. */
export function findOrders(staff: Staff, filters: OrderFilters): Order[] {
  return allOrders().filter((order) => canSeeOrder(staff, order) && matches(order, filters))
}

export function pageOfOrders(staff: Staff, filters: OrderFilters) {
  const all = findOrders(staff, filters)
  const pageCount = Math.max(1, Math.ceil(all.length / ORDER_PAGE_SIZE))
  const page = Math.min(filters.page, pageCount)
  return { orders: all.slice((page - 1) * ORDER_PAGE_SIZE, page * ORDER_PAGE_SIZE), total: all.length, page, pageCount }
}

/** Paid orders and all orders for this customer. */
export function customerOrderCounts(email: string): { paid: number; total: number } {
  const theirs = allOrders().filter((order) => order.email === email)
  const unpaid: OrderStatus[] = ["CREATED", "AWAITING_PAYMENT", "EXPIRED", "PAYMENT_FAILED"]
  return { paid: theirs.filter((order) => !unpaid.includes(order.status)).length, total: theirs.length }
}
