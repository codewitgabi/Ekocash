import Link from "next/link"
import { DownloadIcon, SearchXIcon } from "lucide-react"

import { PageHeader } from "@/components/admin/PageHeader"
import { buttonVariants } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { filterQuery, hasFilters, parseOrderFilters } from "@/lib/admin/order-filters"
import { getOrderPage } from "@/lib/admin/orders"
import { requireStaff } from "@/lib/admin/session"

import { OrderFilterForm } from "./OrderFilterForm"
import { OrdersPager } from "./OrdersPager"
import { StaffOrdersTable } from "./StaffOrdersTable"

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Search, filters, the table and pages. */
export async function OrdersLoader({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff(["admin"])
  const filters = parseOrderFilters(await searchParams)
  const { orders, total, page, pageCount } = await getOrderPage(filters)

  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        title="Orders"
        description={`${total} ${total === 1 ? "order" : "orders"}`}
        actions={
          total > 0 && (
            // A plain link: the browser downloads the file.
            <a
              href={`/admin/orders/export${filterQuery({ ...filters, page: 1 })}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <DownloadIcon data-icon="inline-start" />
              Export CSV
            </a>
          )
        }
      />

      <OrderFilterForm key={filterQuery({ ...filters, page: 1 })} filters={filters} />

      {orders.length > 0 ? (
        <>
          <StaffOrdersTable orders={orders} />
          <OrdersPager filters={filters} page={page} pageCount={pageCount} />
        </>
      ) : (
        <Empty className="rounded-lg border py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>{hasFilters(filters) ? "No orders match" : "No orders yet"}</EmptyTitle>
            <EmptyDescription>
              {hasFilters(filters) ? (
                <Link href="/admin/orders">Clear the search and filters</Link>
              ) : (
                "Orders appear here as customers place them."
              )}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}
