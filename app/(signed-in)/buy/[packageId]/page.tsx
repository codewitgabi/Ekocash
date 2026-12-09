import { Suspense } from "react"
import type { Metadata } from "next"

import { Skeleton } from "@/components/ui/skeleton"
import { getSiteSettings } from "@/lib/settings"

import { BuyPanel } from "./_components/BuyPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Your username · ${brandName}` }
}

export default function BuyPage({ params }: { params: Promise<{ packageId: string }> }) {
  return (
    <>
      <h1 className="font-heading text-[2.5rem] leading-[1.05] font-normal tracking-[-0.02em] text-balance sm:text-5xl">
        Where should we send it?
      </h1>
      <p className="mt-3 mb-8 text-lg text-pretty text-muted-foreground">
        Enter the username of the game account that should receive the Game Naira.
      </p>
      <Suspense fallback={<BuySkeleton />}>
        <BuyPanel params={params} />
      </Suspense>
    </>
  )
}

function BuySkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <Skeleton className="h-28 w-full rounded-3xl" />
      <Skeleton className="h-12 w-full rounded-xl" />
      <Skeleton className="h-12 w-full rounded-xl" />
      <Skeleton className="h-12 w-full rounded-full" />
    </div>
  )
}
