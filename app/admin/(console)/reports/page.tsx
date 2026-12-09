import { Suspense } from "react"
import type { Metadata } from "next"

import { ReportsLoader } from "./_components/ReportsLoader"
import { ReportsSkeleton } from "./_components/ReportsSkeleton"

export const metadata: Metadata = { title: "Reports" }

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <Suspense fallback={<ReportsSkeleton />}>
      <ReportsLoader searchParams={searchParams} />
    </Suspense>
  )
}
