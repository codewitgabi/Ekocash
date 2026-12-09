import { Suspense } from "react"
import type { Metadata } from "next"

import { Skeleton } from "@/components/ui/skeleton"
import { getSiteSettings } from "@/lib/settings"

import { TrackPanel } from "./_components/TrackPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Track an order · ${brandName}` }
}

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-10 pb-20 sm:px-8 sm:pt-16 sm:pb-28">
      <header>
        <h1 className="font-heading text-[2.75rem] leading-[1.02] font-normal tracking-[-0.02em] text-balance sm:text-6xl">
          Track an <em className="text-link italic">order</em>
        </h1>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">
          Paid on another device? Enter your order ref and the email you used, and we&apos;ll email you a link to it.
        </p>
      </header>
      <div className="mt-10">
        <Suspense fallback={<Skeleton aria-hidden="true" className="h-72 w-full rounded-3xl" />}>
          <TrackPanel />
        </Suspense>
      </div>
    </div>
  )
}
