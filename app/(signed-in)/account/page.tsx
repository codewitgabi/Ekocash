import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { AccountSkeleton } from "./_components/AccountSkeleton"
import { OverviewPanel } from "./_components/OverviewPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Your account · ${brandName}` }
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <OverviewPanel />
    </Suspense>
  )
}
