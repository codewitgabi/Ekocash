import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { PanelSkeleton } from "../_components/PanelSkeleton"
import { TransferPanel } from "./_components/TransferPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Bank transfer · ${brandName}` }
}

export default function TransferPage({ params }: { params: Promise<{ ref: string }> }) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <TransferPanel params={params} />
    </Suspense>
  )
}
