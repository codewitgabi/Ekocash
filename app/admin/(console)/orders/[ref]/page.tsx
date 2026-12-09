import { Suspense } from "react"
import type { Metadata } from "next"

import { OrderDetail } from "./_components/OrderDetail"
import { OrderDetailSkeleton } from "./_components/OrderDetailSkeleton"

export const metadata: Metadata = { title: "Order details" }

export default function OrderDetailPage({ params }: PageProps<"/admin/orders/[ref]">) {
  return (
    <Suspense fallback={<OrderDetailSkeleton />}>
      <OrderDetail params={params} />
    </Suspense>
  )
}
