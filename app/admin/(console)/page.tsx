import { Suspense } from "react"
import type { Metadata } from "next"

import { Overview } from "./_components/Overview"
import { OverviewSkeleton } from "./_components/OverviewSkeleton"

export const metadata: Metadata = { title: "Overview" }

export default function OverviewPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview />
    </Suspense>
  )
}
