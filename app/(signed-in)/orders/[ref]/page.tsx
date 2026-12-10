import { Suspense } from "react"
import type { Metadata } from "next"

import { OfflineNotice } from "@/components/common/OfflineNotice"
import { StepProgress } from "@/components/order/StepProgress"
import { Skeleton } from "@/components/ui/skeleton"
import { getSiteSettings } from "@/lib/settings"

import { OrderStatusPanel } from "./_components/OrderStatusPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  // Order links carry a token in the URL: don't send it to other sites.
  return { title: `Your order · ${brandName}`, referrer: "no-referrer" }
}

export default function OrderPage({ params, searchParams }: PageProps<"/orders/[ref]">) {
  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-8 pb-20 sm:px-8 sm:pt-12">
      <StepProgress current="Delivery" />
      <div className="mt-10">
        <Suspense fallback={<OrderSkeleton />}>
          <OrderStatusPanel params={params} searchParams={searchParams} />
        </Suspense>
      </div>
      <OfflineNotice />
    </div>
  )
}

function OrderSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <Skeleton className="size-14 rounded-full" />
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-56 w-full rounded-3xl" />
      <Skeleton className="h-40 w-full rounded-3xl" />
    </div>
  )
}
