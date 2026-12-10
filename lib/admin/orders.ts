import "server-only"

import { refPath, staffData, staffFind, staffRaw } from "@/lib/admin/api"
import { filterQuery, type OrderFilters } from "@/lib/admin/order-filters"
import { toAdminOrder, type AdminOrder, type AdminOrderDto } from "@/lib/admin/ops-types"
import { toMs } from "@/lib/backend"
import type { OrderStatus } from "@/lib/order-status"
import type { PaymentMethod } from "@/lib/order-types"

/**
 * Staff orders from the backend (OPERATIONS_API_HANDOFF.md, "Staff orders").
 * The backend decides who sees what: operators only get orders they handled,
 * with the email masked and no phone.
 */

export type AdminOrderListItem = {
  ref: string
  createdAt: number
  email: string
  username: string
  packageName: string
  units: number
  totalKobo: number
  status: OrderStatus
  paymentMethod: PaymentMethod | null
  /** Who delivered, failed or holds it. */
  operator: string | null
}

type ListDto = { orders: (Omit<AdminOrderListItem, "createdAt"> & { createdAt: string })[]; total: number; page: number; pageCount: number }

/** One page (25) of matching orders, newest first. */
export async function getOrderPage(filters: OrderFilters) {
  const page = Math.min(filters.page, 100_000)
  const query = filterQuery({ ...filters, page: 1 })
  const sep = query ? "&" : "?"
  const d = await staffData<ListDto>(`/admin/orders${query}${page > 1 ? `${sep}page=${page}` : ""}`)
  return { ...d, orders: d.orders.map((o) => ({ ...o, createdAt: toMs(o.createdAt) ?? 0 })) }
}

/** The order page's data, or the not-found page for an order this staff member can't see. */
export async function getAdminOrder(ref: string): Promise<AdminOrder> {
  return toAdminOrder(await staffFind<AdminOrderDto>(`/admin/orders/${refPath(ref)}`))
}

/** Every matching order as CSV, straight from the backend. null when signed out or unreachable. */
export function exportOrders(filters: OrderFilters): Promise<Response | null> {
  return staffRaw(`/admin/orders/export${filterQuery({ ...filters, page: 1 })}`)
}
