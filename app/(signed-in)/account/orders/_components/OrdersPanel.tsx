import { requireBuyer } from "@/lib/auth/customer"
import { listMyOrders } from "@/lib/customer-orders"

import { AccountHeading } from "../../_components/AccountHeading"
import { BACKEND_FILTER, ORDER_FILTERS, parseFilter } from "./filters"
import { NoOrders } from "./NoOrders"
import { OrderCards } from "./OrderCards"
import { OrderFilters } from "./OrderFilters"
import { OrdersPagination } from "./OrdersPagination"
import { OrdersTable } from "./OrdersTable"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Every order this customer has placed, newest first, filtered and paged by the backend. */
export async function OrdersPanel({ searchParams }: { searchParams: SearchParams }) {
  const [{ session }, query] = await Promise.all([requireBuyer("/account/orders"), searchParams])
  const filter = parseFilter(query.filter)
  const requested = Math.max(1, Number(query.page) || 1)

  let result = await listMyOrders(session, BACKEND_FILTER[filter], requested)
  // Past the last page (e.g. an old link): show the last one instead.
  if (result.orders.length === 0 && requested > result.pageCount)
    result = await listMyOrders(session, BACKEND_FILTER[filter], result.pageCount)

  return (
    <div>
      <AccountHeading title="Your orders" />
      <OrderFilters current={filter} />
      {result.orders.length === 0 ? (
        <NoOrders message={ORDER_FILTERS.find((f) => f.id === filter)!.empty} />
      ) : (
        <>
          <OrdersTable orders={result.orders} className="hidden md:table" />
          <OrderCards orders={result.orders} className="md:hidden" />
          <OrdersPagination filter={filter} page={result.page} pageCount={result.pageCount} />
        </>
      )}
    </div>
  )
}
