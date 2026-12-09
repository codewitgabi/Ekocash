import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { AccountSkeleton } from "../_components/AccountSkeleton"
import { ProfilePanel } from "./_components/ProfilePanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Profile · ${brandName}` }
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <ProfilePanel />
    </Suspense>
  )
}
