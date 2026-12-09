import { requireBuyer } from "@/lib/auth/customer"
import { ordersFor, toPublicOrder } from "@/lib/orders"

import { AccountHeading } from "../../_components/AccountHeading"
import { matchesFilter, ORDER_FILTERS, PAGE_SIZE, parseFilter } from "./filters"
import { NoOrders } from "./NoOrders"
import { OrderCards } from "./OrderCards"
import { OrderFilters } from "./OrderFilters"
import { OrdersPagination } from "./OrdersPagination"
import { OrdersTable } from "./OrdersTable"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Every order this customer has placed, newest first, filtered and paged. */
export async function OrdersPanel({ searchParams }: { searchParams: SearchParams }) {
  const [{ email }, query] = await Promise.all([requireBuyer("/account/orders"), searchParams])
  const filter = parseFilter(query.filter)

  const matching = ordersFor(email).filter((o) => matchesFilter(o.status, filter))
  const pageCount = Math.max(1, Math.ceil(matching.length / PAGE_SIZE))
  const page = Math.min(Math.max(1, Number(query.page) || 1), pageCount)
  const orders = matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(toPublicOrder)

  return (
    <div>
      <AccountHeading title="Your orders" />
      <OrderFilters current={filter} />
      {orders.length === 0 ? (
        <NoOrders message={ORDER_FILTERS.find((f) => f.id === filter)!.empty} />
      ) : (
        <>
          <OrdersTable orders={orders} className="hidden md:table" />
          <OrderCards orders={orders} className="md:hidden" />
          <OrdersPagination filter={filter} page={page} pageCount={pageCount} />
        </>
      )}
    </div>
  )
}
