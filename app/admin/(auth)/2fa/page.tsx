import { Suspense } from "react"
import type { Metadata } from "next"

import { AdminAuthSkeleton } from "../_components/AdminAuthSkeleton"
import { TwoStepPanel } from "./_components/TwoStepPanel"

export const metadata: Metadata = { title: "Two-step verification" }

export default function TwoStepPage() {
  return (
    <Suspense fallback={<AdminAuthSkeleton />}>
      <TwoStepPanel />
    </Suspense>
  )
}
