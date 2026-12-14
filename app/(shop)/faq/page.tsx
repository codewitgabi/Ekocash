import Link from "next/link"
import type { Metadata } from "next"

import { buttonVariants } from "@/components/ui/button"
import { faqItems } from "@/lib/faq"
import { getSiteSettings } from "@/lib/settings"
import { cn } from "@/lib/utils"

import { FaqBrowser } from "./_components/FaqBrowser"

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getSiteSettings()
  return { title: `FAQ · ${brandName}` }
}

export default async function FaqPage() {
  const settings = await getSiteSettings()

  return (
    <div className="mx-auto max-w-3xl px-5 pt-10 pb-20 sm:px-8 sm:pt-16 sm:pb-28">
      <header>
        <h1 className="font-heading text-[2.75rem] leading-[1.02] font-normal tracking-[-0.02em] text-balance sm:text-6xl">
          Questions, <em className="text-link italic">answered</em>
        </h1>
        <p className="mt-4 text-lg text-pretty text-muted-foreground">Straight answers about ordering, paying and delivery.</p>
      </header>

      <FaqBrowser items={faqItems(settings)} />

      <section
        aria-labelledby="still-stuck"
        className="mt-16 flex flex-col items-start gap-4 rounded-3xl bg-muted px-6 py-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h2 id="still-stuck" className="font-heading text-2xl">
            Still stuck?
          </h2>
          <p className="text-muted-foreground">Send us a message and a real person will reply.</p>
        </div>
        <Link href="/support" className={cn(buttonVariants({ size: "lg" }), "rounded-full px-8")}>
          Contact support
        </Link>
      </section>
    </div>
  )
}
