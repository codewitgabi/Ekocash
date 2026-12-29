import { Suspense } from "react"
import type { Metadata } from "next"

import { capText } from "@/lib/order-caps"
import { getSiteSettings } from "@/lib/settings"

import { LimitsStrip } from "./_components/LimitsStrip"
import { PackageGrid, PackageGridSkeleton } from "./_components/PackageGrid"
import { PackagesFaq } from "./_components/PackagesFaq"
import { PriceCalculator } from "./_components/PriceCalculator"
import { UnavailableNotice } from "./_components/UnavailableNotice"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Packages · ${brandName}` }
}

export default async function PackagesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const settings = await getSiteSettings()
  const firstCap = capText(settings, "firstOrderMax")

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10 pb-20 sm:px-8 sm:pt-16 sm:pb-28">
      <header className="max-w-2xl">
        <h1 className="font-heading text-[2.75rem] leading-[1.02] font-normal tracking-[-0.02em] text-balance sm:text-6xl">
          Game cash <em className="text-link italic">packages</em>
        </h1>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">
          Fixed prices, shown upfront. Pick one, tell us your username, and it&apos;s delivered automatically.
          {firstCap && (
            <>
              {" "}
              First orders are capped at {firstCap.amount}
              {firstCap.scope}.
            </>
          )}
        </p>
      </header>

      <Suspense fallback={<PackageGridSkeleton />}>
        <PackageGrid />
      </Suspense>

      <div className="mt-16 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <Suspense>
          <PriceCalculator />
        </Suspense>
        <LimitsStrip settings={settings} />
      </div>

      <PackagesFaq settings={settings} />

      <Suspense>
        <UnavailableNotice searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
