import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { AccountSkeleton } from "../_components/AccountSkeleton"
import { UsernamesPanel } from "./_components/UsernamesPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Saved usernames · ${brandName}` }
}

export default function UsernamesPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <UsernamesPanel />
    </Suspense>
  )
}
