import { Suspense } from "react"
import type { Metadata } from "next"

import { OrdersLoader } from "./_components/OrdersLoader"
import { OrdersSkeleton } from "./_components/OrdersSkeleton"

export const metadata: Metadata = { title: "Orders" }

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <OrdersLoader searchParams={searchParams} />
    </Suspense>
  )
}
