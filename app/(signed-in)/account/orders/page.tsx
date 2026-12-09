import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { AccountSkeleton } from "../_components/AccountSkeleton"
import { OrdersPanel } from "./_components/OrdersPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Your orders · ${brandName}` }
}

export default function AccountOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <OrdersPanel searchParams={searchParams} />
    </Suspense>
  )
}
