import Link from "next/link"
import type { Metadata } from "next"

import { buttonVariants } from "@/components/ui/button"
import { getSiteSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"

import { BeforeYouBuy } from "./_components/BeforeYouBuy"
import { IfSomethingGoesWrong } from "./_components/IfSomethingGoesWrong"
import { OrderSteps } from "./_components/OrderSteps"
import { PaymentMethods } from "./_components/PaymentMethods"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `How it works · ${brandName}` }
}

export default async function HowItWorksPage() {
  const { gameName, deliveryTimeText, ghsRate } = await getSiteSettings()

  return (
    <div className="mx-auto max-w-4xl px-5 pt-10 pb-20 sm:px-8 sm:pt-16 sm:pb-28">
      <header className="max-w-2xl">
        <h1 className="font-heading text-[2.75rem] leading-[1.02] font-normal tracking-[-0.02em] text-balance sm:text-6xl">
          How it <em className="text-link italic">works</em>
        </h1>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">
          You pick a package and pay. The Game Naira is sent automatically to your {gameName} username, {deliveryTimeText}.
        </p>
      </header>

      <div className="mt-16 flex flex-col gap-20">
        <OrderSteps />
        <PaymentMethods cedis={ghsRate !== null} />
        <BeforeYouBuy gameName={gameName} />
        <IfSomethingGoesWrong />
      </div>

      <section
        aria-labelledby="cta-title"
        className="mt-20 flex flex-col items-start gap-5 rounded-3xl bg-muted px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-10"
      >
        <h2 id="cta-title" className="font-heading text-3xl tracking-tight">
          Ready when you are
        </h2>
        <Link href="/packages" className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8")}>
          See packages
        </Link>
      </section>
    </div>
  )
}
