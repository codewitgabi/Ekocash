import { Suspense } from "react"
import type { Metadata } from "next"

import { ReconciliationLoader } from "./_components/ReconciliationLoader"
import { ReconciliationSkeleton } from "./_components/ReconciliationSkeleton"

export const metadata: Metadata = { title: "Reconciliation" }

export default function ReconciliationPage({ searchParams }: PageProps<"/admin/reconciliation">) {
  return (
    <Suspense fallback={<ReconciliationSkeleton />}>
      <ReconciliationLoader searchParams={searchParams} />
    </Suspense>
  )
}
