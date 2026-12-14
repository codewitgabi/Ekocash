import { Suspense } from "react"
import type { Metadata } from "next"

import { DeliveriesLoader } from "./_components/DeliveriesLoader"
import { DeliveriesSkeleton } from "./_components/DeliveriesSkeleton"

export const metadata: Metadata = { title: "Deliveries" }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default function DeliveriesPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<DeliveriesSkeleton />}>
      <DeliveriesLoader searchParams={searchParams} />
    </Suspense>
  )
}
