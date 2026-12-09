import { Suspense } from "react"
import type { Metadata } from "next"

import { AuditLoader } from "./_components/AuditLoader"
import { AuditSkeleton } from "./_components/AuditSkeleton"

export const metadata: Metadata = { title: "Audit log" }

export default function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  return (
    <Suspense fallback={<AuditSkeleton />}>
      <AuditLoader searchParams={searchParams} />
    </Suspense>
  )
}
