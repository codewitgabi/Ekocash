import { Suspense } from "react"
import type { Metadata } from "next"

import { getSiteSettings } from "@/lib/settings"

import { QuickLinks } from "./_components/QuickLinks"
import { SupportFormSkeleton } from "./_components/SupportFormSkeleton"
import { SupportPanel } from "./_components/SupportPanel"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `Support · ${brandName}` }
}

export default async function SupportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { hoursLabel, supportReplyTime, supportEmail } = await getSiteSettings()

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10 pb-20 sm:px-8 sm:pt-16 sm:pb-28">
      <header className="max-w-2xl">
        <h1 className="font-heading text-[2.75rem] leading-[1.02] font-normal tracking-[-0.02em] text-balance sm:text-6xl">
          How can we <em className="text-link italic">help?</em>
        </h1>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">
          Real people answer every message during {hoursLabel}. We usually reply {supportReplyTime}.
        </p>
      </header>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_20rem] lg:items-start lg:gap-16">
        <Suspense fallback={<SupportFormSkeleton />}>
          <SupportPanel searchParams={searchParams} />
        </Suspense>
        <QuickLinks supportEmail={supportEmail} />
      </div>
    </div>
  )
}
