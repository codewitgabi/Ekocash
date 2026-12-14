import { Suspense } from "react"
import Link from "next/link"

import { WarmBackdrop } from "@/components/common/WarmBackdrop"
import { SampleOrderCard } from "@/components/order/SampleOrderCard"
import { buttonVariants } from "@/components/ui/button"
import type { GamePackage } from "@/lib/packages"
import type { SiteSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"

import { HeroDeliveryStatus } from "./HeroDeliveryStatus"
import { HeroStats } from "./HeroStats"

/** Dark hero panel: headline, calls to action and a sample order card. */
export function Hero({ settings, samplePackage }: { settings: SiteSettings; samplePackage: GamePackage | undefined }) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate mx-2 mt-2 overflow-hidden rounded-[28px] bg-[#141413] text-[#f5efea] sm:mx-3 sm:mt-3"
    >
      <WarmBackdrop />

      <div className="mx-auto grid max-w-6xl gap-14 px-5 pt-14 pb-12 sm:px-8 sm:pt-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-10 lg:pt-24 lg:pb-20">
        <div className="flex flex-col items-start">
          <h1
            id="hero-title"
            className="font-heading text-[2.9rem] leading-[0.98] font-normal tracking-[-0.03em] text-balance sm:text-7xl lg:text-[5.4rem]"
          >
            Game cash, <em className="text-[#e5947a] italic">delivered</em> to your username.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-pretty text-[#f5efea]/75 sm:text-xl">
            Game Naira sent automatically to your username, {settings.deliveryTimeText}.
          </p>
          <div className="mt-9 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/packages" className={buttonVariants({ variant: "hero", size: "lg" })}>
              Buy game cash
            </Link>
            <Link
              href="#packages"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "rounded-full border-white/25 bg-white/5 text-[#f5efea] hover:bg-white/12 hover:text-[#f5efea] dark:border-white/25 dark:bg-white/5 dark:hover:bg-white/12"
              )}
            >
              See packages
            </Link>
          </div>
          <Suspense fallback={<span aria-hidden="true" className="mt-5 block h-7" />}>
            <HeroDeliveryStatus />
          </Suspense>
        </div>

        <SampleOrderCard samplePackage={samplePackage} />
      </div>

      <HeroStats />
    </section>
  )
}
