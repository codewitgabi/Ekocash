import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { CheckoutPanel } from "./_components/CheckoutPanel"
import { PanelSkeleton } from "./_components/PanelSkeleton"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Checkout · ${brandName}` }
}

export default function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <CheckoutPanel params={params} searchParams={searchParams} />
    </Suspense>
  )
}
