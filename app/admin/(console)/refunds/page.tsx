import { Suspense } from "react"
import type { Metadata } from "next"

import { RefundsLoader } from "./_components/RefundsLoader"
import { RefundsSkeleton } from "./_components/RefundsSkeleton"

export const metadata: Metadata = { title: "Refunds and disputes" }

export default function RefundsPage({ searchParams }: PageProps<"/admin/refunds">) {
  return (
    <Suspense fallback={<RefundsSkeleton />}>
      <RefundsLoader searchParams={searchParams} />
    </Suspense>
  )
}
