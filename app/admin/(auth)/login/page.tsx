import { Suspense } from "react"
import type { Metadata } from "next"

import { AdminAuthSkeleton } from "../_components/AdminAuthSkeleton"
import { StaffLoginPanel } from "./_components/StaffLoginPanel"

export const metadata: Metadata = { title: "Staff sign-in" }

export default function StaffLoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <Suspense fallback={<AdminAuthSkeleton />}>
      <StaffLoginPanel searchParams={searchParams} />
    </Suspense>
  )
}
