import { Suspense } from "react"
import type { Metadata } from "next"

import { Skeleton } from "@/components/ui/skeleton"
import { getSiteSettings } from "@/lib/settings"

import { ConfirmPanel } from "./_components/ConfirmPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Check your username · ${brandName}` }
}

export default function ConfirmPage({ params }: { params: Promise<{ packageId: string }> }) {
  return (
    <Suspense fallback={<ConfirmSkeleton />}>
      <ConfirmPanel params={params} />
    </Suspense>
  )
}

function ConfirmSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-12 w-full rounded-full" />
    </div>
  )
}
