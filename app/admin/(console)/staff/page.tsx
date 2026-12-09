import { Suspense } from "react"
import type { Metadata } from "next"

import { StaffLoader } from "./_components/StaffLoader"
import { StaffSkeleton } from "./_components/StaffSkeleton"

export const metadata: Metadata = { title: "Staff" }

export default function StaffPage() {
  return (
    <Suspense fallback={<StaffSkeleton />}>
      <StaffLoader />
    </Suspense>
  )
}
